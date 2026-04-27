---
name: c3-cdc-configuration
description: 'Enable and configure Change Data Capture (CDC) for SqlSourceCollection
  in the C3 AI Platform. Use when user needs to: (1) Set up incremental data loading
  from SQL databases using CDC, (2) Configure cdcOrder tracking fields on a SqlSourceCollection,
  (3) Create staging infrastructure (FileSourceSystem + FileSourceCollection) for CDC,
  (4) Configure SourceCollection.Config for CDC staging, (5) Start or stop CDC scheduled
  processing with startOnScheduleMode/stopOnScheduleMode, (6) Get the associated CronJob
  or trigger it immediately, (7) Clean up CDC infrastructure, (8) Troubleshoot CDC
  checkpoint or staging issues. Triggers on prompts like "Configure CDC for X type on
  Y field every N mins/hours/days" or "trigger CDC now for X".'
metadata:
  group:
    - common
---

# CDC (Change Data Capture) for SqlSourceCollection

Configure incremental data loading from external SQL databases by tracking changes via checkpoint-based watermarks.

## CRITICAL: User Confirmation Required

**ALWAYS ask the user for explicit confirmation before executing any of these operations:**
- `startOnScheduleMode()` — starts a recurring CronJob that will repeatedly query the external DB
- `stopOnScheduleMode()` — stops the CronJob and halts CDC processing
- `triggerNow()` — immediately fires the CDC job
- Checkpoint removal (`.remove()`) — resets CDC state, causing a full reload on next run

Present a summary of what will happen and wait for the user to approve before running the command. Example:

> I've configured CDC for `OrdersExternal` on field `lastModified` with schedule every 5 minutes (`0 */5 * * * ?`). Ready to start the CDC CronJob now — this will begin polling the external DB on that schedule. Shall I proceed?

## Interpreting User Prompts

Users will typically say: **"Configure CDC for `<TypeName>` on `<fieldName>` every `<N>` `<mins|hours|days>`"**

Extract these values from the prompt:

| Prompt fragment | Maps to |
|----------------|---------|
| `<TypeName>` (e.g., `OrdersExternal`) | Source type name, also used as SqlSourceCollection name |
| `<fieldName>` (e.g., `lastModified`) | First field in `cdcOrder` (always append `, id` as tie-breaker) |
| `every N mins` | `processSchedule` cron: `0 */N * * * ?` |
| `every N hours` | `processSchedule` cron: `0 0 */N * * ?` |
| `every N days` | `processSchedule` cron: `0 0 0 */N * ?` |
| `every day at midnight` | `processSchedule` cron: `0 0 0 * * ?` |

**Cron format**: `seconds minutes hours dayOfMonth month dayOfWeek`

### Schedule Translation Quick Reference

| User says | Cron expression |
|-----------|----------------|
| every 5 mins | `0 */5 * * * ?` |
| every 15 mins | `0 */15 * * * ?` |
| every 30 mins | `0 */30 * * * ?` |
| every hour | `0 0 * * * ?` |
| every 2 hours | `0 0 */2 * * ?` |
| every 6 hours | `0 0 */6 * * ?` |
| every day / daily | `0 0 0 * * ?` |
| every 2 days | `0 0 0 */2 * ?` |
| twice daily (8am, 8pm) | `0 0 8,20 * * ?` |

### Example: "Configure CDC for OrdersExternal on lastModified every 5 mins"

This means:
- **Type**: `OrdersExternal`
- **cdcOrder**: `"lastModified, id"`
- **processSchedule**: `"0 */5 * * * ?"`
- **processMode**: `"ON_SCHEDULE"`

## How CDC Works

CDC uses a **checkpoint watermark pattern**:
1. `cdcOrder` field(s) on the source collection define which fields track changes
2. On each run, `cdcSources()` fetches rows where tracking fields are **greater than** the last checkpoint
3. New data is **staged** to intermediate files via a `FileSourceCollection`
4. Staged files are processed through the normal data integration pipeline
5. Checkpoint is updated with the max values from the new batch

There is no standalone `enableCdc` boolean. CDC is enabled by setting `cdcOrder` + `stage: true` in config.

## Quick Start: Programmatic Setup

### Step 1: Define External Source Type

The source type must include a timestamp or incrementing field for CDC tracking:

```c3typ
entity type MyExternalTable mixes External, NoSystemCols, Source schema name 'MY_TABLE' {
    id: ~                schema name 'ID'
    name_:       string   schema name 'NAME'
    lastUpdated: datetime no tz schema name 'LAST_UPDATED'
}
```

### Step 2: Create or Retrieve SqlSourceSystem and SqlSourceCollection

Always check if the source system and collection already exist before creating:

```javascript
var sss = SqlSourceSystem.forName("MySourceSystem");
if (!sss) {
    sss = SqlSourceSystem.make("MySourceSystem").upsert();
    sss.setCredentials(myJdbcCredentials);
}

var ssc = SqlSourceCollection.forName("MyExternalTable");
if (!ssc) {
    ssc = SqlSourceCollection.builder()
        .name("MyExternalTable")
        .sourceSystem(sss)
        .source(C3.type("MyExternalTable"))
        .cdcOrder("lastUpdated, id")
        .build().upsert();
} else if (!ssc.cdcOrder()) {
    ssc.withCdcOrder("lastUpdated, id").upsert(ssc);
}
```

**`cdcOrder`** is a `SortOrder`-serialized string using **C3 type field names** (e.g., `lastUpdated`), not SQL column names (e.g., `LAST_UPDATED`). The `schema name` annotation on the type definition handles the mapping. Always append `, id` as a tie-breaker after the user-specified tracking field.

### Step 3: Create Staging Infrastructure

CDC **requires** staging. Check for existing infrastructure before creating:

```javascript
var fssName = "MyExternalTable_CDC_FSS";
var fscName = "MyExternalTable_CDC_FSC";

var fss = FileSourceSystem.forName(fssName);
if (!fss) {
    fss = FileSourceSystem.make(fssName).upsert();
}

var fsc = FileSourceCollection.forName(fscName);
if (!fsc) {
    FileSourceCollection.builder()
        .name(fscName)
        .sourceSystem(fss)
        .source(C3.type("MyExternalTable"))
        .build().upsert();
}
```

### Step 4: Configure Staging and Schedule on SourceCollection.Config

```javascript
SourceCollection.Config.make({
    name: "MyExternalTable",
    stage: true,
    stagingMode: "FILE",
    stageFileSourceCollectionName: "MyExternalTable_CDC_FSC",
    processMode: "ON_SCHEDULE",
    processSchedule: "0 */5 * * * ?"
}).setConfig();
```

Or via seeded config in `config/SourceCollection.Config/MyExternalTable.json`:

```json
{
  "name": "MyExternalTable",
  "stage": true,
  "stagingMode": "FILE",
  "stageFileSourceCollectionName": "MyExternalTable_CDC_FSC",
  "processMode": "ON_SCHEDULE",
  "processSchedule": "0 */5 * * * ?"
}
```

### Step 5: Start CDC Processing

**Ask the user for confirmation before running this.** Summarize the collection name, cdcOrder, schedule, and staging config.

```javascript
SqlSourceCollection.forName("MyExternalTable").startOnScheduleMode();
```

This validates that `cdcOrder` is set, staging is configured, and creates a `CronJob`.

### Step 6: Stop CDC Processing

**Ask the user for confirmation before running this.** Mention that this will halt all scheduled CDC polling.

```javascript
SqlSourceCollection.forName("MyExternalTable").stopOnScheduleMode();
```

## Checkpoint: View Current CDC State

Get the current checkpoint to see the last watermark values captured by CDC:

```javascript
var coll = SqlSourceCollection.forName("MyExternalTable");
var ckpt = coll.cdcCheckpoint();

if (ckpt) {
    var values = ckpt.value();
    // e.g., {lastUpdated: "2025-06-09T00:14:22.833", id: "5"}
} else {
    // No checkpoint yet — next run will do a full initial load
}
```

To reset CDC and force a full reload on the next run (**ask user for confirmation first** — this discards checkpoint state):

```javascript
var ckpt = coll.cdcCheckpoint();
if (ckpt) ckpt.remove();
```

## CronJob: Retrieve, Inspect, and Trigger Now

### Get the Associated CronJob

Every CDC source collection with `ON_SCHEDULE` mode has an associated `CronJob`:

```javascript
var coll = SqlSourceCollection.forName("MyExternalTable");
var cronJob = coll.processCron();
```

### Inspect the CronJob

```javascript
if (cronJob) {
    var schedule = cronJob.scheduleDef();
    var nextRuns = cronJob.nextScheduledTimes(5);
    var isActive = cronJob.active();
}
```

`safeProcessSchedule()` returns the effective schedule (from the CronJob if it exists, otherwise from config):

```javascript
var effectiveSchedule = coll.safeProcessSchedule();
```

### Trigger CDC Immediately

**Ask the user for confirmation before running this.** Mention that it will immediately execute a CDC poll against the external DB.

To run CDC right now without waiting for the next scheduled time:

```javascript
var cronJob = SqlSourceCollection.forName("MyExternalTable").processCron();
cronJob.triggerNow();
```

**Note**: `triggerNow()` throws an error if the CronJob is not active. Ensure the job is active (started via `startOnScheduleMode()`) before calling.

### Full Trigger-Now Pattern with Safety Check

```javascript
var coll = SqlSourceCollection.forName("MyExternalTable");
var cronJob = coll.processCron();
if (!cronJob) {
    coll.startOnScheduleMode();
    cronJob = coll.processCron();
}
cronJob.triggerNow();
```

## Key Types Reference

| Type | Purpose |
|------|---------|
| `SourceCollection.Cdc` | Mixin adding `cdcOrder` field to all SourceCollections |
| `SourceCollection.Cdc.Checkpoint` | Private entity storing last watermark per collection |
| `SourceCollection.Config` | Config with `stage`, `stagingMode`, `stageFileSourceCollectionName` |
| `DataIntegFields` | Provides `processMode` (MANUAL/ON_SCHEDULE) and `processSchedule` |
| `CronJob` | Scheduled job entity with `triggerNow()`, `active()`, `scheduleDef()` |

## Key Methods on SourceCollection

| Method | Description |
|--------|-------------|
| `cdcSources(checkpoint)` | Returns stream of new records since checkpoint. Overridden by `SqlSourceCollection` |
| `cdcSourcesOverride` | Lambda field for custom CDC logic (used by `ApiSourceCollection`) |
| `cdcCheckpoint()` | Retrieves current checkpoint entity |
| `doStageCdc()` | Private: stages CDC data and updates checkpoint atomically |
| `startOnScheduleMode()` | Validates CDC config and creates CronJob |
| `stopOnScheduleMode()` | Stops CronJob |
| `processCron()` | Returns the associated `CronJob` for this collection |
| `safeProcessSchedule()` | Returns effective `CronSchedule` (from CronJob or config fallback) |

## Best Practices

- **Always confirm with the user** before calling `startOnScheduleMode()`, `stopOnScheduleMode()`, `triggerNow()`, or checkpoint removal
- **Always check if entities exist** before creating SqlSourceSystem, SqlSourceCollection, FileSourceSystem, FileSourceCollection
- **Always append `, id` to `cdcOrder`** as a tie-breaker after the user-specified tracking field
- **Use `datetime` fields** for tracking, not integer sequences (handles out-of-order inserts better)
- **Ascending order is default** and most common; use descending only for reverse-chronological sources
- **Staging is mandatory** for CDC. Don't set `cdcOrder` without configuring staging
- **Test with small data first**: verify checkpoint advances correctly before running on full tables
- **Process mode**: Use `ON_SCHEDULE` for automated CDC; `MANUAL` for testing/debugging
- **Use `triggerNow()`** only on active CronJobs; call `startOnScheduleMode()` first if needed

## Common Pitfalls

| Pitfall | Solution |
|---------|----------|
| `cdcOrder not set` error | Set `cdcOrder` on the `SqlSourceCollection`, not just in config |
| No data captured on 2nd run | Verify the tracking field actually changes on UPDATE in the source DB |
| `stageFileSourceCollection does not exist` | Create `FileSourceSystem` + `FileSourceCollection` and set `stageFileSourceCollectionName` in config |
| Checkpoint not advancing | Check that `cdcOrder` fields are in the fetched data and values are comparable |
| Duplicate data on restart | Normal on first run after cleanup; checkpoint resets to null, full load occurs |
| CronJob not triggering | Verify `processMode: ON_SCHEDULE` and `processSchedule` are set in config |
| `triggerNow()` throws error | CronJob must be active; call `startOnScheduleMode()` first |
| Duplicate entity on upsert | Always use `forName()` to check existence before calling `upsert()` |

## Detailed References

- **Advanced patterns and ApiSourceCollection CDC**: See [references/advanced-patterns.md](references/advanced-patterns.md)
- **Platform source files**: `SourceCollection.Cdc.c3typ`, `SourceCollection.Cdc.Checkpoint.c3typ`
