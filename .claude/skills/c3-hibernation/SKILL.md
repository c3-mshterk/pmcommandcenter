---
name: c3-hibernation
description: |
  Manage C3 AI environment and app hibernation policies. Use when the agent needs to: (1) Configure inactivity-based hibernation for single-node environments, (2) Configure schedule-based hibernation for multi-node apps, (3) Manage hibernation exclusions, (4) View hibernation status and info, (5) Set default hibernation policies, (6) Understand hibernation policy resolution.
metadata:
  group:
    - custom
  tags:
    - studio
---

# C3 AI Hibernation

Hibernation automatically stops idle environments and apps to save resources. It operates at the **Studio** level via `StudioCluster.Hibernation` with two policy types:

- **Inactivity policies** — for single-node environments (SNEs): stop after a configurable period of inactivity (e.g., `"2h"`, `"30m"`)
- **Schedule policies** — for multi-node apps: stop on a daily schedule

> **Note:** The platform-level `Hibernation` type (on `Cluster`) is deprecated as of 8.5. Use `StudioCluster.Hibernation` instead.

## Quick Reference

| Operation                      | Code                                                           |
| ------------------------------ | -------------------------------------------------------------- |
| Exclude app from hibernation   | `StudioCluster.Hibernation.excludeApp(regex, start, end, tz)`  |
| Include app (remove exclusion) | `StudioCluster.Hibernation.includeApp(regex)`                  |
| Exclude env                    | `StudioCluster.Hibernation.excludeEnv(regex, start, end, tz)`  |
| Include env                    | `StudioCluster.Hibernation.includeEnv(regex)`                  |
| View exclusion list            | `StudioCluster.Hibernation.exclusionList()`                    |
| Set inactivity policy on SNE   | `StudioCluster.Hibernation.setPolicyForSenv(senvId, policyId)` |
| Set schedule policy on app     | `StudioCluster.Hibernation.setPolicyForSapp(sappId, policyId)` |
| Get resolved policy for app    | `StudioCluster.Hibernation.resolvedPolicyForSapp(sappId)`      |
| Env hibernation info           | `StudioCluster.Hibernation.fetchStudioEnvHibernationInfo()`    |
| App hibernation info           | `StudioCluster.Hibernation.fetchStudioAppHibernationInfo()`    |

## Policy Types

### Inactivity Policy (Single-Node Environments)

Stops an SNE after a configurable period of no user activity:

```javascript
// Create an inactivity policy
var policy = StudioCluster.Hibernation.Policy.Inactivity.createPolicy(
  '2h-inactivity', // name
  '2h' // inactivityPeriod (string serialized Period)
);

// Assign to a single-node env
StudioCluster.Hibernation.setPolicyForSenv(senvId, policy.id);

// Batch assign to multiple SNEs
StudioCluster.Hibernation.setPolicyForSenvs(senvIds, policy.id);

// Update existing policy
StudioCluster.Hibernation.Policy.Inactivity.updatePolicyById(policyId, null, '4h');

// Delete policy
StudioCluster.Hibernation.Policy.Inactivity.deletePolicyById(policyId);
```

**Default:** The `StudioClusterConfig.envInactivityPeriod` field defaults to `"4h"`.

### Schedule Policy (Multi-Node Apps)

Stops apps on a daily schedule:

```javascript
// Create a schedule policy
var policy = StudioCluster.Hibernation.Policy.Schedule.createPolicy(
  'business-hours', // name
  DateTime.parse('2024-01-01T18:00:00'), // hibernateTime
  'America/Los_Angeles' // displayedTimeZone (string serialized TimeZone)
);

// Assign to a multi-node app
StudioCluster.Hibernation.setPolicyForSapp(sappId, policy.id);

// Batch assign
StudioCluster.Hibernation.setPolicyForSapps(sappIds, policy.id);

// Update existing policy
StudioCluster.Hibernation.Policy.Schedule.updatePolicyById(
  policyId,
  null, // name (null = keep existing)
  DateTime.parse('2024-01-01T20:00:00'), // hibernateTime
  null // displayedTimeZone (null = keep existing)
);

// Delete policy
StudioCluster.Hibernation.Policy.Schedule.deletePolicyById(policyId);
```

**Constraints:**

- `hibernateTime` must be in **UTC format** (with timezone)
- `hibernateTime` must be in **30-minute intervals** (e.g., 18:00, 18:30, 19:00 - not 18:15)

**Note:** Policies set as defaults in `StudioCluster.Hibernation.Settings` cannot be deleted. The name "Studio Default" is reserved and cannot be used for custom policies.

### Policy Resolution

When no explicit policy is set, the system falls back to defaults:

```javascript
// Get resolved policy (explicit or default fallback)
var policy = StudioCluster.Hibernation.resolvedPolicyForSapp(sappId);
```

The `StudioCluster.Hibernation.Settings` entity (seeded) stores default policies.

**Note:** Policies set as defaults in `StudioCluster.Hibernation.Settings` cannot be deleted. The name "Studio Default" is reserved and cannot be used for custom policies.

## Exclusion Management

Exclusions prevent specific apps or envs from being hibernated, using regex-based matching:

### Exclude Apps

```javascript
// Exclude app permanently
StudioCluster.Hibernation.excludeApp('prod-app-.*');

// Exclude app for a time window
StudioCluster.Hibernation.excludeApp(
  'staging-.*',
  DateTime.now(), // start
  DateTime.now().plusDays(7), // end
  'America/Los_Angeles' // timeZone
);

// Remove exclusion
StudioCluster.Hibernation.includeApp('staging-.*');
```

**Note:** The `-c3` app cannot be excluded using `excludeApp`. To exclude the `-c3` app, use `excludeEnv` instead.

**Note:** If an exclusion already exists for the given regex pattern, calling `excludeApp` will update the existing exclusion rather than creating a new one.

### Exclude Environments

```javascript
// Exclude env permanently (exact name)
StudioCluster.Hibernation.excludeEnv('production');

// Exclude env by regex pattern
StudioCluster.Hibernation.excludeEnv('staging-.*');

// Exclude env for a time window
StudioCluster.Hibernation.excludeEnv('staging-.*', DateTime.now(), DateTime.now().plusDays(7), 'America/Los_Angeles');

// Remove exclusion
StudioCluster.Hibernation.includeEnv('staging');
```

**Note:** If an exclusion already exists for the given regex pattern, calling `excludeEnv` will update the existing exclusion rather than creating a new one.

### View Exclusions

```javascript
// Active exclusions (user-defined + auto-excluded)
var list = StudioCluster.Hibernation.exclusionList();

// Only auto-excluded targets (Jarvis executors, workers, Studio envs)
var autoExcluded = StudioCluster.Hibernation.autoExcludedList();
```

**Auto-excluded targets:** The following are automatically excluded from hibernation:

- Jarvis executor apps and their environments
- Worker node environments and all their apps
- Studio management environments (hosting 'studio' instance) and all their apps

These are included in both `exclusionList()` and `autoExcludedList()`. You should not manually exclude these targets as they are already protected.

## Hibernation Info

Aggregated status for monitoring and dashboards:

```javascript
// All env hibernation status
var envInfo = StudioCluster.Hibernation.fetchStudioEnvHibernationInfo();

// All app hibernation status
var appInfo = StudioCluster.Hibernation.fetchStudioAppHibernationInfo();
```

Returns `HibernationInfo` objects with policy, exclusion, and state information.

## Type Hierarchy

```
StudioCluster.Hibernation (main API, static methods)
├── Policy (abstract entity, mixes Identified, SeedData)
│   ├── Policy.Inactivity (for SNEs: inactivityPeriod)
│   └── Policy.Schedule (for MNE apps: hibernateTime, displayedTimeZone)
├── Settings (entity, SeedData — stores defaults)
├── ExclusionTarget (abstract entity)
│   └── ExclusionTarget.Regex (regex-based: envId, appId fields)
├── ExclusionTimePeriod (value: from, to, displayedTimeZone)
└── ExclusionMatchCriteria (enum: REGEX)
```

## Best Practices

- Use **inactivity policies** for developer SNEs — they auto-stop after idle periods
- Use **schedule policies** for shared MNE apps — stops on a predictable daily cadence
- Always set a **time zone** on exclusions and schedule policies for predictable behavior
- Use **regex exclusions** for temporary exemptions (e.g., during load tests)
- Monitor with `fetchStudioEnvHibernationInfo()` / `fetchStudioAppHibernationInfo()`
- The default inactivity period is `4h` (configurable via `StudioClusterConfig.envInactivityPeriod`)

## Common Anti-Patterns

1. **No inactivity policy on dev SNEs** — forgotten environments waste resources indefinitely
2. **Permanent exclusions instead of time-windowed** — use `start`/`end` parameters for temporary needs
3. **Hardcoding policy IDs** — query policies by name or use `resolvedPolicyForSapp` for fallback logic
4. **Ignoring auto-exclusions** — Jarvis executors and Studio envs are auto-excluded; don't manually exclude them
