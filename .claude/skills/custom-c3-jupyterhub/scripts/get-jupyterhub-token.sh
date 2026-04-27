#!/usr/bin/env bash
# Get JupyterHub API token using C3 credentials.
# Run from repo root. Requires: credentials in .c3_credentials/, curl, and jq (or python3).
# Usage: .cursor/skills/custom-c3-jupyterhub/scripts/get-jupyterhub-token.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="${REPO_ROOT:-$(cd "$SCRIPT_DIR/../../../.." && pwd)}"

# Source the credential helper
source "$SCRIPT_DIR/cred-helper.sh"

# Network timeout (seconds)
CURL_TIMEOUT=30

COOKIE_JAR=""
CRED_TMP=""
cleanup() {
  [ -n "$COOKIE_JAR" ] && [ -f "$COOKIE_JAR" ] && rm -f "$COOKIE_JAR"
  [ -n "$CRED_TMP" ] && [ -f "$CRED_TMP" ] && rm -f "$CRED_TMP"
  return 0
}
trap cleanup EXIT

# Wrapper for curl with timeout and error handling
# Usage: safe_curl [curl args...] || handle_error
safe_curl() {
  local output
  local exit_code
  
  set +e
  output=$(curl --max-time "$CURL_TIMEOUT" "$@" 2>&1)
  exit_code=$?
  set -e
  
  if [ $exit_code -eq 28 ]; then
    echo "Error: Request timed out after ${CURL_TIMEOUT}s." >&2
    echo "This may indicate network issues or a slow/unresponsive server." >&2
    echo "You can retry later with: $SCRIPT_DIR/get-jupyterhub-token.sh" >&2
    exit 28
  elif [ $exit_code -ne 0 ]; then
    echo "Error: curl failed with exit code $exit_code" >&2
    echo "$output" >&2
    exit $exit_code
  fi
  
  echo "$output"
}

# Load C3 credentials using helper
if ! load_credentials; then
  exit 1
fi

# Parse JSON key (prefer jq)
parse_json() {
  local key="$1"
  if command -v jq >/dev/null 2>&1; then
    jq -r --arg k "$key" '.[$k] // empty'
  else
    python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('$key',''))"
  fi
}

# 1) Get JupyterHub external URL from C3 API
JH_URL=$(safe_curl -s -X POST \
  -H "Cookie: c3auth=$C3_AUTH_COOKIE" \
  -H "Content-Type: application/json" \
  "$C3_BASE_URL/api/8/JupyterHub/externalUrl" \
  -d '{}' | sed -e 's/^"//' -e 's/"$//')
if [ -z "$JH_URL" ] || [ "$JH_URL" = "null" ]; then
  echo "Error: Could not get JupyterHub URL from C3 (check auth)." >&2
  exit 1
fi

# 2) Establish JupyterHub session (C3 cookie is accepted by C3's Jupyter proxy)
COOKIE_JAR=$(mktemp)
# next= path after login (path part of JH_URL + /hub/)
PATH_PART="/${JH_URL#*://*/}"
PATH_PART="${PATH_PART%/}"
NEXT_ENC=$(python3 -c "import urllib.parse; print(urllib.parse.quote('${PATH_PART}/hub/', safe=''))")
safe_curl -s -c "$COOKIE_JAR" -b "c3auth=$C3_AUTH_COOKIE" -L -o /dev/null \
  "$JH_URL/hub/login?next=$NEXT_ENC" >/dev/null

# 3) Get current user (username)
USER_JSON=$(safe_curl -s -b "$COOKIE_JAR" -b "c3auth=$C3_AUTH_COOKIE" \
  -H "Content-Type: application/json" \
  "$JH_URL/hub/api/user")
USERNAME=$(echo "$USER_JSON" | parse_json "name")
if [ -z "$USERNAME" ] || [ "$USERNAME" = "null" ]; then
  echo "Error: Could not get JupyterHub user (session may have expired)." >&2
  exit 1
fi

# 4) Create a new API token
TOKEN_JSON=$(safe_curl -s -b "$COOKIE_JAR" -b "c3auth=$C3_AUTH_COOKIE" \
  -X POST -H "Content-Type: application/json" \
  "$JH_URL/hub/api/users/$USERNAME/tokens" \
  -d '{"note": "Cursor/API"}')
TOKEN=$(echo "$TOKEN_JSON" | parse_json "token")
if [ -z "$TOKEN" ] || [ "$TOKEN" = "null" ]; then
  echo "Error: Could not create JupyterHub token." >&2
  echo "$TOKEN_JSON" >&2
  exit 1
fi

# 5) Store URL, user, and token in the credentials file (add or replace)
CRED_TMP=$(mktemp)
grep -v '^export C3_JUPYTERHUB_URL=' "$C3_CRED_FILE" 2>/dev/null | grep -v '^export C3_JUPYTERHUB_TOKEN=' | grep -v '^export C3_JUPYTERHUB_USER=' > "$CRED_TMP" || true
# If nothing left (file had only JH vars), keep C3 vars from env
if [ ! -s "$CRED_TMP" ]; then
  printf 'export C3_BASE_URL="%s"\n' "$C3_BASE_URL" > "$CRED_TMP"
  printf 'export C3_AUTH_COOKIE="%s"\n' "$C3_AUTH_COOKIE" >> "$CRED_TMP"
fi
printf 'export C3_JUPYTERHUB_URL="%s"\n' "$JH_URL" >> "$CRED_TMP"
printf 'export C3_JUPYTERHUB_USER="%s"\n' "$USERNAME" >> "$CRED_TMP"
printf 'export C3_JUPYTERHUB_TOKEN="%s"\n' "$TOKEN" >> "$CRED_TMP"
chmod 600 "$CRED_TMP"

# Output (always print so caller has values even if write fails)
# Mask token in output for security (full token is saved to credentials file)
echo "JupyterHub URL: $JH_URL"
echo "JupyterHub user: $USERNAME"
echo "JupyterHub token: ${TOKEN:0:10}... (masked)"

if mv "$CRED_TMP" "$C3_CRED_FILE" 2>/dev/null; then
  echo "Stored in $C3_CRED_FILE (C3_JUPYTERHUB_URL, C3_JUPYTERHUB_USER, C3_JUPYTERHUB_TOKEN)"
else
  echo "Note: Could not write to $C3_CRED_FILE (e.g. sandbox). Add these lines manually:" >&2
  printf 'export C3_JUPYTERHUB_URL="%s"\n' "$JH_URL" >&2
  printf 'export C3_JUPYTERHUB_USER="%s"\n' "$USERNAME" >&2
  printf 'export C3_JUPYTERHUB_TOKEN="%s"\n' "$TOKEN" >&2
fi
