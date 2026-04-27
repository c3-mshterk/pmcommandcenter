---
name: c3-cluster-admin
description: |
  Manage C3 AI clusters, environments, apps, and server nodes. Use when the agent needs to: (1) Start/stop/restart environments or apps, (2) Configure node pools and auto-scaling, (3) Monitor cluster health and server status, (4) Manage application probes (readiness/liveness), (5) Configure app modes and logging, (6) Perform post-install cluster setup, (7) Troubleshoot cluster or app issues, (8) Manage app-to-app access and roles.
metadata:
  group:
    - custom
---

# C3 AI Cluster Administration

C3 clusters follow a hierarchy: `Cluster` > `Env` > `App` > `Server` (nodes). Each level has management APIs for lifecycle, configuration, monitoring, and security. Key types: `Cluster`, `Env`, `App`, `Server`, `App.NodePool`.

## Quick Reference

| Operation       | Code                           |
| --------------- | ------------------------------ |
| Current cluster | `C3.cluster()`                 |
| List envs       | `C3.cluster().envs()`          |
| List apps       | `env.apps()`                   |
| Start env       | `C3.cluster().startEnv(spec)`  |
| Start app       | `env.startApp(spec)`           |
| Stop app        | `env.stopAppById(appId)`       |
| Restart app     | `app.restart()`                |
| Restart server  | `Server.restart()`             |
| App health      | `app.isHealthy()`              |
| Server info     | `Server.me()`                  |
| Node pools      | `app.nodePool('default')`      |
| Set config      | `MyConfig.setConfig(override)` |
| Get config      | `MyConfig.getConfig()`         |

## Cluster Hierarchy

```
Cluster (one per installation)
  ├─ Env "c3" (management, <cluster>-c3 env with <cluster>-c3-c3 app)
  │    └─ App "c3" (control plane for the cluster)
  ├─ Env "production"
  │    ├─ App "mainApp" (PROD mode)
  │    └─ App "analytics" (PROD mode)
  └─ Env "development"
       └─ App "devApp" (DEV mode)
```

## Cluster Operations

```javascript
var cluster = C3.cluster();

// List all environments
cluster.envs();

// List all apps across all envs
cluster.apps();

// Find specific env
cluster.env('production');

// Access the management env/app (<cluster>-c3 env and <cluster>-c3-c3 app)
cluster.c3Env();
cluster.c3App();

// Cluster summary (Very expensive, avoid unless necessary)
cluster.summary();

// Cloud provider info
cluster.cloudProvider;

// Check cluster type
cluster.isLocal();
```

### Start/Stop Environments

```javascript
// Start new environment (requires C3.ClusterAdmin)
// Single-node environment (singleNode: true)
C3.cluster().startEnv(
  Cluster.StartEnvSpec.make({
    name: 'staging',
    singleNode: true,
    defaultAppMode: 'PROD',
  })
);

// Multi-node environment (singleNode: false)
C3.cluster().startEnv(
  Cluster.StartEnvSpec.make({
    name: 'staging',
    singleNode: false,
    defaultAppMode: 'PROD',
  })
);

// Stop environment
C3.cluster().stopEnvById('cluster-staging');

// Resume environment
C3.cluster().resumeEnvById('cluster-staging');

// Terminate (permanent, requires confirm)
C3.cluster().terminateEnvById('cluster-staging', true);

// Restart all envs
C3.cluster().restartEnvs(true); // skipSelf=true
```

## Environment Operations

```javascript
var env = C3.cluster().env('production');

// List apps
env.apps();

// Find specific app
env.app('mainApp');

// Environment info
env.url;
env.serverVersion;
env.configuredServerVersion;

// Summary (expensive, avoid unless necessary)
env.summary();
```

### Start/Stop Apps

```javascript
// Start new app (requires C3.EnvAdmin)
env.startApp(
  Env.StartAppSpec.make({
    name: 'newApp',
    rootPkg: 'MyPackage',
    mode: 'DEV',
  })
);

// Stop app
env.stopAppById('cluster-env-app');

// Resume app
env.resumeAppById('cluster-env-app');

// Upgrade app
env.upgradeAppById('cluster-env-app', upgradeSpec);
```

## App Operations

```javascript
var app = C3.app(); // current app

// Health checks
app.isRegistered();
app.isHealthy();
app.isReady();

// Wait for ready
app.waitForReady(WaitSpec.make({ totalWaitTimeMin: 10 }));

// App info
app.mode; // PROD, DEV, TEST, TRIAL
app.serverVersion;
app.endpoint('/api');
app.url;

// Restart
app.restart(true); // skipSelf — CAUTION: confirm with user before restarting

// Set mode
app.setMode('DEV');

// Logging
app.setLogLevel('c3.platform', 'DEBUG', '30m');
app.listLoggers();

// Active actions (monitoring)
app.actions(ActionDumpSpec.make({}));

// Summary
app.summary();
```

### App Data Management

```javascript
// Remove all app data (dangerous!)
app.removeData(true);

// Schema status
app.schemaUpgradeStatus();
app.criticalSeedIssues();
```

### App-to-App Access

```javascript
// Allow another app to call this app
app.allowAccess('other-app-id', ['role-name'], false);

// Revoke access
app.revokeAccess('other-app-id');

// Add roles to app
app.addRoles('other-app-id', ['role1', 'role2']);
app.revokeRoles('other-app-id', ['role1']);
```

## Server (Node) Operations

```javascript
var server = Server.me();

// Server info
server.serverId;
server.state;
server.ipAddress;
server.pid;
server.startTime;
server.instanceType;

// Role checks
server.isLeader();
server.isTask();
server.isRunning();
server.isReady();
server.roles();

// Node management (uses safe default for graceful shutdown)
server.restart();

// Diagnostics
server.setLogLevel('c3.platform', 'DEBUG', Duration.minutes(15));
server.listLoggers();
server.actions(spec); // active actions on this node
```

## Node Pool Management

```javascript
var pool = app.nodePool('singlenode'); // For SNE
var pool = app.nodePool('leader'); // For MNE
var pool = app.nodePool('task'); // For MNE

// Scale
pool.setNodeCount(5, 2, 10).update(); // target, min, max

// Hardware
pool.setHardwareProfile(4, 16384, 0, null, null).update(); // cpu, memMb, gpu

// Autoscaling
pool.setAutoScaleSpec(true);

// JVM settings
pool.setJvmSpec(75, true).update(); // maxMemoryPct, heapDumpOnOOM

// Lifecycle
pool.start();
pool.stop();

// Status
pool.nodes();
pool.nodeStates();
pool.isReady();
```

## Application Probes

```javascript
// Configure readiness probe
App.Probe.configure(probeConfig, App.Probe.Spec.make({ probe: 'READINESS' }));

// Remove custom probe
App.Probe.remove(App.Probe.Spec.make({ probe: 'READINESS' }));

// Sync probes
App.Probe.syncAll();
```

**Recovery tip**: If a bad probe makes the app unreachable, use `doNotRemote=true` in the spec.

## JVM Diagnostics

```javascript
// Heap dump
app.dumpJvmHeap('nodes');

// Heap histogram
app.dumpJvmHeapHistogram('nodes');
```

## Post-Cluster-Install Checklist

- Run `ClusterSanityCheck.runAllTests()`

## Required Roles

| Role              | Operations                                   |
| ----------------- | -------------------------------------------- |
| `C3.ClusterAdmin` | startEnv, terminateEnv, cluster-level config |
| `C3.EnvAdmin`     | startApp, restartApps, env-level config      |
| `C3.AppAdmin`     | restart, setMode, probes, node pools         |
| `monitor`         | Read-only monitoring, actions, summary       |

## Best Practices

- **Always confirm with the user** before running destructive operations (`restart`, `stop`, `terminate`, `removeData`, `shutdown`) — the agent should never assume the system is broken and take unilateral action
- Always use `ConfigOverride.APP` for app specific settings, and higher override levels for environment-specific settings
- Use `waitForReady()` after starting apps, not `Thread.sleep()`
- Set `skipSelf: true` when restarting to avoid disconnecting your session
- Use `setLogLevel` with a timeout to auto-revert debug logging
- Run `ClusterSanityCheck.runAllTests()` after cluster upgrades
- Use node pools to isolate GPU, high-memory, or specialized workloads
