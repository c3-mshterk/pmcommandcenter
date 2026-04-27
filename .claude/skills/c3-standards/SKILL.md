---
name: c3-standards
description: >
  Install, update, and manage c3standards (coding standards, linting, pre-commit hooks,
  Jarvis steps, versioning) in the current repository. Use when the user asks to:
  (1) Initialize c3standards in a new or existing repo,
  (2) Update c3standards to the latest version or a specific version (e.g., 8.10, 8.9),
  (3) Upgrade or pull the latest c3standards,
  (4) Fix or refresh linting/pre-commit/Jarvis configuration from c3standards,
  (5) Validate, update, or bump package versions (version-validate, version-update, version-bump, version-dependency),
  (6) Set up or install development tools and dependencies via c3standards.
  Replaces the manual c3standards.sh shell script.
metadata:
  group:
    - common
---

# C3 Standards Manager

This skill replaces the `c3standards.sh` shell script. It handles installing, updating, and managing c3standards through agent-driven workflows instead of manual bash commands.

**IMPORTANT -- Automatic routing:** When the user asks to update or upgrade c3standards, do NOT blindly follow the update workflow. First run the [Automatic Init Detection](#automatic-init-detection) check in the Decision Tree. Repos without `c3standards.sh` are on a version older than 8.9 and need the full **init** workflow, not update. The detection logic handles this automatically.

**Out of scope:** The `update-github` command is used exclusively by the GitHub Actions automated upgrader workflow (`.github/workflows/c3standards-upgrader.yml`). Direct the user to run `./c3standards.sh update-github` manually or through CI if they ask about it.

## Automation Principles

This workflow should feel like running the original `c3standards.sh` script -- fast and non-interactive. Follow these rules:

1. **Don't ask for confirmation on standard workflow steps.** Protocol detection, cloning, moving files, installing dependencies, updating configs -- just run them and report the result.
2. **DO ask for confirmation only on these two things:**
   - **Jarvis Smart Merge writes** -- after showing the diff and proposed merge, ask before writing each file
   - **Committing changes** -- ask "Should I commit these changes?" at the end
3. **Always show Jarvis diffs.** Even for trivial changes, display the actual diff so the user understands what happened.
4. **If something fails, stop and report.** Don't ask what to do -- follow the rollback procedure automatically, then report what happened.

## Decision Tree

**Before following the table below, run the [Automatic Init Detection](#automatic-init-detection) check.** It overrides the user's stated intent when the repo needs init instead of update.

| User intent                                                 | Action                                                                       |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------- |
| **Update** c3standards (most common)                        | [Update Workflow](#update-workflow) below                                    |
| **Init** c3standards (first-time setup)                     | Read [references/init-workflow.md](references/init-workflow.md)              |
| Update to a **specific version** (for example, "8.10")      | Derive branch `support/vX.Y`, then follow the appropriate workflow           |
| **Version management** (validate, update, bump, dependency) | [Utility Commands: Version Management](#version-management)                  |
| **Setup or install** development tools                      | [Utility Commands: Development Environment Setup](#dev-environment-setup)    |
| **update-github** or automated upgrader CI                  | Out of scope -- tell user to use `./c3standards.sh update-github` through CI |

### Automatic Init Detection

Every time the user asks to update, upgrade, or pull c3standards, **automatically determine whether the repo actually needs init instead of update.** Do not rely on the user to know the difference. Run this check silently before proceeding with any workflow:

1. **Check for `c3standards.sh`** at the repo root.
2. **Check for `.c3standardsrc`** at the repo root -- read its contents if it exists.

Then apply this logic:

| `c3standards.sh` exists? | `.c3standardsrc` has `branchName`? | Diagnosis                                                                                                                                                                        | Action                                                                                            |
| ------------------------ | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Yes                      | Yes                                | Standards are fully integrated on version 8.9+.                                                                                                                                  | Proceed with **Update Workflow**.                                                                 |
| Yes                      | No / file missing                  | `c3standards.sh` exists but `.c3standardsrc` is absent or incomplete -- likely a partial previous init.                                                                          | Proceed with **Init Workflow** (read [references/init-workflow.md](references/init-workflow.md)). |
| No                       | Yes                                | Unusual state -- `.c3standardsrc` exists without the shell script. Treat as partially integrated.                                                                                | Proceed with **Init Workflow** (read [references/init-workflow.md](references/init-workflow.md)). |
| No                       | No / file missing                  | The repo has **never been integrated with c3standards 8.9+**, or was on an older version that predates the `c3standards.sh` script. This is the most common case requiring init. | Proceed with **Init Workflow** (read [references/init-workflow.md](references/init-workflow.md)). |

**Key insight:** The `c3standards.sh` file was introduced in version 8.9. Repos without it are on an older version (or have never had c3standards). Even if the user says "update", these repos need the full init workflow to get a correct integration. Silently route to init and inform the user: "This repository doesn't have c3standards 8.9+ integrated yet, so I'll run the full initialization workflow instead of a simple update."

Only when **both** `c3standards.sh` exists **and** `.c3standardsrc` contains a valid `branchName` should you use the Update Workflow.

## Key Paths and Tools

These paths are relative to the repository root:

| Variable           | Path                                                        |
| ------------------ | ----------------------------------------------------------- |
| Standards executor | `./c3standards/scripts/helpers/c3standards_executor.py`     |
| Package converter  | `./c3standards/scripts/helpers/package_converter.js`        |
| Lint converter     | `./c3standards/scripts/helpers/lint_converter.js`           |
| Version manager    | `./c3standards/scripts/helpers/semantic-version-manager.py` |
| Setup directory    | `./c3standards/setup/`                                      |
| Jarvis steps       | `.jarvis/steps/`                                            |
| c3standards Jarvis | `c3standards/jarvis/steps/`                                 |

## Version Branch Mapping

The version/branch is referenced in **three files** that must stay in sync:

| File                                         | Location                                | How it gets updated                                 |
| -------------------------------------------- | --------------------------------------- | --------------------------------------------------- |
| `c3standards.sh`                             | Line 17: `C3_STD_BRANCH="support/v8.9"` | Replaced by `move_files` from cloned branch content |
| `.c3standardsrc`                             | `"branchName"` field                    | Written by `create_standards_rc` at workflow end    |
| `.github/workflows/c3standards-upgrader.yml` | Line 16: `source_branch`                | Replaced by `move_files` from cloned branch content |

All three are **naturally updated by the workflow** -- don't manually patch them. The only thing you need is the correct branch to clone.

**Validation guard:** At the start of any update/init workflow, read all three files and compare the branch values. If they disagree, warn the user and ask which version to use before proceeding. This catches mistakes from the c3standards team or remnants of a partial previous update.

When the user requests version X.Y:

1. Read all three files to check current state (validation guard)
2. Clone branch `support/vX.Y` -- the workflow will naturally update all three files
3. After completion, verify all three files are consistent as a final check

## Protocol Selection

Try SSH first, fall back to HTTPS automatically. **Don't ask the user.**

1. Attempt the clone with SSH: `git@github.com:c3-e/c3standards.git`
2. If the clone succeeds, proceed with the workflow
3. If it fails with a **network/protocol error** (connection refused, timeout, host resolution failure), retry with HTTPS: `https://github.com/c3-e/c3standards.git`
4. If it fails with an **authentication/permission error**, don't retry -- follow [Clone Failure Handling](#clone-failure-handling)

| Protocol | URL                                       |
| -------- | ----------------------------------------- |
| SSH      | `git@github.com:c3-e/c3standards.git`     |
| HTTPS    | `https://github.com/c3-e/c3standards.git` |

## Clone Failure Handling

Git clone relies on the user's locally configured credentials (SSH keys, macOS Keychain, git credential helpers, `gh auth` tokens, etc.). The agent doesn't manage or inject tokens.

### Authentication / Permission Errors

Look for these patterns in the error output:

- `Permission denied (publickey)` (SSH)
- `fatal: could not read Username` or `Authentication failed` (HTTPS)
- `remote: Repository not found` (access denied -- GitHub returns 404 for repos you can't see)
- HTTP `403` or `401` errors

If **both protocols fail with auth errors**, or HTTPS fails with an auth error after SSH fallback:

1. **Stop immediately**
2. **Report the error clearly**, including the exact git output
3. **Tell the user they likely don't have access** to the `c3-e/c3standards` repository:
   - "The clone failed due to an authentication or permission error. You may not have access to the `c3-e/c3standards` repository."
   - "To request access, contact the Engineering Excellence (Eng-X) team or ask your manager to request access on your behalf."
4. **Follow the rollback procedure**

### Ambiguous Errors

If you can't determine the cause after both protocols fail:

1. **Report the full error output** from both attempts
2. **Suggest** the user verify access manually: `git ls-remote git@github.com:c3-e/c3standards.git`

## Pre-requisites Check

Verify these tools are available before running any workflow. Check each with `which <tool>`:

| Tool      | macOS install                 | Linux install                                 |
| --------- | ----------------------------- | --------------------------------------------- |
| `python3` | `brew install python`         | `sudo apt-get install -y python3 python3-pip` |
| `ansible` | `pip3 install --user ansible` | `pip3 install --user ansible`                 |
| `vale`    | `brew install vale`           | Download from GitHub releases                 |
| `npm`     | Must already be present       | Must already be present                       |
| `node`    | Must already be present       | Must already be present                       |

Also ensure `lodash` is installed: `npm list lodash || npm install lodash --no-save`

## Error Recovery & Rollback

If any step fails:

1. **Stop immediately** -- don't proceed with further steps
2. **Report the error** with the failed command and its output
3. **Attempt rollback:**
   - Run `git checkout -- .` to restore tracked files
   - Run `git clean -fd` to remove untracked files added by the workflow
   - Clean up the temp directory: `rm -rf $TMP_DIR`
4. **Report rollback result** -- whether the restore succeeded and the repository's current state

**Before starting any workflow**, record the current state so you have a restore point:

```bash
git stash --include-untracked -m "c3standards-pre-update-backup"
```

If rollback is needed, restore with `git stash pop`. On success, drop the stash with `git stash drop`.

## Staleness Detection

Before doing any work on an **update** (not init), check if already up to date:

1. Read `.c3standardsrc` -- extract the `sha` field
2. Run: `git ls-remote <repo-url> refs/heads/<branch>` (use the user's chosen protocol)
3. If `git ls-remote` **fails**, follow the [Clone Failure Handling](#clone-failure-handling) procedure (the same auth/network errors apply)
4. Compare the local SHA against the remote HEAD SHA
5. If they **match**: report "Your c3standards are already up to date (SHA: `<short-sha>` on branch `<branch>`)" and stop
6. If they **differ**: proceed with the update workflow
7. If `.c3standardsrc` doesn't exist: skip this check (fresh repository, needs init)

## Pre-Update Diff Preview

After cloning to the temp directory but **before** making any changes to the user's repository, print a brief summary so the user knows what's coming. **Don't wait for confirmation -- just proceed.**

1. Compare the cloned content against the current repository for key areas:
   - `c3standards/` directory
   - `.github/workflows/`
   - `package.json`
   - `.jarvis/steps/`
2. Print a one-line summary: "This update will modify N files, add M new files, and update K Jarvis steps."
3. Continue to the next step immediately

## Update Workflow

Follow these steps in order. If any step fails, follow the [Error Recovery & Rollback](#error-recovery--rollback) procedure.

### Step 1: Validation Guard

Read the branch from all three version files. If they disagree, warn the user and ask which version to use.

### Step 2: Resolve Protocol

Follow [Protocol Selection](#protocol-selection). Try SSH first, fall back to HTTPS if needed. No user prompt.

### Step 3: Staleness Detection

Follow [Staleness Detection](#staleness-detection). Stop if already up to date.

### Step 4: Pre-requisites Check

Follow [Pre-requisites Check](#pre-requisites-check).

### Step 5: Create Restore Point

```bash
git stash --include-untracked -m "c3standards-pre-update-backup"
```

### Step 6: Clone to Temp Directory

```bash
TMP_DIR=$(mktemp -d)
cd $TMP_DIR
git clone --depth=1 --branch=<branch> <repo-url> .
CLONE_SHA=$(git rev-parse HEAD)
```

If the clone **fails**, follow the [Clone Failure Handling](#clone-failure-handling) procedure. Do not proceed with the remaining steps.

**Stay in `$TMP_DIR`** -- the next step needs it as the working directory.

### Step 7: Pre-Update Diff Preview

Follow [Pre-Update Diff Preview](#pre-update-diff-preview). Print summary and continue.

### Step 8: Move Files

Run from **inside `$TMP_DIR`** (which is where you already are after Step 6). The `move_files` function uses `os.getcwd()` as the source, so the working directory must be the cloned repo:

```bash
python3 "$TMP_DIR/c3standards/scripts/helpers/c3standards_executor.py" move "<repo-root>"
cd <repo-root>
```

After this step, `cd` back to the repo root for subsequent steps.

### Step 9: Update package.json

```bash
node ./c3standards/scripts/helpers/package_converter.js "$TMP_DIR"
echo "" >> package.json
```

### Step 10: Merge .gitignore

```bash
comm -23 "$TMP_DIR/.gitignore" .gitignore >> .gitignore
```

### Step 11: Install Dependencies

```bash
npm install
```

### Step 12: Clean Up Temp Directory

```bash
rm -rf "$TMP_DIR"
```

### Step 13: Uncomment Automated Upgrader

Uncomment lines 6-10 of `.github/workflows/c3standards-upgrader.yml` (the cron schedule). Use platform-appropriate `sed`:

- **macOS**: `sed -i '' -E '6,10s/^([[:space:]]*)#[[:space:]]?/\1/' .github/workflows/c3standards-upgrader.yml`
- **Linux**: `sed -i -E '6,10s/^([[:space:]]*)#[[:space:]]?/\1/' .github/workflows/c3standards-upgrader.yml`

Detect platform with `uname`.

### Step 14: Update .c3standardsrc

```bash
python3 ./c3standards/scripts/helpers/c3standards_executor.py create_standards_rc <CLONE_SHA> <branch>
echo "" >> .c3standardsrc
```

### Step 15: Commit Changes

Ask the user: "Should I commit these changes?" If they decline, skip this step.

```bash
git restore package-lock.json
git add .
pre-commit run || true
git add .
git commit -m "[AUTOMATED CHORE] Pulled the latest update from C3 Standards into <repo-name>" --no-verify
```

Report the commit hash when done.

### Step 16: Jarvis Smart Merge

Follow [Jarvis Smart Merge](#jarvis-smart-merge).

### Step 17: Post-Workflow Verification

Read all three version files and confirm they're consistent. Report success.

Drop the backup stash: `git stash drop` (if it still exists).

## Jarvis Smart Merge

This is the most critical improvement over the original script. Instead of dumping differing files into an `updatedSteps/` folder (which developers often ignored), perform an intelligent per-file merge.

**`config.js` is always excluded** -- it's developer-owned configuration, not distributed by c3standards. The `.jarvis/updatedSteps/` folder isn't created.

**MANDATORY: Always show differences.** Even if the agent determines the changes are trivial, it MUST display what changed so the user understands what's happening. Never silently skip or summarize a file -- show the actual diff for every file that differs.

### Merge Process

For each Jarvis step file (excluding `config.js`):

#### 1. Normalize Formatting

```bash
npx prettier --write .jarvis/steps/<file>
npx prettier --write c3standards/jarvis/steps/<file>
```

#### 2. Compare

```bash
git diff --no-index .jarvis/steps/<file> c3standards/jarvis/steps/<file>
```

Skip **only** if identical after formatting.

#### 3. Read Both Versions and Show Diff

Read the full content of:

- **Existing** (developer's version): `.jarvis/steps/<file>`
- **New** (c3standards version): `c3standards/jarvis/steps/<file>`

**Always display the raw diff output** to the user for this file. Don't summarize -- show it.

#### 4. Analyze Differences

Identify:

- **(a) New logic from c3standards** that must be added (new functions, integrations, structural changes)
- **(b) Developer customizations** that must be preserved (custom config values, added hooks, modified thresholds, repo-specific branches, added functions)
- **(c) Genuine conflicts** where both sides modified the same section

#### 5. Produce Merged Version

Create a merged file that:

- Incorporates all c3standards structural updates and new features
- Preserves all developer customizations
- For genuine conflicts: present both versions and ask the user which to keep or how to combine

#### 6. Present for Confirmation

Show the **full merged file content** to the user. Explain:

- What's new from c3standards
- What was preserved from the developer's version
- Any conflicts that were resolved and how

#### 7. Write on Confirmation

Wait for user confirmation before writing the merged file to `.jarvis/steps/<file>`.

If the user wants changes, adjust and present again. If the user approves, write the file. If the user wants to skip a file, leave it unchanged.

## Utility Commands

For all utility commands, first verify c3standards is initialized by checking that the target file/directory exists. If not, instruct the user to run init first.

### Version Management

All delegate to `python3 ./c3standards/scripts/helpers/semantic-version-manager.py`:

| Command            | User might say                        | Agent runs                                                                                             |
| ------------------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| version-validate   | "Validate my package versions"        | `python3 ./c3standards/scripts/helpers/semantic-version-manager.py version-validate`                   |
| version-update     | "Update my package version to 12.3.0" | `python3 ./c3standards/scripts/helpers/semantic-version-manager.py version-update <args>`              |
| version-bump       | "Bump the patch version"              | `python3 ./c3standards/scripts/helpers/semantic-version-manager.py version-bump <patch\|minor\|major>` |
| version-dependency | "Update my version dependencies"      | `python3 ./c3standards/scripts/helpers/semantic-version-manager.py version-dependency <args>`          |

For **version-bump**: if the user doesn't specify `patch`, `minor`, or `major`, ask which level they want.

### Development Environment Setup

Both delegate to `make` in `./c3standards/setup/`:

| Command | User might say                     | Agent runs                                |
| ------- | ---------------------------------- | ----------------------------------------- |
| setup   | "Set up my development tools"      | `cd ./c3standards/setup/ && make setup`   |
| install | "Install c3standards dependencies" | `cd ./c3standards/setup/ && make install` |

## Init Workflow

For first-time initialization -- or when the [Automatic Init Detection](#automatic-init-detection) determines the repo needs init -- read [references/init-workflow.md](references/init-workflow.md). The init workflow shares many steps with the update workflow but has additional steps (lint conversion, file deletion, Vale configuration) and a different commit message.
