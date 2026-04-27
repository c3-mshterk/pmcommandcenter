#!/usr/bin/env bash
# Consolidated C3 credentials setup script
# Works in two modes:
#   1. Interactive: ./setup-credentials.sh (prompts for values)
#   2. Agent/CLI:   ./setup-credentials.sh --url "URL" --cookie "COOKIE" [--skip-jupyterhub]
#
# Creates credentials in .c3_credentials/{cluster}_{env}_{app} format
# Optionally fetches JupyterHub token and opens browser helper

set -e

# Auto-fix CRLF line endings if detected
if [[ -f "$0" ]] && file "$0" 2>/dev/null | grep -q CRLF; then
  echo "Fixing CRLF line endings..." >&2
  tr -d '\r' < "$0" > /tmp/fix_$$.sh && exec bash /tmp/fix_$$.sh "$@"
fi

# Get the repo root and source helper
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../../.." && pwd)"
source "$SCRIPT_DIR/cred-helper.sh"

CRED_DIR="$REPO_ROOT/$CRED_DIR_NAME"

# --- Argument parsing ---
CONSOLE_URL=""
AUTH_COOKIE=""
SKIP_JUPYTERHUB=false
FORCE_OVERWRITE=false
QUIET=false

print_usage() {
  cat << EOF
Usage: $(basename "$0") [OPTIONS]

Options:
  --url URL        C3 console URL (e.g., https://cluster.c3.ai/env/app/static/console/index.html)
  --cookie TOKEN   c3auth JWT cookie value
  --skip-jupyterhub  Skip JupyterHub token fetch and browser helper
  --force          Overwrite existing credentials without prompting
  --quiet          Minimal output (for scripting)
  -h, --help       Show this help

Examples:
  Interactive mode:
    $(basename "$0")

  Agent/CLI mode:
    $(basename "$0") --url "https://prdazdemo.c3.ai/jertol/myapp/static/console" --cookie "eyJ..."

  Skip JupyterHub setup:
    $(basename "$0") --url "..." --cookie "..." --skip-jupyterhub
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --url)
      CONSOLE_URL="$2"
      shift 2
      ;;
    --cookie)
      AUTH_COOKIE="$2"
      shift 2
      ;;
    --skip-jupyterhub)
      SKIP_JUPYTERHUB=true
      shift
      ;;
    --force)
      FORCE_OVERWRITE=true
      shift
      ;;
    --quiet)
      QUIET=true
      shift
      ;;
    -h|--help)
      print_usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      print_usage
      exit 1
      ;;
  esac
done

# --- Helper functions ---
log() {
  if [[ "$QUIET" != "true" ]]; then
    echo "$@"
  fi
}

log_header() {
  if [[ "$QUIET" != "true" ]]; then
    echo ""
    echo "========================================"
    echo "$1"
    echo "========================================"
    echo ""
  fi
}

validate_jwt() {
  local token="$1"
  # Basic JWT format check: 3 base64url parts separated by dots
  if [[ "$token" =~ ^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$ ]]; then
    return 0
  fi
  return 1
}

# --- Interactive mode if no URL provided ---
if [[ -z "$CONSOLE_URL" ]]; then
  log_header "C3 Credentials Setup"
  log "Credentials will be stored in: $CRED_DIR/"
  log ""
  
  log "Enter the C3 console URL for your app:"
  log "Example: https://example.c3.ai/environment/appname/static/console/index.html"
  read -p "C3 console URL: " CONSOLE_URL
  
  if [[ -z "$CONSOLE_URL" ]]; then
    echo "Error: URL is required" >&2
    exit 1
  fi
fi

# --- Parse URL ---
if ! parse_c3_url "$CONSOLE_URL"; then
  echo "Error: Could not parse the C3 console URL." >&2
  echo "Expected format: https://cluster.c3.ai/environment/app/static/console/index.html" >&2
  exit 1
fi

BASE_URL="https://${C3_CLUSTER}.c3.ai/${C3_ENV}/${C3_APP}"
CRED_FILENAME=$(make_cred_filename "$C3_CLUSTER" "$C3_ENV" "$C3_APP")
CREDENTIALS_FILE="$CRED_DIR/$CRED_FILENAME"

log ""
log "Detected:"
log "  Cluster:     $C3_CLUSTER"
log "  Environment: $C3_ENV"
log "  App:         $C3_APP"
log "  Base URL:    $BASE_URL"
log ""

# --- Get auth cookie if not provided ---
if [[ -z "$AUTH_COOKIE" ]]; then
  log "Enter your c3auth JWT token cookie value:"
  log "Find it: Browser DevTools → Application → Cookies → c3auth → copy Value"
  read -p "Auth Cookie: " AUTH_COOKIE
  
  if [[ -z "$AUTH_COOKIE" ]]; then
    echo "Error: Auth cookie is required" >&2
    exit 1
  fi
fi

# --- Validate JWT format ---
if ! validate_jwt "$AUTH_COOKIE"; then
  echo "Warning: Auth cookie doesn't look like a valid JWT (expected 3 dot-separated parts)" >&2
  echo "Continuing anyway..." >&2
fi

# --- Create credentials directory ---
if [[ ! -d "$CRED_DIR" ]]; then
  mkdir -p "$CRED_DIR"
  log "Created credentials directory: $CRED_DIR"
fi

# --- Update .gitignore ---
GITIGNORE_FILE="$REPO_ROOT/.gitignore"
GITIGNORE_ENTRY=".c3_credentials/"

if [[ -f "$GITIGNORE_FILE" ]]; then
  if ! grep -qxF "$GITIGNORE_ENTRY" "$GITIGNORE_FILE" 2>/dev/null; then
    echo "" >> "$GITIGNORE_FILE"
    echo "# C3 credentials (contains auth tokens - never commit)" >> "$GITIGNORE_FILE"
    echo "$GITIGNORE_ENTRY" >> "$GITIGNORE_FILE"
    log "Added $GITIGNORE_ENTRY to .gitignore"
  fi
else
  echo "# C3 credentials (contains auth tokens - never commit)" > "$GITIGNORE_FILE"
  echo "$GITIGNORE_ENTRY" >> "$GITIGNORE_FILE"
  log "Created .gitignore with $GITIGNORE_ENTRY"
fi

# --- Check for existing file ---
if [[ -f "$CREDENTIALS_FILE" ]] && [[ "$FORCE_OVERWRITE" != "true" ]]; then
  # In interactive mode, ask
  if [[ -t 0 ]]; then
    echo "Credentials file already exists: $CRED_FILENAME"
    read -p "Overwrite? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
      echo "Aborted."
      exit 0
    fi
  else
    # Non-interactive without --force: warn and overwrite
    echo "Warning: Overwriting existing credentials: $CRED_FILENAME" >&2
  fi
fi

# --- Validate cookie before saving ---
log ""
log "Validating auth cookie..."

CURL_TIMEOUT=15

# Try User/me first, fall back to Tag/fetchCount if User/me doesn't exist
VALIDATE_RESPONSE=$(curl -s --max-time "$CURL_TIMEOUT" -H "Cookie: c3auth=$AUTH_COOKIE" "$BASE_URL/api/8/User/me" 2>&1)
CURL_EXIT=$?

# Check for timeout
if [ $CURL_EXIT -eq 28 ]; then
  echo "" >&2
  echo "ERROR: Request timed out after ${CURL_TIMEOUT}s." >&2
  echo "This may indicate network issues or a slow/unresponsive server." >&2
  echo "Please check your network connection and try again." >&2
  exit 28
fi

# Check for other curl errors
if [ $CURL_EXIT -ne 0 ]; then
  echo "" >&2
  echo "ERROR: Network request failed (curl exit code: $CURL_EXIT)." >&2
  echo "Please check your network connection and try again." >&2
  exit $CURL_EXIT
fi

# Check for auth failures (401/403/Invalid signature)
if echo "$VALIDATE_RESPONSE" | grep -q '"httpStatusCode":401\|"httpStatusCode":403\|Invalid signature\|Unauthorized'; then
  echo "" >&2
  echo "ERROR: Auth cookie is invalid or expired." >&2
  echo "Server response: $VALIDATE_RESPONSE" >&2
  echo "" >&2
  echo "Please get a fresh c3auth cookie from your browser:" >&2
  echo "  1. Open C3 console in browser" >&2
  echo "  2. Press F12 → Application → Cookies → your site URL" >&2
  echo "  3. Copy the 'c3auth' cookie value" >&2
  exit 1
fi

# If User/me returned 404 (method not found), try a generic endpoint
if echo "$VALIDATE_RESPONSE" | grep -q '"httpStatusCode":404\|Missing.*method'; then
  VALIDATE_RESPONSE=$(curl -s --max-time "$CURL_TIMEOUT" -X POST -H "Cookie: c3auth=$AUTH_COOKIE" -H "Content-Type: application/json" "$BASE_URL/api/8/Tag/fetchCount" -d '{"spec":{}}' 2>&1)
  CURL_EXIT=$?
  
  if [ $CURL_EXIT -eq 28 ]; then
    echo "" >&2
    echo "ERROR: Request timed out after ${CURL_TIMEOUT}s." >&2
    echo "This may indicate network issues or a slow/unresponsive server." >&2
    exit 28
  fi
  
  if echo "$VALIDATE_RESPONSE" | grep -q '"httpStatusCode":401\|"httpStatusCode":403\|Invalid signature\|Unauthorized'; then
    echo "" >&2
    echo "ERROR: Auth cookie is invalid or expired." >&2
    echo "Server response: $VALIDATE_RESPONSE" >&2
    echo "" >&2
    echo "Please get a fresh c3auth cookie from your browser:" >&2
    echo "  1. Open C3 console in browser" >&2
    echo "  2. Press F12 → Application → Cookies → your site URL" >&2
    echo "  3. Copy the 'c3auth' cookie value" >&2
    exit 1
  fi
fi

log "Auth cookie validated successfully."

# --- Write credentials file (using printf to avoid CRLF issues) ---
printf 'export C3_BASE_URL="%s"\n' "$BASE_URL" > "$CREDENTIALS_FILE"
printf 'export C3_AUTH_COOKIE="%s"\n' "$AUTH_COOKIE" >> "$CREDENTIALS_FILE"

chmod 600 "$CREDENTIALS_FILE"
touch "$CREDENTIALS_FILE"  # Ensure it's the most recent

log ""
log "Credentials saved: $CREDENTIALS_FILE"

# --- Export for subsequent scripts ---
export C3_BASE_URL="$BASE_URL"
export C3_AUTH_COOKIE="$AUTH_COOKIE"
export C3_CRED_FILE="$CREDENTIALS_FILE"

# --- JupyterHub setup (unless skipped) ---
if [[ "$SKIP_JUPYTERHUB" != "true" ]]; then
  log ""
  log "Fetching JupyterHub token..."
  
  # Capture both stdout and stderr to show actual errors
  JH_OUTPUT=$("$SCRIPT_DIR/get-jupyterhub-token.sh" 2>&1)
  JH_EXIT=$?
  
  if [[ $JH_EXIT -eq 0 ]]; then
    echo "$JH_OUTPUT"
    log ""
    log "Opening JupyterHub connection helper..."
    bash "$SCRIPT_DIR/register-jupyterhub.sh"
  else
    echo "" >&2
    echo "WARNING: Could not fetch JupyterHub token." >&2
    echo "Error details:" >&2
    echo "$JH_OUTPUT" >&2
    echo "" >&2
    echo "You can retry later with: $SCRIPT_DIR/get-jupyterhub-token.sh" >&2
  fi
fi

# --- Summary ---
log_header "Setup Complete"
log "Credentials file: $CREDENTIALS_FILE"
log "Base URL:         $BASE_URL"
log "Cluster:          $C3_CLUSTER"
log "Environment:      $C3_ENV"
log "App:              $C3_APP"
log ""

if [[ "$SKIP_JUPYTERHUB" == "true" ]]; then
  log "JupyterHub setup was skipped."
  log "To set up JupyterHub later, run:"
  log "  $SCRIPT_DIR/get-jupyterhub-token.sh"
  log "  $SCRIPT_DIR/register-jupyterhub.sh"
else
  log "Follow the browser instructions to connect Cursor to JupyterHub."
fi

log ""
log "To test credentials:"
log "  source $SCRIPT_DIR/cred-helper.sh && load_credentials"
log "  curl -s -H \"Cookie: c3auth=\$C3_AUTH_COOKIE\" \"\$C3_BASE_URL/api/8/User/me\""
