#!/bin/bash
#
# Install the Microsoft JupyterHub extension into Cursor.
# No arguments required.
#
# SUCCESS: Script outputs "JupyterHub extension installed!"
# Exit 0 = extension was just installed (caller should reload Cursor).
# Exit 2 = extension already installed (caller may skip reload).
# FAILURE: Other non-zero exit and error message.
#
# NOTE: Uses script directory for temp files instead of /var/folders
# to avoid sandbox permission issues when run by Cursor agents.
#

set -e

REPO_URL="https://github.com/Microsoft/vscode-jupyter-hub"
EXT_NAME="vscode-jupyter-hub"

# Use /tmp for temp work (writable even in Cursor agent sandbox)
WORK_DIR="/tmp/jupyterhub-build-$$"

echo "========================================"
echo "Installing JupyterHub extension for Cursor"
echo "========================================"
echo ""

# --- Skip if already installed ---
# Exit 2 = already installed (caller may skip reload). Exit 0 = just installed (caller should reload).
if command -v cursor &> /dev/null; then
	if cursor --list-extensions 2>/dev/null | grep -q "ms-toolsai.jupyter-hub"; then
		echo "JupyterHub extension is already installed."
		echo ""
		echo "========================================"
		echo "JupyterHub extension installed!"
		echo "========================================"
		echo ""
		exit 2
	fi
fi

# --- Check prerequisites ---
echo "[1/6] Checking prerequisites..."

if ! command -v git &> /dev/null; then
    echo "ERROR: git is not installed."
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo "ERROR: npm is not installed. Install Node.js: brew install node"
    exit 1
fi

if ! command -v npx &> /dev/null; then
    echo "ERROR: npx not found. Install Node.js: brew install node"
    exit 1
fi

if ! command -v cursor &> /dev/null; then
    echo "ERROR: Cursor CLI not found."
    echo "Install it via Cursor: Cmd+Shift+P -> 'Shell Command: Install cursor command in PATH'"
    exit 1
fi

echo "All prerequisites satisfied."
echo ""

# --- Create work directory and ensure cleanup ---
echo "[2/6] Preparing build directory..."
rm -rf "$WORK_DIR" 2>/dev/null || true
mkdir -p "$WORK_DIR"
trap "rm -rf '$WORK_DIR'" EXIT
echo "Using: $WORK_DIR"
echo ""

# --- Clone repository ---
echo "[3/6] Cloning $REPO_URL..."
git clone --depth 1 "$REPO_URL" "$WORK_DIR/$EXT_NAME"
cd "$WORK_DIR/$EXT_NAME"
echo "Clone complete."
echo ""

# --- Install dependencies ---
echo "[4/6] Installing npm dependencies..."
npm install
echo "Dependencies installed."
echo ""

# --- Build extension ---
echo "[5/6] Building extension..."
npx esbuild ./src/extension.node.ts --bundle --outfile=dist/extension.node.js --external:vscode --external:node:crypto --format=cjs --platform=node --sourcemap
npx esbuild ./src/extension.web.ts --bundle --outfile=dist/extension.web.js --external:vscode --external:node:crypto --format=cjs --target=es2018 --define:global=this --sourcemap
echo "Build complete."
echo ""

# --- Package and install ---
echo "[6/6] Packaging and installing extension..."
npx @vscode/vsce package --no-yarn --no-dependencies -o jupyterhub.vsix

if [ ! -f "jupyterhub.vsix" ]; then
    echo "ERROR: VSIX file not found after packaging"
    exit 1
fi

cursor --install-extension "./jupyterhub.vsix"

echo ""
echo "========================================"
echo "JupyterHub extension installed!"
echo "========================================"
echo ""
echo "Next: Reload Cursor to activate the extension."
