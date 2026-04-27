# Advanced CDC Patterns

## ApiSourceCollection CDC

`ApiSourceCollection` uses `cdcSourcesOverride` Lambda instead of the built-in `cdcSources` method:

```c3typ
type MyApiSource mixes External, Source {
    id: string
    lastModified: datetime
}
```

```javascript
var apiColl = ApiSourceCollection.forName("MyApiSource");

apiColl.withCdcSourcesOverride(Lambda.fromJsSrc(`
    (checkpoint) => {
        var lastModified = null;
        if (checkpoint != null && checkpoint.value != null)
            lastModified = checkpoint.value['lastModified'];
        var filter = lastModified ? "lastModified > '" + lastModified + "'" : "";
        return MyApiSource.fetchObjStream({ filter: filter, order: "lastModified" });
    }
`)).upsert();
```

The Lambda receives the `SourceCollection.Cdc.Checkpoint` and must return a `stream<Source>`.

## Checkpoint Internals

Checkpoint ID is an MD5 hash of `"Cdc###<sourceSystemName>###<sourceCollectionName>"`.

Access the checkpoint:

```javascript
var log = Logger.for('CdcCheckpoint');
var coll = SqlSourceCollection.forName("MyExternalTable");
var ckpt = coll.cdcCheckpoint();

if (ckpt) {
    var values = ckpt.value();
    // values is a map of cdcOrder fields to their max values
    // e.g., {lastUpdated: "2025-06-09T00:14:22.833", id: "5"}
    log.info("Last checkpoint: " + JSON.stringify(values));
}
```

To reset CDC (trigger full reload):

```javascript
var ckpt = coll.cdcCheckpoint();
if (ckpt) ckpt.remove();
```

## How SqlSourceCollection.cdcSources() Builds the Filter

Given `cdcOrder: "lastUpdated, id"` and checkpoint `{lastUpdated: "2025-06-09", id: "5"}`:

```
Filter: (lastUpdated > "2025-06-09") OR (id > "5")
Order:  lastUpdated ASC, id ASC
```

For descending fields (e.g., `cdcOrder: "lastUpdated desc"`):

```
Filter: (lastUpdated < "2025-06-09")
Order:  lastUpdated DESC
```

The filter uses `gt` for ascending and `lt` for descending order fields.

## Existence-Check Utility Pattern

When setting up CDC programmatically, always wrap creation in existence checks:

```javascript
function ensureSqlSourceSystem(name, credentials) {
    var existing = SqlSourceSystem.forName(name);
    if (existing) return existing;
    var sss = SqlSourceSystem.make(name).upsert();
    if (credentials) sss.setCredentials(credentials);
    return sss;
}

function ensureSqlSourceCollection(name, sourceSystem, sourceType, cdcOrder) {
    var existing = SqlSourceCollection.forName(name);
    if (existing) {
        if (cdcOrder && existing.cdcOrder() != cdcOrder) {
            existing.withCdcOrder(cdcOrder).upsert(existing);
        }
        return SqlSourceCollection.forName(name);
    }
    return SqlSourceCollection.builder()
        .name(name)
        .sourceSystem(sourceSystem)
        .source(C3.type(sourceType))
        .cdcOrder(cdcOrder)
        .build().upsert();
}

function ensureFileSourceSystem(name) {
    var existing = FileSourceSystem.forName(name);
    if (existing) return existing;
    return FileSourceSystem.make(name).upsert();
}

function ensureFileSourceCollection(name, fileSourceSystem, sourceType) {
    var existing = FileSourceCollection.forName(name);
    if (existing) return existing;
    return FileSourceCollection.builder()
        .name(name)
        .sourceSystem(fileSourceSystem)
        .source(C3.type(sourceType))
        .build().upsert();
}
```

Usage:

```javascript
var sss = ensureSqlSourceSystem("MySourceSystem", myJdbcCredentials);
var ssc = ensureSqlSourceCollection("MyExternalTable", sss, "MyExternalTable", "lastUpdated, id");
var fss = ensureFileSourceSystem("MyExternalTable_CDC_FSS");
var fsc = ensureFileSourceCollection("MyExternalTable_CDC_FSC", fss, "MyExternalTable");

SourceCollection.Config.make({
    name: "MyExternalTable",
    stage: true,
    stagingMode: "FILE",
    stageFileSourceCollectionName: "MyExternalTable_CDC_FSC"
}).setConfig();

ssc.startOnScheduleMode();
```

## Seed Data Configuration Pattern

### metadata/SqlSourceSystem/MySourceSystem.json

```json
{
  "name": "MySourceSystem"
}
```

### metadata/SqlSourceCollection/MyExternalTable.json

```json
{
  "name": "MyExternalTable",
  "sourceSystem": "MySourceSystem",
  "source": "MyExternalTable",
  "cdcOrder": "lastUpdated, id"
}
```

### metadata/FileSourceSystem/MyExternalTable_CDC_FSS.json

```json
{
  "name": "MyExternalTable_CDC_FSS"
}
```

### metadata/FileSourceCollection/MyExternalTable_CDC_FSC.json

```json
{
  "name": "MyExternalTable_CDC_FSC",
  "sourceSystem": "MyExternalTable_CDC_FSS",
  "source": "MyExternalTable"
}
```

### config/SourceCollection.Config/MyExternalTable.json

```json
{
  "name": "MyExternalTable",
  "stage": true,
  "stagingMode": "FILE",
  "stageFileSourceCollectionName": "MyExternalTable_CDC_FSC",
  "processMode": "ON_SCHEDULE",
  "processSchedule": "0 0 * * * ?",
  "doNotArchiveSources": true
}
```

## Process Flow Diagram

```
External SQL DB
    │
    ▼ (cdcSources: filter by checkpoint)
SqlSourceCollection
    │
    ▼ (doStageCdc: write parquet + update checkpoint)
FileSourceCollection (staging)
    │
    ▼ (process: normal data integration)
Transforms → Target Types (C3 entities)
```

## SourceCollection.Config Key Fields for CDC

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `stage` | boolean | false | Must be `true` for CDC |
| `stagingMode` | enum | FILE | Staging storage type |
| `stageFileSourceCollectionName` | string | null | Name of FileSourceCollection for staging |
| `processMode` | enum | MANUAL | Set to `ON_SCHEDULE` for automated CDC |
| `processSchedule` | CronSchedule | `0 0 0 * * ?` | Cron expression (default: midnight daily) |
| `doNotArchiveSources` | boolean | false | Set `true` to skip archiving staged files |

## Cron Schedule Examples

| Expression | Frequency |
|-----------|-----------|
| `0 0 * * * ?` | Every hour |
| `0 0 0 * * ?` | Daily at midnight |
| `0 */15 * * * ?` | Every 15 minutes |
| `0 0 */6 * * ?` | Every 6 hours |
| `0 0 8,20 * * ?` | Twice daily at 8am and 8pm |

## Platform Source File Locations

| File | Path |
|------|------|
| CDC mixin | `platform/platform/src/main/c3/platform/src/db/SourceCollection.Cdc.c3typ` |
| Checkpoint entity | `platform/platform/src/main/c3/platform/src/db/SourceCollection.Cdc.Checkpoint.c3typ` |
| SqlSourceCollection type | `platform/platform/src/main/c3/platform/src/db/SqlSourceCollection.c3typ` |
| SqlSourceCollection Java | `platform/platform/src/main/java/c3/platform/db/SqlSourceCollection_Methods.java` |
| SourceCollection type | `platform/platform/src/main/c3/platform/src/data/integ/SourceCollection.c3typ` |
| SourceCollection Java | `platform/platform/src/main/java/c3/platform/data/integ/SourceCollection_Methods.java` |
| SourceCollection.Config | `platform/platform/src/main/c3/platform/src/data/integ/SourceCollection.Config.c3typ` |
| DataIntegFields | `platform/platform/src/main/c3/platform/src/data/integ/DataIntegFields.c3typ` |
| CDC test | `platform/zoo/src/test/java/c3/platform/data/integ/SqlSourceCollection_Test.java` |
