---
name: c3-runtime-installation
description: |
  Install and manage runtimes for C3 AI applications. Use when working with application code that requires specific runtime dependencies. Handles async runtime installation, status polling, and verification. Critical for executing application functions that depend on custom libraries.
metadata:
  group:
    - common
---

# C3 AI Runtime Installation (Application-Agnostic)

## Overview

Before executing any application code on the C3 platform, the required runtime for the application must be installed. Runtime installation is an **async operation** that can take 2-15 minutes.

| Parameter      | Description                                                           |
| -------------- | --------------------------------------------------------------------- |
| `RUNTIME_NAME` | Required input. Must end with `-server-py4j` for server-side runtime. |

**Example runtimes:**

- `py-timeseriesanalysis-server-py4j`
- `py.3.12-huggingface_312-server-py4j`

**Note:** The runtime will only become usable when `isInstalled` returns `True` and async action reports `hasCompleted()`.

---

## Agent Workflow

**CRITICAL**: When starting work on a C3 AI application:

| Step | Action                         | Details                                    |
| ---- | ------------------------------ | ------------------------------------------ |
| 1    | Check if runtime is installed  | If `True`, skip to Step 5                  |
| 2    | Submit async installation      | Save the `action_id` for polling           |
| 3    | Continue non-blocking tasks    | Work on tasks that don't require execution |
| 4    | Poll every 60 seconds          | Check `hasCompleted()` and errors          |
| 5    | Execute runtime-dependent code | Only after successful installation         |

### Non-Blocking Tasks (Step 3)

While runtime installs, work on:

- Writing React components and pages
- Creating C3 type definitions (.c3typ files)
- Writing implementation files (.py, .js)
- Creating seed data JSON files
- Planning ML workflows and architecture
- Setting up test file structure

### After Installation (Step 5)

- ✅ Run code on the application that requires a runtime
- ✅ Run fetch calls, upsert data (these don't require a runtime)
- ❌ Do not run functions requiring runtime before installation completes

---

## Code Reference

### 1. Check if Installed

```python
RUNTIME_NAME = "<RUNTIME_NAME>"  # Must end with "-server-py4j"

runtime = c3.Py.Runtime.forName(RUNTIME_NAME)
is_installed = c3.Py.libraryManager().isInstalled(runtime)
print(f"Runtime installed: {is_installed}")
```

### 2. Submit Async Installation

```python
RUNTIME_NAME = "<RUNTIME_NAME>"  # Must end with "-server-py4j"

spec = c3.AsyncActionSpec(
    typeName="CondaLibraryManager",
    action="installRuntime",
    args={"runtime": c3.Py.Runtime.forName(RUNTIME_NAME)}
)
action = c3.AsyncAction.submit(spec)
action_id = action.id  # SAVE THIS - needed for polling
print(f"Runtime install started. Action ID: {action_id}")
```

### 3. Poll Status & Check Errors

```python
# Poll using saved action_id (run every ~60 seconds)
action = c3.AsyncAction.forId(action_id).get()

if action.hasCompleted():
    # Check for errors
    if hasattr(action, 'statusMessage') and action.statusMessage:
        print(f"Status: {action.statusMessage}")
    if hasattr(action, 'error') and action.error:
        print(f"ERROR: {action.error}")
    if hasattr(action, 'errorMessage') and action.errorMessage:
        print(f"ERROR: {action.errorMessage}")

    # Verify runtime is actually installed
    runtime = c3.Py.Runtime.forName(RUNTIME_NAME)
    if c3.Py.libraryManager().isInstalled(runtime):
        print("SUCCESS: Runtime installed")
    else:
        print("FAILED: Action completed but runtime not installed")
        print(action)  # Print full action for debugging
else:
    print("Still installing... poll again in 60 seconds")
```

### 4. List All Installed Runtimes (JS)

```javascript
var installed = Py.Runtime.fetch().objs.filter(function (t) {
  return Py.libraryManager().isInstalled(Py.Runtime.forName(t.name));
});
console.log(installed);
```
