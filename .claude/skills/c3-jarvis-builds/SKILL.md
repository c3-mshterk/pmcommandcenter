---
name: c3-jarvis-builds
description: |
  Work with the Jarvis CI/CD build system for C3 AI. Use when the agent needs to: (1) Check build status for a branch, (2) Trigger or abort builds, (3) Triage test failures from a build, (4) Inspect build steps, executors, and logs, (5) Register or configure branch groups, (6) Understand build pipeline structure and step DAGs, (7) View build reports and test results, (8) Debug build infrastructure issues, (9) Generate build status reports.
metadata:
  group:
    - custom
  tags:
    - studio
    - jarvis
---

# C3 AI Jarvis Build System

Jarvis (Just A Really Very Intelligent System) is C3's CI/CD pipeline. It follows a microservice architecture: **Jarvis** (proxy on client apps) communicates with **JarvisService** (manages builds, steps, executors) which delegates step execution to **JarvisExecutor** environments.

> **Note:** All `Jarvis.*` types are defined in the **jarvis** package. For customer code to interact with the `Jarvis` proxy type, it must depend on `jarvis` package and be connected to a JarvisService. Generally, users will be interacting with Jarvis via a client app (e.g., Studio).

## Quick Reference

| Operation              | Code                                                |
| ---------------------- | --------------------------------------------------- |
| Get build by ID        | `Jarvis.buildForId(buildId, true)`                  |
| Trigger build          | `Jarvis.triggerBuild(jarvisBranchId, forceRefresh)` |
| Abort build            | `Jarvis.abort(build)`                               |
| Get build pipeline URL | `Jarvis.buildPipelineUrl(buildId)`                  |
| Get step by ID         | `Jarvis.stepForId(stepId, true)`                    |
| Get step artifacts     | `Jarvis.stepArtifactsForId(stepId)`                 |
| Get report             | `Jarvis.reportForId(reportId)`                      |
| Terminate executors    | `Jarvis.terminateExecutors(executorIds)`            |
| Force terminate all    | `Jarvis.forceTerminateAllExecutors(true)`           |
| Performance metrics    | `Jarvis.fetchPerformanceMetrics()`                  |

## Architecture

```
┌────────────┐          ┌────────────────┐          ┌─────────────────┐
│ Client App │  RPC     │ JarvisService  │  Runs    │ JarvisExecutor  │
│ (Studio)   │ ──────→  │ (builds, steps │ ──────→  │ (runs steps on  │
│ Jarvis     │          │  executors)    │          │  isolated envs) │
│ (Proxy)    │          │ (Service)      │          │ (Daemon)        │
└────────────┘          └────────────────┘          └─────────────────┘
```

**Build flow:** Commit detected → Build scheduled → Executor provisioned → Steps executed (DAG) → Results collected → Build completes

## Core Types

### Jarvis.Build

Represents a single pipeline run:

| Field            | Type                  | Description                                    |
| ---------------- | --------------------- | ---------------------------------------------- |
| `branch`         | `!string`             | Branch name                                    |
| `sha`            | `!string`             | Commit SHA                                     |
| `state`          | `Jarvis.State`        | Current state                                  |
| `result`         | `Jarvis.Build.Result` | Build outcome                                  |
| `buildNumber`    | `int`                 | Unique per-branch number                       |
| `repositoryUrl`  | `!string`             | Source repo URL (serialized `GitUrl`)          |
| `prUrl`          | `string`              | PR URL if present                              |
| `jarvisFilePath` | `string`              | Path to pipeline config file                   |
| `firstStepName`  | `string`              | First lambda (default: `generatePackageSteps`) |

#### Build / Step / Executor States (`Jarvis.State`)

| State          | Description                                                 |
| -------------- | ----------------------------------------------------------- |
| `PENDING`      | Scheduled, not yet picked up (Build, Step, Executor)        |
| `INITIALIZING` | Executor infrastructure starting (Executor)                 |
| `ASSIGNED`     | Step assigned to executor (Step)                            |
| `RUNNING`      | Actively executing (Build, Step, Executor)                  |
| `TIMING_OUT`   | Being terminated (timed out) (Build, Step)                  |
| `ABORTING`     | Being aborted by user (Build, Step, Executor)               |
| `DONE`         | Completed (check result for status) (Build, Step, Executor) |

#### Build Result Status (`Jarvis.Build.Status`)

| Status            | Description                            |
| ----------------- | -------------------------------------- |
| `SUCCESS`         | All steps passed                       |
| `NON_FATAL_ERROR` | Completed with non-fatal test failures |
| `ERROR`           | Fatal error during execution           |
| `TIMED_OUT`       | Did not finish within allocated time   |
| `ABORTED`         | User-initiated abort                   |

### Jarvis.Step

A pipeline step within a build:

| Field                       | Type            | Description                 |
| --------------------------- | --------------- | --------------------------- |
| `jarvisBuild`               | `!Jarvis.Build` | Parent build                |
| `name`                      | `string`        | Step name                   |
| `state`                     | `Jarvis.State`  | Execution state             |
| `executor`                  | `string`        | Executor app ID             |
| `next`                      | `Jarvis.Step`   | Next step in chain          |
| `retryOf`                   | `Jarvis.Step`   | Previous retry attempt      |
| `retryCount`                | `int`           | Current retry count         |
| `maxRetries`                | `int`           | Max retries allowed         |
| `timeout`                   | `Duration`      | Step timeout                |
| `continueOnUpstreamFailure` | `boolean`       | Run even if upstream failed |

#### Step Result Status (`Jarvis.Step.Status`)

Ordered by severity (low to high):

| Status                | Description                        | Downstream Impact        |
| --------------------- | ---------------------------------- | ------------------------ |
| `IGNORABLE`           | Non-impactful result               | Steps continue           |
| `SUCCESS`             | Step passed                        | Steps continue           |
| `NON_FATAL_ERROR`     | Test failures but not fatal        | Steps continue           |
| `NON_RETRYABLE_ERROR` | Fatal, no retry                    | Steps continue           |
| `SKIPPED`             | Upstream failure skipped this step | N/A                      |
| `ERROR`               | Fatal error                        | Downstream steps skipped |
| `TIMED_OUT`           | Execution exceeded timeout         | Downstream steps skipped |
| `ABORTED`             | User-aborted                       | Downstream steps skipped |

## Branch Groups and Build Triggers

### Jarvis.BranchGroup

Groups branches by regex pattern for build configuration:

```javascript
Jarvis.registerBranchGroup(
  Jarvis.BranchGroup.make({
    name: 'my-repo develop',
    repository: Jarvis.GitRepository.make({
      url: 'https://github.com/c3-e/my-repo',
      sourceControlType: 'GITHUB',
    }),
    regex: '^develop$',
    baseBranch: 'develop',
    triggerOptions: Jarvis.BranchGroup.TriggerOptions.make({
      frequency: '15m',
      maxConcurrentBuilds: 2,
      dataDuration: '15d',
      shaAgeThreshold: '2d',
    }),
  }),
  token // source control access token
);
```

### Trigger Options

| Option                        | Default                | Description                        |
| ----------------------------- | ---------------------- | ---------------------------------- |
| `frequency`                   | `15m`                  | Polling interval for new commits   |
| `onlyTriggerBuildsManually`   | `false`                | Disable auto-triggering            |
| `buildWithNoPr`               | `false`                | Build branches without open PRs    |
| `triggerIfNoDiffWithPrevious` | `false`                | Rebuild same commit                |
| `dataDuration`                | `15d`                  | How long to keep build data        |
| `maxBuildRetention`           | `100`                  | Max builds per branch to retain    |
| `shaAgeThreshold`             | `2d`                   | Max commit age for triggering      |
| `maxConcurrentBuilds`         | `1`                    | Concurrent builds per branch group |
| `serverVersion`               | —                      | Server version override            |
| `firstStepName`               | `generatePackageSteps` | Initial pipeline step              |

## Checking Build Status

### Via Jarvis Proxy

```javascript
// Get build by ID
var build = Jarvis.buildForId('my-build-id', true);
build.state; // 'RUNNING', 'DONE', etc.
build.result.status; // 'SUCCESS', 'ERROR', etc.
build.buildNumber;
build.branch;
build.sha;

// Get pipeline URL for Studio
Jarvis.buildPipelineUrl(build.id);
```

## Accessing Jarvis branch ID

In many cases, you may have the branch name but not the internal branch ID used by Jarvis. To get the branch ID, you need the following information: branch name, repository url, and branch group name. With this information, you can query the JarvisService to retrieve the branch ID. Here's how you can do it:

```javascript
// Get branch ID by name
var branchName = 'feature/myCoolFeature';
var repositoryUrl = 'https://github.com/c3-e/my-repo';
var branchGroupName = 'feature branches';
var jarvisBranchId = Jarvis.accessData('JarvisService.Branch', 'fetch', {
  filter: Filter.eq('gitBranch.name', branchName)
    .and()
    .eq('repository.url', repositoryUrl)
    .and()
    .eq('branchGroup.name', branchGroupName),
}).objs[0].id;
```

## Accessing Jarvis builds

If you have the branch ID and want to find all the builds, you can query the JarvisService for builds associated with that branch. Here's how you can do it:

```javascript
var jarvisBranchId = 'jarvisBranchId';
var latestBuilds = Jarvis.accessData('JarvisService.Build', 'fetch', {
  filter: Filter.eq('serviceBranch', jarvisBranchId),
  order: 'descending(meta.created)',
}).objs;
```

## Accessing repository id

If you have the repository URL and want to find the repository ID, you can query the JarvisService for the repository. Here's how you can do it:

```javascript
var repositoryUrl = 'https://github.com/c3-e/my-repo';
var repositoryId = Jarvis.accessData('JarvisService.Repository', 'fetch', { filter: Filter.eq('url', repositoryUrl) })
  .objs[0].id;
```

## Triggering and Managing Builds

```javascript
// Trigger a build
var build = Jarvis.triggerBuild(
  Jarvis.Branch.make({ id: jarvisBranchId }),
  true // forceRefresh latest SHA
);

// Trigger with custom config
var build = Jarvis.triggerBuild(
  Jarvis.Branch.make({ id: branchId }),
  { key: 'value' }, // build config JSON
  true
);

// Abort a running build
Jarvis.abort(Jarvis.Build.make({ id: buildId }));
```

## Build Reports

Reports store arbitrary data generated during builds:

```javascript
// Retrieve a report
var report = Jarvis.reportForId(reportId, true);
report.data; // JSON data
report.content; // binary content
report.category; // report category
report.subcategory;
report.metricData; // map of metric name -> value
```

## Build Configuration

### Service-Level Config

```javascript
// Get all service config
Jarvis.serviceConfigKeyValues();

// Set service config value
Jarvis.setServiceConfigValue('key', 'value');
```

### Branch Group Config

```javascript
// Get branch group config
Jarvis.branchGroupConfigKeyValues(branchGroupId);

// Set branch group config
Jarvis.setBranchGroupConfigValue(branchGroupId, 'key', 'value');

// Set branch group secret
Jarvis.setBranchGroupSecretValue(branchGroupId, 'key', 'secret');
```

### Build-Level Config

```javascript
// Get build config values
Jarvis.buildConfigKeyValues(buildId);
```

### Via JarvisUiUtil (from Studio apps)

## Accessing UI branch ID

Many of the below APIs call for "uiBranchId" which is different from the "jarvisBranchId" used in the JarvisService APIs. The uiBranchId is an internal identifier used by the Jarvis UI to reference branches. To get the uiBranchId, you can use the following approach:

```
var repositoryId = 'my-repo';
var bgName = 'feature branches';
var branchName = 'feature/myCoolFeature';
var uiBranchId = `${repositoryId}--${bgName}--${branchName}`;
```

```javascript
// Get branch details
var branch = JarvisUiUtil.dataForBranch(uiBranchId);

// Get build details
var build = JarvisUiUtil.dataForBuild(uiBranchId, buildNumber);

// Get builds for branch
var builds = JarvisUiUtil.fetchBranchBuildsDetail(uiBranchId, FetchSpec.make({ limit: 5 }));

// Get pipeline steps
var steps = JarvisUiUtil.fetchBuildPipelineSteps(buildId);

// Get test details for a package
var test = JarvisUiUtil.dataForTest(uiBranchId, buildNumber, pkgName, testSuite);

// Test failure details including test cases
var testCase = JarvisUiUtil.dataForTestCase(uiBranchId, buildNumber, pkgName, testSuite, testCaseName);

// Build test history (by build number)
var history = JarvisUiUtil.buildTestHistory(uiBranchId, cutOffBuildNumber);

// Build queue
var queue = JarvisUiUtil.fetchBuildQueueData(FetchSpec.make({ limit: 20 }));
```

## Triage Workflow

For detailed triage guidance, see [references/triage.md](references/triage.md).

### Quick Triage Steps

1. **Check the build result**: `build.result.status`
2. **Get step result details**: look at `step.result.status` and `step.result.error`
3. **For test failures**: use `JarvisUiUtil.dataForTest(...)` to get suite-level results, then `dataForTestCase(...)` for individual test cases
4. **View step logs**: `Jarvis.stepArtifactsForId(stepId)` for logs and artifacts
5. **Check test history**: `JarvisUiUtil.testSuiteHistory(...)` to see if failure is new or recurring

## Best Practices

- Use `JarvisUiUtil` methods for UI data retrieval — they are optimized for display with proper formatting
- Use `Jarvis` for programmatic build management (trigger, abort, config)
- Check `build.state` before `build.result` — result only exists when state is `DONE`
- Use `forceRefresh: true` when triggering builds to ensure the latest SHA is used
- Monitor `Jarvis.fetchPerformanceMetrics()` for executor efficiency
- Set appropriate `timeout` on steps to avoid builds hanging indefinitely
- Use `maxRetries` on flaky steps rather than re-triggering the entire build

## Common Anti-Patterns

1. **Polling build state in a tight loop** — use reasonable intervals (30s+)
2. **Ignoring `NON_FATAL_ERROR`** — these indicate test failures that need investigation
3. **Not setting step timeouts** — defaults to service config (4h), may hang builds
4. **Hardcoding branch names** — use `Jarvis.BranchGroup` for pattern-based matching
5. **Triggering builds without checking for running ones** — respect `maxConcurrentBuilds`

## Detailed Reference

- For build triage, debugging, and Jenkins integration, see [references/triage.md](references/triage.md)
