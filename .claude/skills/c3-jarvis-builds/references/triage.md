# Build Triage Reference

## Triage Decision Tree

```
Build DONE?
 ├─ result.status == SUCCESS → Done, no action needed
 ├─ result.status == NON_FATAL_ERROR → Test failures, investigate
 │    └─ Find step results with NON_FATAL_ERROR status
 ├─ result.status == ERROR → Fatal failure
 │    └─ Find step results with ERROR or NON_RETRYABLE_ERROR
 │         └─ Check step.result.error and step.result.errorType
 ├─ result.status == TIMED_OUT → Build exceeded timeout
 │    └─ Check which step was RUNNING when timeout hit
 │         └─ Consider increasing step/build timeout
 └─ result.status == ABORTED → User cancelled
```

## Investigating Test Failures

### Step 1: Identify Failed Steps

```javascript
// Get all step results for a build, excluding retried steps
var results = Jarvis.finalStepResultsFor(
  Filter.eq('step.jarvisBuild', buildId),
  'step.name, status, error'
);

// Filter to failures
var failures = results.filter(r => r.status !== 'SUCCESS' && r.status !== 'IGNORABLE');
```

### Step 2: Drill Into Test Results

```javascript
// For a specific test suite
var testData = JarvisUiUtil.dataForTest(
  uiBranchId,
  buildNumber,
  'myPackage',
  'com.example.MyTest'
);

// Get individual failing test cases
var testCase = JarvisUiUtil.dataForTestCase(
  uiBranchId,
  buildNumber,
  'myPackage',
  'com.example.MyTest',
  'testCaseName'
);
```

### Step 3: Check Test History

```javascript
// See if this test has been failing historically
var history = JarvisUiUtil.testSuiteHistory(
  uiBranchId,
  buildNumber,
  'com.example.MyTest'
);
// Returns map<buildNumber, JarvisUiTestMetrics> showing pass/fail trend
```

### Step 4: View Step Logs

```javascript
// Get Content that contains step artifacts (logs, screenshots, etc.)
var artifactContent = Jarvis.stepArtifactsForId(stepId);
```

## Investigating Infrastructure Failures

### Executor Issues

```javascript
// From Studio UI (JarvisUiUtil)
var executors = JarvisUiUtil.dataForExecutors(FetchSpec.make({ limit: 50 }));

// Orphaned executors (no longer tracked by service)
var orphans = JarvisUiUtil.fetchOrphanedExecutors(FetchSpec.make({ limit: 10 }));
```

## Branch ID Format

Branch IDs for the JarvisUiUtil follow this pattern:

```
<source-control-host>-<org>-<repo>--<branch-group-name>--<branch-name>
```

Example: `github-c3-e-c3base--c3base develop (8.9)--develop`

## Common Build Failure Patterns

| Pattern | Likely Cause | Resolution |
|---------|-------------|------------|
| Step ERROR with `OutOfMemoryError` | Executor ran out of memory | Increase executor memory via node pool or split tests |
| Step TIMED_OUT | Test or step exceeded timeout | Increase `timeout` on step or optimize test |
| Multiple retries then ERROR | Flaky infrastructure | Check executor health, `crashDetection()` |
| NON_FATAL_ERROR on test step | Test assertion failures | Investigate test case, check `testSuiteHistory()` for regression |
| SKIPPED downstream steps | Upstream step failed fatally | Fix the upstream ERROR step first |
| Executor stuck in INITIALIZING | Env provisioning failed | Check cluster resources, `terminateExecutors()` and retry |

## Service Configuration

Key `JarvisService.Config` parameters:

| Config | Default | Description |
|--------|---------|-------------|
| `maxNumberOfExecutors` | 40 | Total executor limit |
| `maxExecutorsPerBuild` | 10 | Executors per build |
| `pollingInterval` | 10m | Step polling interval |
| `defaultStepTimeout` | 4h | Default step timeout |
| `buildTimeout` | 24h | Max build duration |
| `executorMaxAge` | 24h | Max executor lifetime |
| `executorInitializationTimeout` | 30m | Executor startup timeout |
| `executorIdleTimeout` | 30m | Idle executor termination |
| `gracefulTerminationTimeout` | 5m | Graceful shutdown window |

## Pipeline Custom Steps

Jarvis pipelines are defined via `Jarvis.Lambda` functions. The platform provides standard lambdas as seed data:

| Lambda | Purpose |
|--------|---------|
| `stashRepo` | Clone and stash source code |
| `generatePackageSteps` | Auto-generate per-package test steps |
| `generateUiBundles` | Generates the UI for packages that depend on `uiInfrastructure`
| `testPackages` | Run package tests |
