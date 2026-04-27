#!/usr/bin/env bash
# Shared helper for C3 credential file resolution.
# Sources the appropriate credentials file based on:
#   1. C3_CRED_FILE env var (explicit override)
#   2. Most recently modified file in .c3_credentials/
#
# Usage: source this file, then call resolve_cred_file or load_credentials
#
# Naming convention: .c3_credentials/{cluster}_{env}_{app}
#   Example: .c3_credentials/prdazdemo_jertol_c3training

# Get repo root (works when sourced from any location)
# Strategy: Walk up from this script's location looking for .git or .c3_credentials
_get_repo_root() {
  local start_dir
  # Use this file's location as starting point
  start_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  
  local dir="$start_dir"
  while [[ "$dir" != "/" ]]; do
    # Check for common repo markers
    if [[ -d "$dir/.git" ]] || [[ -d "$dir/.c3_credentials" ]] || [[ -f "$dir/.gitignore" ]]; then
      echo "$dir"
      return 0
    fi
    dir="$(dirname "$dir")"
  done
  
  # Fallback: assume standard skill location (.cursor/skills/name/scripts/)
  cd "$start_dir/../../../.." 2>/dev/null && pwd || pwd
}

CRED_DIR_NAME=".c3_credentials"

# Resolve the credentials file to use.
# Sets C3_CRED_FILE to the resolved path.
# Returns 0 if found, 1 if not found.
resolve_cred_file() {
  local repo_root="${REPO_ROOT:-$(_get_repo_root)}"
  local cred_dir="$repo_root/$CRED_DIR_NAME"
  
  # 1. Check for explicit override
  if [ -n "${C3_CRED_FILE:-}" ] && [ -f "$C3_CRED_FILE" ]; then
    return 0
  fi
  
  # 2. Check if cred directory exists
  if [ ! -d "$cred_dir" ]; then
    echo "Error: Credentials directory not found: $cred_dir" >&2
    echo "Run: .cursor/skills/custom-c3-jupyterhub/scripts/setup-credentials.sh" >&2
    return 1
  fi
  
  # 3. Find credential files (exclude hidden files and examples)
  local cred_files
  cred_files=$(find "$cred_dir" -maxdepth 1 -type f ! -name '.*' ! -name '*.example' 2>/dev/null)
  
  if [ -z "$cred_files" ]; then
    echo "Error: No credentials found in $cred_dir" >&2
    echo "Run: .cursor/skills/custom-c3-jupyterhub/scripts/setup-credentials.sh" >&2
    return 1
  fi
  
  # 4. Count files
  local count
  count=$(echo "$cred_files" | wc -l | tr -d ' ')
  
  # 5. Get most recently modified
  local latest
  latest=$(ls -t $cred_dir/* 2>/dev/null | grep -v '\.example$' | grep -v '/\.[^/]*$' | head -1)
  
  if [ -z "$latest" ]; then
    echo "Error: Could not determine latest credentials file." >&2
    return 1
  fi
  
  export C3_CRED_FILE="$latest"
  
  # Inform user which file is being used (only if multiple exist)
  if [ "$count" -gt 1 ]; then
    echo "Using credentials: $(basename "$C3_CRED_FILE")" >&2
    echo "(Set C3_CRED_FILE to override)" >&2
  fi
  
  return 0
}

# Load credentials from the resolved file.
# Sources the file and exports variables.
# Returns 0 on success, 1 on failure.
load_credentials() {
  if ! resolve_cred_file; then
    return 1
  fi
  
  if [ ! -f "$C3_CRED_FILE" ]; then
    echo "Error: Credentials file not found: $C3_CRED_FILE" >&2
    return 1
  fi
  
  # shellcheck source=/dev/null
  source "$C3_CRED_FILE"
  
  if [ -z "${C3_AUTH_COOKIE:-}" ] || [ -z "${C3_BASE_URL:-}" ]; then
    echo "Error: C3_AUTH_COOKIE or C3_BASE_URL not set in $C3_CRED_FILE" >&2
    return 1
  fi
  
  return 0
}

# List all available credential files with their env/app info.
list_credentials() {
  local repo_root="${REPO_ROOT:-$(_get_repo_root)}"
  local cred_dir="$repo_root/$CRED_DIR_NAME"
  
  if [ ! -d "$cred_dir" ]; then
    echo "No credentials directory found." >&2
    return 1
  fi
  
  echo "Available credentials in $cred_dir:"
  for f in "$cred_dir"/*; do
    [ -f "$f" ] || continue
    [[ "$(basename "$f")" == .* ]] && continue
    [[ "$f" == *.example ]] && continue
    local name=$(basename "$f")
    local mtime=$(stat -f "%Sm" -t "%Y-%m-%d %H:%M" "$f" 2>/dev/null || stat -c "%y" "$f" 2>/dev/null | cut -d'.' -f1)
    echo "  $name  (modified: $mtime)"
  done
}

# Generate credential filename from URL parts.
# Usage: make_cred_filename cluster env app
make_cred_filename() {
  local cluster="$1"
  local env="$2"
  local app="$3"
  echo "${cluster}_${env}_${app}"
}

# Parse C3 URL into cluster, env, app.
# Usage: parse_c3_url "https://cluster.c3.ai/environment/appname/..."
# Sets: C3_CLUSTER, C3_ENV, C3_APP
parse_c3_url() {
  local url="$1"
  
  if [[ $url =~ ^https?://([^./]+)\.c3\.ai/([^/]+)/([^/]+) ]]; then
    export C3_CLUSTER="${BASH_REMATCH[1]}"
    export C3_ENV="${BASH_REMATCH[2]}"
    export C3_APP="${BASH_REMATCH[3]}"
    return 0
  elif [[ $url =~ ^https?://([^/]+)/([^/]+)/([^/]+) ]]; then
    # Fallback for non-.c3.ai hosts (extract first part of host)
    local host="${BASH_REMATCH[1]}"
    export C3_CLUSTER="${host%%.*}"
    export C3_ENV="${BASH_REMATCH[2]}"
    export C3_APP="${BASH_REMATCH[3]}"
    return 0
  fi
  
  return 1
}
