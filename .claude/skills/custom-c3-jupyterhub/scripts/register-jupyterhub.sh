#!/usr/bin/env bash
# Generate an HTML page with JupyterHub connection info and copy buttons.
# Opens in the default browser for easy copying.
# Usage: .cursor/skills/custom-c3-jupyterhub/scripts/register-jupyterhub.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="${REPO_ROOT:-$(cd "$SCRIPT_DIR/../../../.." && pwd)}"

# Source the credential helper and load credentials
source "$SCRIPT_DIR/cred-helper.sh"

if ! load_credentials; then
  exit 1
fi

# Refresh token if missing
if [ -z "${C3_JUPYTERHUB_URL:-}" ] || [ -z "${C3_JUPYTERHUB_TOKEN:-}" ] || [ -z "${C3_JUPYTERHUB_USER:-}" ]; then
  echo "JupyterHub URL, token, or user missing; fetching..."
  if ! bash "$SCRIPT_DIR/get-jupyterhub-token.sh"; then
    echo "Error: Could not fetch JupyterHub token. Check your credentials." >&2
    exit 1
  fi
  # Reload credentials after token fetch
  # shellcheck source=/dev/null
  source "$C3_CRED_FILE"
fi

# Compute server name (cluster, env, app from C3_BASE_URL)
rest="${C3_BASE_URL#*://}"
host="${rest%%/*}"
path_part="${rest#*/}"
cluster="${host%%.*}"
env="${path_part%%/*}"
app="${path_part#*/}"
app="${app%%/*}"
if [ -n "$app" ]; then
  SERVER_NAME="${C3_JUPYTERHUB_SERVER_NAME:-JupyterHub $cluster-$env-$app}"
else
  SERVER_NAME="${C3_JUPYTERHUB_SERVER_NAME:-JupyterHub $cluster-$env}"
fi

# Create HTML file
HTML_FILE="/tmp/jupyterhub-setup-$$.html"

cat > "$HTML_FILE" << 'HTMLEOF'
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JupyterHub Connection Setup</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      max-width: 700px;
      margin: 40px auto;
      padding: 20px;
      background: #f5f5f5;
    }
    h1 { color: #333; margin-bottom: 10px; }
    .subtitle { color: #666; margin-bottom: 30px; }
    .step {
      background: white;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 15px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .step-header {
      display: flex;
      align-items: center;
      margin-bottom: 10px;
    }
    .step-number {
      background: #007acc;
      color: white;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      margin-right: 12px;
      flex-shrink: 0;
    }
    .step-title { font-weight: 600; color: #333; }
    .value-container {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #f8f8f8;
      padding: 12px;
      border-radius: 6px;
      border: 1px solid #e0e0e0;
    }
    .value {
      flex: 1;
      font-family: 'SF Mono', Monaco, 'Courier New', monospace;
      font-size: 13px;
      word-break: break-all;
      color: #333;
    }
    .copy-btn {
      background: #007acc;
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 13px;
      white-space: nowrap;
      transition: background 0.2s;
    }
    .copy-btn:hover { background: #005a9e; }
    .copy-btn.copied {
      background: #28a745;
    }
    .instructions {
      background: #e7f3ff;
      border: 1px solid #b3d7ff;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 25px;
    }
    .instructions h2 { margin-top: 0; color: #0066cc; font-size: 16px; }
    .instructions ol { margin: 0; padding-left: 20px; }
    .instructions li { margin-bottom: 8px; color: #333; }
    .done {
      text-align: center;
      padding: 30px;
      color: #666;
    }
  </style>
</head>
<body>
  <h1>🔗 JupyterHub Connection Setup</h1>
  <p class="subtitle">Copy these values into Cursor's JupyterHub connection dialog</p>

  <div class="instructions">
    <h2>📋 Quick Steps in Cursor:</h2>
    <ol>
      <li>Open any <code>.ipynb</code> notebook file</li>
      <li>Click the <strong>kernel picker</strong> (top right of notebook)</li>
      <li>Select <strong>"Select Another Kernel..."</strong></li>
      <li>Select <strong>"Existing JupyterHub Server..."</strong></li>
      <li>Paste each value below when prompted</li>
    </ol>
  </div>

  <div class="step">
    <div class="step-header">
      <span class="step-number">1</span>
      <span class="step-title">JupyterHub URL</span>
    </div>
    <div class="value-container">
      <span class="value" id="url">__URL__</span>
      <button class="copy-btn" onclick="copyValue('url', this)">Copy</button>
    </div>
  </div>

  <div class="step">
    <div class="step-header">
      <span class="step-number">2</span>
      <span class="step-title">Username</span>
    </div>
    <div class="value-container">
      <span class="value" id="user">__USER__</span>
      <button class="copy-btn" onclick="copyValue('user', this)">Copy</button>
    </div>
  </div>

  <div class="step">
    <div class="step-header">
      <span class="step-number">3</span>
      <span class="step-title">Token</span>
    </div>
    <div class="value-container">
      <span class="value" id="token">__TOKEN__</span>
      <button class="copy-btn" onclick="copyValue('token', this)">Copy</button>
    </div>
  </div>

  <div class="step">
    <div class="step-header">
      <span class="step-number">4</span>
      <span class="step-title">Server Display Name</span>
    </div>
    <div class="value-container">
      <span class="value" id="name">__NAME__</span>
      <button class="copy-btn" onclick="copyValue('name', this)">Copy</button>
    </div>
  </div>

  <div class="done">
    <p>After entering all values, select the <strong>recommended runtime</strong> and you're done! ✅</p>
    <p style="font-size: 13px; color: #999;">You can close this page after setup is complete.</p>
  </div>

  <script>
    function copyValue(id, btn) {
      const text = document.getElementById(id).textContent;
      navigator.clipboard.writeText(text).then(() => {
        btn.textContent = 'Copied!';
        btn.classList.add('copied');
        setTimeout(() => {
          btn.textContent = 'Copy';
          btn.classList.remove('copied');
        }, 2000);
      });
    }
  </script>
</body>
</html>
HTMLEOF

# Replace placeholders with actual values
sed -i '' "s|__URL__|$C3_JUPYTERHUB_URL|g" "$HTML_FILE"
sed -i '' "s|__USER__|$C3_JUPYTERHUB_USER|g" "$HTML_FILE"
sed -i '' "s|__TOKEN__|$C3_JUPYTERHUB_TOKEN|g" "$HTML_FILE"
sed -i '' "s|__NAME__|$SERVER_NAME|g" "$HTML_FILE"

echo "Opening JupyterHub setup helper in browser..."
open "$HTML_FILE"

echo ""
echo "A browser window has opened with your JupyterHub connection details."
echo "Follow the instructions to connect Cursor to JupyterHub."
echo ""
echo "Values for reference:"
echo "  URL:    $C3_JUPYTERHUB_URL"
echo "  User:   $C3_JUPYTERHUB_USER"
echo "  Token:  ${C3_JUPYTERHUB_TOKEN:0:10}..."
echo "  Name:   $SERVER_NAME"
