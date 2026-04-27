---
name: custom-c3-jupyterhub
description: 'C3 AI data scientist workflow: setup credentials, console API (curl), JupyterHub (connect, run notebook), resync packages. Use when: (1) Installing JupyterHub extension, (2) Setting up credentials and JupyterHub connection, (3) Running or restarting a notebook, (4) Making authenticated C3 API calls via curl, (5) Resyncing C3 packages after type/impl changes. **CRITICAL: Console API MUST NEVER be used to remove data or execute remove/removeAll/delete/deleteAll or similar destructive operations.**'
metadata:
  group:
    - custom
---

# C3 AI JupyterHub

Five flows: install extension, setup JupyterHub, run notebook, console API, resync packages.

> ⚠️ **macOS only** — This skill uses AppleScript for UI automation (Flows 1, 3, 5). Console API (Flow 4) works on any platform.

---

## ⚠️ CRITICAL: Console API — Data Removal Protection

**When using the Console API (curl) section of this skill:**

- **NEVER** execute commands that remove or delete data.
- **NEVER** call methods or pass payloads containing: `remove`, `removeAll`, `delete`, `deleteAll`, `drop`, `clear`, `erase`, `purge`, `destroy` (or variants).
- If the user asks to remove/delete data, **STOP** and say this skill cannot be used for that; suggest C3 Studio or proper C3 workflows instead.

---

## ⚠️ Line Endings (CRLF Prevention)

**Before running any scripts**, check for Windows line endings which cause `: command not found` errors:

```bash
# Check and fix CRLF line endings
SCRIPTS_DIR=".cursor/skills/custom-c3-jupyterhub/scripts"
if file "$SCRIPTS_DIR"/*.sh | grep -q CRLF; then
  echo "CRLF found - fixing..."
  for f in "$SCRIPTS_DIR"/*.sh; do
    tr -d '\r' < "$f" > /tmp/fix.sh && mv /tmp/fix.sh "$f" && chmod +x "$f"
  done
else
  echo "Line endings OK"
fi
```

Use `required_permissions: ["all"]` if CRLF is found.

**When creating credentials files:** Always use Shell `printf` command, never the Write tool (which may introduce CRLF).

---

## Credential Storage

Credentials are stored in `.c3_credentials/` directory with naming convention:

```
.c3_credentials/{cluster}_{env}_{app}
```

**Examples:**

- `.c3_credentials/prdazdemo_jertol_c3training`
- `.c3_credentials/dev_myenv_myapp`

**Auto-selection:** The most recently modified file is used automatically.

**Override:** Set `C3_CRED_FILE` environment variable to use a specific file.

**List credentials:** `source .cursor/skills/custom-c3-jupyterhub/scripts/cred-helper.sh && list_credentials`

---

## Skill Structure

```
.cursor/skills/custom-c3-jupyterhub/
├── SKILL.md
├── assets/
│   └── .c3_credentials.example
└── scripts/
    ├── cred-helper.sh             # Shared credential resolution helper
    ├── install-jupyterhub.sh      # Flow 1: Install extension
    ├── reload-cursor.applescript  # Reload Cursor (ends agent session)
    ├── setup-credentials.sh       # Flow 2: Consolidated setup (credentials + JupyterHub)
    ├── get-jupyterhub-token.sh    # Flow 2: Get JupyterHub token (called by setup)
    ├── register-jupyterhub.sh     # Flow 2: Open browser helper (called by setup)
    ├── run-notebook.applescript   # Flow 3: Restart kernel and run all
    └── resync-packages.applescript # Flow 5: Resync C3 packages
```

---

## Flow 1: Install JupyterHub Extension

Installs the JupyterHub extension and reloads Cursor. **This ends the agent session** (reloading Cursor disconnects the agent). No further actions should be expected after this flow.

**Requires:** Node.js/npm, Cursor CLI in PATH.

### Agent instructions

1. Run install script:

   ```bash
   .cursor/skills/custom-c3-jupyterhub/scripts/install-jupyterhub.sh
   ```

   Use `required_permissions: ["all"]`.

   - Exit **0** = just installed
   - Exit **2** = already installed (skip reload)

2. If exit 0, reload Cursor:

   ```bash
   osascript .cursor/skills/custom-c3-jupyterhub/scripts/reload-cursor.applescript
   ```

   Use `required_permissions: ["all"]`. **This ends the session.** Tell the user before running: "I'll reload Cursor now to activate the extension. You'll need to start a new chat after."

3. If exit 2 (already installed), tell the user: "JupyterHub extension is already installed."

---

## Flow 2: Setup JupyterHub

Creates credentials, gets JupyterHub token, and opens browser helper for connection.

**Requires:** JupyterHub extension must be installed first.

### Agent instructions

**Step 1 — Check extension**

Before starting, check if extension is installed:

```bash
cursor --list-extensions 2>/dev/null | grep -q "ms-toolsai.jupyter-hub" && echo "installed" || echo "not installed"
```

If **not installed**, ask the user:

> "The JupyterHub extension is not installed. Would you like me to install it? Note: This will reload Cursor and end our chat. You'll need to run setup again afterward."

If they say yes, run [Flow 1](#flow-1-install-jupyterhub-extension). Otherwise, stop.

**Step 2 — Ask for credentials (once)**

Ask for only these two values:

1. **C3 console URL for your app**  
   Example: `https://example.c3.ai/environment/appname/static/console/index.html`

2. **Auth cookie (c3auth)**  
   Explain: Open C3 console → F12 → Application/Storage → Cookies → site URL → copy the **Value** of the **`c3auth`** cookie.

**Step 3 — Run setup script**

After user provides both values, run the consolidated setup script:

```bash
.cursor/skills/custom-c3-jupyterhub/scripts/setup-credentials.sh \
  --url "<console URL>" \
  --cookie "<auth cookie>" \
  --force
```

Use `required_permissions: ["all", "network"]`.

The script will:

- Parse the URL and extract cluster/env/app
- Create `.c3_credentials/` directory
- Add it to `.gitignore`
- Write the credentials file (with proper line endings)
- Fetch JupyterHub token
- Open browser helper with connection details

**Step 4 — Guide user**

Tell the user:

> "A browser page has opened with your JupyterHub connection details. Follow the instructions there: open any `.ipynb` notebook → click kernel picker (top right) → 'Select Another Kernel...' → 'Existing JupyterHub Server...' → paste each value using the copy buttons."

### Alternative: Skip JupyterHub

If the user only needs Console API access (no notebooks):

```bash
.cursor/skills/custom-c3-jupyterhub/scripts/setup-credentials.sh \
  --url "<console URL>" \
  --cookie "<auth cookie>" \
  --skip-jupyterhub --force
```

---

## Flow 3: Run Notebook

Restart kernel and run all cells for a Jupyter notebook.

**Requires:** macOS Accessibility permissions for Terminal (System Settings → Privacy & Security → Accessibility → enable Terminal).

### Agent instructions

```bash
osascript .cursor/skills/custom-c3-jupyterhub/scripts/run-notebook.applescript "path/to/notebook.ipynb"
```

Use `required_permissions: ["all"]`. Notebook path is relative to workspace root.

**If AppleScript fails** (permission error), tell user to:

1. Grant Accessibility permission to Terminal, OR
2. Run manually: Open notebook → Cmd+Shift+P → "Jupyter: Restart Kernel and Run All Cells"

---

## Flow 4: Console API

Execute C3 API calls via curl. **Never use for remove/delete operations.**

**Requires:** Credentials from [Flow 2](#flow-2-setup-jupyterhub).

### Agent instructions

Always source the credential helper before curl (run from repo root):

```bash
source .cursor/skills/custom-c3-jupyterhub/scripts/cred-helper.sh && load_credentials
```

Or source a specific credentials file directly:

```bash
source .c3_credentials/<cluster>_<env>_<app>
```

### Endpoint pattern

`$C3_BASE_URL/api/8/{TypeName}/{methodName}`

### Examples

**fetchCount:**

```bash
source .cursor/skills/custom-c3-jupyterhub/scripts/cred-helper.sh && load_credentials
curl -s -X POST \
  -H "Cookie: c3auth=$C3_AUTH_COOKIE" \
  -H "Content-Type: application/json" \
  "$C3_BASE_URL/api/8/Item/fetchCount" \
  -d '{"spec": {}}'
```

**fetch:**

```bash
source .cursor/skills/custom-c3-jupyterhub/scripts/cred-helper.sh && load_credentials
curl -s -X POST \
  -H "Cookie: c3auth=$C3_AUTH_COOKIE" \
  -H "Content-Type: application/json" \
  "$C3_BASE_URL/api/8/Item/fetch" \
  -d '{"spec": {"limit": 10, "include": "this"}}'
```

**service method:**

```bash
source .cursor/skills/custom-c3-jupyterhub/scripts/cred-helper.sh && load_credentials
curl -s -X POST \
  -H "Cookie: c3auth=$C3_AUTH_COOKIE" \
  -H "Content-Type: application/json" \
  "$C3_BASE_URL/api/8/MyService/myMethod" \
  -d '{"arg1": "value1", "arg2": 123}'
```

### Safety check

Before any curl, verify **method name** and **request body** do not contain: remove, removeAll, delete, deleteAll, drop, clear, erase, purge, destroy. If they do, refuse and suggest C3 Studio.

### Quick test

Verify credentials work by fetching current user:

```bash
source .cursor/skills/custom-c3-jupyterhub/scripts/cred-helper.sh && load_credentials
curl -s -H "Cookie: c3auth=$C3_AUTH_COOKIE" "$C3_BASE_URL/api/8/User/me" | head -c 200
```

---

## Flow 5: Resync Packages

Resync C3 local packages after changing `.c3typ` or `.py`/`.js` implementations.

**Requires:** macOS Accessibility permissions for Terminal.

### Agent instructions

```bash
osascript .cursor/skills/custom-c3-jupyterhub/scripts/resync-packages.applescript
```

Use `required_permissions: ["all"]`.

**If AppleScript fails**, tell user to run manually: Cmd+Shift+P → "resync" → "C3: Resync Local Packages"

---

## Troubleshooting

### CRLF / Line ending errors

- `: command not found` errors when running scripts → Scripts have Windows line endings (CRLF). Fix with:

  ```bash
  tr -d '\r' < script.sh > /tmp/fixed.sh && mv /tmp/fixed.sh script.sh && chmod +x script.sh
  ```

  Use `required_permissions: ["all"]`.

- `URL rejected: Malformed input to a URL function` from curl → Credentials file has CRLF. Recreate using Shell `printf` command (not Write tool):
  ```bash
  printf 'export C3_BASE_URL="%s"\nexport C3_AUTH_COOKIE="%s"\n' "URL" "TOKEN" > .c3_credentials/file
  ```

### AppleScript errors

- `osascript is not allowed to send keystrokes` → Grant Accessibility permission to Terminal
- `Can't get application "Cursor"` → Ensure Cursor is in `/Applications`

### Console API errors

- HTML instead of JSON → Check URL format and auth cookie
- 401/403 errors → Cookie expired; re-run Flow 2

### JupyterHub connection errors

- Token errors → Refresh token with `get-jupyterhub-token.sh` then `register-jupyterhub.sh`
- Tokens typically expire after ~24 hours of inactivity
- Check token validity:
  ```bash
  source .cursor/skills/custom-c3-jupyterhub/scripts/cred-helper.sh && load_credentials
  curl -s -H "Authorization: token $C3_JUPYTERHUB_TOKEN" "$C3_JUPYTERHUB_URL/hub/api/user"
  ```
- To refresh just the token (without full setup): run Flow 2's JupyterHub scripts directly

### Multiple credentials

- List available: `source .cursor/skills/custom-c3-jupyterhub/scripts/cred-helper.sh && list_credentials`
- Use specific file: `export C3_CRED_FILE=.c3_credentials/<filename>`

---

## Summary

| Flow | Purpose           | Command                                                       |
| ---- | ----------------- | ------------------------------------------------------------- |
| 1    | Install extension | `install-jupyterhub.sh` then `reload-cursor.applescript`      |
| 2    | Setup JupyterHub  | `setup-credentials.sh --url "..." --cookie "..." --force`     |
| 3    | Run notebook      | `osascript run-notebook.applescript "path/to/notebook.ipynb"` |
| 4    | Console API       | `source cred-helper.sh && load_credentials && curl ...`       |
| 5    | Resync packages   | `osascript resync-packages.applescript`                       |
| —    | Refresh token     | `get-jupyterhub-token.sh` then `register-jupyterhub.sh`       |
