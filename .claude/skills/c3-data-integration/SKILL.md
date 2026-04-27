---
name: c3-data-integration
description: Troubleshoot and debug C3 Data Integration (DI) pipeline issues including SourceCollection errors, transform failures, persistence problems, credential issues, and performance issues. Also previews and inspects source data from SourceCollections. Use when the user mentions data integration, DI errors, data pipeline problems, SourceCollection, FileSourceCollection, SqlSourceCollection, CloudMessageSourceCollection, DataIntegStatus, SourceStatus, TransformStatus, TargetStatus, BatchQueue, SourceQueue, data ingestion, ETL, syncAll, processAll, files not loading, pipeline stuck, transform failing, chunking errors, preview data, view source data, inspect data, read source collection, subset of data, subset of files, set credentials, update credentials, credential errors, authentication errors, access denied, or permission denied.
metadata:
  group:
    - common
  dependencies:
    - c3-data-transform
---

# C3 Data Integration Troubleshooting

Systematic debugging guide for C3 Data Integration pipeline issues.

## Pipeline Overview

```
Raw File → SourceCollection → Source/Canonical Type → Transform → Target Entity
```

1. **SourceCollection** — groups data from a SourceSystem (files, SQL, cloud messages, APIs)
2. **Source type** — transient type mapping raw file columns to fields (`mixes Source`)
3. **Canonical type** — optional intermediate type for multi-step transforms (`mixes Canonical<T>`)
4. **Transform** — metadata mapping source fields to target entity fields (for authoring details, see the `c3-data-transform` skill)
5. **Target entity** — persistable entity type stored in the database

**Status Types:** SourceStatus → SourceChunkStatus → TransformStatus → TargetStatus

## Trigger Keywords

Activate this skill when user mentions: "data integration", "DI errors", "data pipeline", "data ingestion", "ETL", "SourceCollection", "FileSourceCollection", "SqlSourceCollection", "CloudMessageSourceCollection", "DataIntegStatus", "SourceStatus", "TransformStatus", "TargetStatus", "BatchQueue", "SourceQueue", "syncAll", "processAll", "files not loading", "pipeline stuck", "transform failing", "chunking errors", "CDC not working", "archiving issues", "preview data", "view source data", "inspect data", "read source collection", "show me the data", "look at the raw data", "subset of data", "subset of files".

## Quick Summary Command

If user asks for a **summary** (e.g., "summarize all errors", "show me all DI errors"):

1. Run the error detection and extraction from Steps 4-5 below
2. Present results as a table with columns: Source | Count | Error Message | Likely Cause | Status
3. Provide summary analysis: total counts, most critical issues, root cause, investigation order
4. Offer next steps: which error to investigate, suggest starting with BatchQueue if present

## Standard Investigation Workflow

### Step 1: Identify Problematic SourceCollections

If user hasn't specified a SourceCollection:

```javascript
// Get all failed DataIntegStatuses
failedStatuses = DataIntegStatus.fetch({ filter: "state == 'failed'" }).objs;

// If failures exist, extract SourceCollection names
statusIds = failedStatuses.mapToStr((s) => s.id);
sourceFiles = SourceFile.fetch({ filter: Filter.make().intersects('id', statusIds) }).objs;
sourceCollectionNames = sourceFiles.mapToStr((sf) => sf.sourceCollectionName).unique();
```

- Present list to user, ask which to investigate
- If no failures: ask user for specific collection or check all with `SourceCollection.fetch({limit: -1}).objs`

### Step 2: Ask Clarifying Questions

Once SourceCollection identified: when did issue start? What symptoms?

### Step 3: Infer SourceCollection Type

```javascript
SourceCollection.forName('COLLECTION_NAME').type().name();
// Result: FileSourceCollection, SqlSourceCollection, or CloudMessageSourceCollection
```

Route to type-specific diagnostics. Do NOT ask user for the type.

### Step 4: Detect Error Type (Always Run All Three)

```javascript
// Graceful errors
gracefulErrors = DataIntegStatus.fetch({ filter: "state == 'failed'" }).objs;
gracefulErrorCount = gracefulErrors.length;

// BatchQueue errors (syncing phase) - filter for FileSystemBatchJob
allBatchQueueErrors = BatchQueue.errors(null, null, 100);
batchQueueErrors = allBatchQueueErrors.filter((e) => e.detail.errorMsg.includes('FileSystemBatchJob'));
batchQueueErrorCount = batchQueueErrors.length;

// SourceQueue errors (processing phase)
sourceQueueErrors = SourceQueue.errors();
sourceQueueErrorCount = sourceQueueErrors.length;
```

**Interpretation:**

- `gracefulErrorCount > 0` → Investigate DataIntegStatus (Section 1.A in [investigation-details.md](investigation-details.md))
- `batchQueueErrorCount > 0` → Syncing phase errors; try `BatchQueue.recoverFailed()`
- `sourceQueueErrorCount > 0` → Processing phase errors; try `SourceQueue.recoverFailed()`
- **All zero** → Check for statuses stuck in 'initial' state or empty inbox
- **Multiple queues** → Investigate BatchQueue first (syncing must succeed before processing)

### Step 5: Extract Error Messages

```javascript
// From DataIntegStatus
dataIntegErrors = DataIntegStatus.fetch({ filter: 'firstError != null' }).objs.pluck('firstError').unique();

// From BatchQueue (FileSystemBatchJob only)
batchQueueErrors = BatchQueue.errors(null, null, 100)
  .filter((e) => e.detail.errorMsg.includes('FileSystemBatchJob'))
  .map((e) => e.detail.errorMsg)
  .unique();

// From SourceQueue
sourceQueueErrors = SourceQueue.errors()
  .map((e) => e.detail.errorMsg)
  .unique();
```

Cross-reference errors with [known-issues.md](known-issues.md) for matching patterns and workarounds.

### Step 6: Run Type-Specific Diagnostics

Based on SourceCollection type, run targeted diagnostics from [investigation-details.md](investigation-details.md).

## Common Issue Quick Reference

### Statuses Stuck in Initial State

**Root Cause:** Sync was triggered without processing.

**Quick Fix (process only stuck files):**

```javascript
initialStatuses = SourceStatus.fetch({ filter: "state == 'initial'" }).objs;
source_files = SourceFile.fetch({
  filter: Filter.make().intersects(
    'id',
    initialStatuses.mapToStr((s) => s.id)
  ),
}).objs;
source_files.each((sf) => sf.process());
```

**Prevention:** Use `SourceCollection.forName("COLLECTION_NAME").process(DataIntegSpec.make({process: true}))` to sync and process together. Spec is not needed in c3 server 8.9+.

### Files in Inbox but No SourceStatuses Created (Missing Source Type)

**⚠️ Check this FIRST before attempting any sync or process commands.**

When a `FileSourceCollection` has files in the inbox but zero `SourceStatus` records are created, the most common root cause is that **no source type has been linked** to the collection (`source` field is `null`). Calling `syncAll` or `SourceFile.processAll()` without a source type will fail with a null reference — do NOT call either until the source type is configured.

**Step 1 — Confirm source field is null:**

```javascript
fsc = FileSourceCollection.forName('COLLECTION_NAME');
fsc.source; // null means no source type linked — this is the root cause
```

**Step 2 — Ask the user for the source type name.**

Present this choice to the user:

> "Do you already have a source type defined for this collection (e.g. `SourceMyEntity`)? If so, please provide the type name and I'll link it right away. If you're not sure, I can infer the schema from the files already in the inbox."

- **If the user provides a type name** → skip to Step 4 and link it directly.
- **If the user doesn't know or doesn't have one** → proceed to Step 3 to infer.

**Step 3 — (Only if no type exists) Infer the schema from the uploaded files:**

```javascript
fsc = FileSourceCollection.fetch({
  filter: "name == 'COLLECTION_NAME'",
  include: 'this, sourceSystem',
  limit: 1,
}).objs[0];
fsc.inferSourceType(); // reads file headers and suggests field definitions
```

Then create the source type file at `src/source/SourceMyEntity.c3typ` based on the output:

```c3typ
type SourceMyEntity mixes Source {
  // fields from inferSourceType() output
}
```

Wait for the user to confirm the type is created and deployed before continuing.

**Step 4 — Link the source type to the collection:**

```javascript
FileSourceCollection.make({ name: 'COLLECTION_NAME', source: 'SourceMyEntity' }).upsert();
```

**Step 5 — Re-trigger sync and process together** (after the package deploys):

```javascript
SourceCollection.forName('COLLECTION_NAME').process(DataIntegSpec.make({ process: true }));
// On c3 server 8.9+ the spec argument is not needed.
```

> **Never use `SourceFile.processAll()` or `syncAll` here.** `SourceFile.processAll()` affects ALL collections system-wide. `syncAll` with a null source type causes a null reference error.

### No Errors But Nothing Processing

Check if inbox has files:

```javascript
fsc = FileSourceCollection.forName('COLLECTION_NAME');
inboxFiles = FileSystem.listFiles(fsc.inboxUrl()).files;
```

If empty: no files to process. If files exist but no statuses: first verify the `source` field is not null (see section above), then check whether sync has been triggered.

### Credential Issues

Test connectivity:

```javascript
result = SourceCollection.forName('COLLECTION_NAME').ping();
// Check result.reachable and result.errorMsg
```

If ping fails: update credentials (see [investigation-details.md](investigation-details.md) for provider-specific credential update patterns), then `BatchQueue.recoverFailed()`.

### Re-process Failed Files

```javascript
// Get all failed SourceStatuses (direct + downstream)
source_statuses = SourceStatus.fetch({ filter: "state == 'failed'" }).objs;
di_status_ids = DataIntegStatus.fetch({ filter: "state == 'failed' && rootSourceStatus.id != null" })
  .objs.mapToStr((s) => s.rootSourceStatus.id)
  .unique();
di_statuses = SourceStatus.fetch({ filter: Filter.make().intersects('id', di_status_ids) }).objs;
all_statuses = source_statuses.withAll(di_statuses).unique();

// Get and process SourceFiles
source_files = SourceFile.fetch({
  filter: Filter.make().intersects(
    'id',
    all_statuses.mapToStr((s) => s.id)
  ),
}).objs;
source_files.each((sf) => sf.process());
```

**Warning:** `SourceFile.processAll()` processes ALL files across ALL collections system-wide. Prefer `SourceCollection.forName("name").process()` for a specific collection, or the selective approach above.

### Extract Source File from Any Status

```javascript
statusId = 'YOUR_STATUS_ID'; // Any DataIntegStatus type
ss = SourceStatus.forId(DataIntegStatus.forId(statusId).rootSourceStatus.id);
fileName = ss.id.substring(ss.id.indexOf('_') + 1);
fscName = ss.id.substring(0, ss.id.indexOf('_'));
```

## Error Categories

| Category    | Location        | Description                                                          |
| ----------- | --------------- | -------------------------------------------------------------------- |
| Graceful    | DataIntegStatus | Application-level errors captured in status objects                  |
| Syncing     | BatchQueue      | Framework errors during file discovery/metadata (FileSystemBatchJob) |
| Processing  | SourceQueue     | Framework errors during chunking/transformation/persistence          |
| Performance | Infrastructure  | Slow processing, resource exhaustion, timeouts                       |

**Status Types:** SourceStatus → SourceChunkStatus → TransformStatus → TargetStatus

## Key Principles

1. **Always check all three error locations** (DataIntegStatus, BatchQueue, SourceQueue)
2. **BatchQueue errors block SourceQueue** - investigate syncing before processing
3. **Fix root cause before retrying** - re-processing will fail again if issue persists
4. **Check archiving config** before re-processing: `!fsc.config().doNotArchiveSources && !fsc.isExternal()`
5. **Many issues are fixed in c3 server 8.9+** - evaluate upgrade vs workaround

## Additional Resources

- For the complete platform type hierarchy (Transform, Source, Canonical, SourceCollection, DataIntegStatus, etc.), see [type-hierarchy.md](type-hierarchy.md)
- For detailed investigation steps and code snippets, see [investigation-details.md](investigation-details.md)
- For previewing and reading data from SourceCollections, see [data-preview.md](data-preview.md)
- For known issues and workarounds, see [known-issues.md](known-issues.md)
- For agent interaction examples, see [examples.md](examples.md)
- For authoring transforms (Source types, projections, transformer functions), see the `c3-data-transform` skill
