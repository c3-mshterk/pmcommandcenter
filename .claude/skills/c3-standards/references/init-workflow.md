# Init Workflow

First-time integration of c3standards into a repository. This workflow shares many steps with the [Update Workflow](../SKILL.md#update-workflow) but has additional steps.

## Pre-Check

Before starting, verify that c3standards isn't already integrated:

1. Read `.c3standardsrc` and check if it contains a `branchName` field
2. If it does, standards are already integrated -- tell the user to run **update** instead
3. If it doesn't exist or has no `branchName`, proceed with init

## Init Steps

Follow these steps in order. If any step fails, follow the [Error Recovery & Rollback](../SKILL.md#error-recovery--rollback) procedure.

### Step 1: Validation Guard

Read the branch from `c3standards.sh` line 17. For init, `.c3standardsrc` and the workflow file may not exist yet, so only check what's available.

### Step 2: Resolve Protocol

Follow [Protocol Selection](../SKILL.md#protocol-selection). Try SSH first, fall back to HTTPS if needed. No user prompt.

### Step 3: Pre-requisites Check

Follow [Pre-requisites Check](../SKILL.md#pre-requisites-check).

### Step 4: Create Restore Point

```bash
git stash --include-untracked -m "c3standards-pre-init-backup"
```

### Step 5: Clone to Temp Directory

```bash
TMP_DIR=$(mktemp -d)
cd $TMP_DIR
git clone --depth=1 --branch=<branch> <repo-url> .
CLONE_SHA=$(git rev-parse HEAD)
```

If the clone **fails**, follow the [Clone Failure Handling](../SKILL.md#clone-failure-handling) procedure. Do not proceed with the remaining steps.

**Stay in `$TMP_DIR`** -- the next step needs it as the working directory.

### Step 6: Move Files

Run from **inside `$TMP_DIR`** (which is where you already are after Step 5). The `move_files` function uses `os.getcwd()` as the source:

```bash
python3 "$TMP_DIR/c3standards/scripts/helpers/c3standards_executor.py" move "<repo-root>"
cd <repo-root>
```

After this step, `cd` back to the repo root for subsequent steps.

### Step 7: Configure Vale

If the `.vale/` directory doesn't exist:

```bash
cp c3standards/config/.vale.base.ini .vale.ini
```

If the `.vale/` directory already exists (migrating from older standards):

```bash
python3 ./c3standards/scripts/helpers/c3standards_executor.py move_styles
```

### Step 8: Update package.json

```bash
node ./c3standards/scripts/helpers/package_converter.js "$TMP_DIR"
echo "" >> package.json
```

### Step 9: Merge .gitignore

```bash
comm -23 "$TMP_DIR/.gitignore" .gitignore >> .gitignore
```

### Step 10: Install Dependencies

```bash
npm install
```

### Step 11: Update Linter Configurations

This step is **init-only** (not in the update workflow):

```bash
node ./c3standards/scripts/helpers/lint_converter.js
```

### Step 12: Remove Outdated Files

This step is **init-only** (not in the update workflow):

```bash
python3 ./c3standards/scripts/helpers/c3standards_executor.py delete "<repo-root>"
```

### Step 13: Uncomment Automated Upgrader

Uncomment lines 6-10 of `.github/workflows/c3standards-upgrader.yml`:

- **macOS**: `sed -i '' -E '6,10s/^([[:space:]]*)#[[:space:]]?/\1/' .github/workflows/c3standards-upgrader.yml`
- **Linux**: `sed -i -E '6,10s/^([[:space:]]*)#[[:space:]]?/\1/' .github/workflows/c3standards-upgrader.yml`

### Step 14: Clean Up Temp Directory

```bash
rm -rf "$TMP_DIR"
```

### Step 15: Update .c3standardsrc

```bash
python3 ./c3standards/scripts/helpers/c3standards_executor.py create_standards_rc <CLONE_SHA> <branch>
echo "" >> .c3standardsrc
```

### Step 16: Commit Changes

Ask the user: "Should I commit these changes?" If they decline, skip this step.

```bash
git restore package-lock.json
git add .
pre-commit run || true
git add .
git commit -m "[AUTOMATED CHORE] Integrated C3 Standards into <repo-name>" --no-verify
```

Report the commit hash when done.

### Step 17: Jarvis Smart Merge

Follow [Jarvis Smart Merge](../SKILL.md#jarvis-smart-merge).

### Step 18: Post-Workflow Verification

Read all three version files and confirm they're consistent. Report success.

Drop the backup stash: `git stash drop` (if it still exists).

## Key Differences from Update

| Aspect             | Init                                          | Update                                                |
| ------------------ | --------------------------------------------- | ----------------------------------------------------- |
| Pre-check          | Verifies standards aren't already integrated  | Staleness detection (skip if up to date)              |
| Vale config        | Copies `.vale.base.ini` or migrates styles    | Not needed                                            |
| Lint converter     | Runs `lint_converter.js`                      | Not needed                                            |
| File deletion      | Runs `c3standards_executor.py delete`         | Not needed                                            |
| Pre-update preview | Not performed (first-time, everything is new) | Shows diff summary before applying                    |
| Commit message     | "Integrated C3 Standards into ..."            | "Pulled the latest update from C3 Standards into ..." |
