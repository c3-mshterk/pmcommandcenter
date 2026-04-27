# Spark Data Processing — API Reference

## Session Type Comparison

|                   | C3 Data Spark                                                                 | Spark Connect                             |
| ----------------- | ----------------------------------------------------------------------------- | ----------------------------------------- |
| Entry point       | `cluster.dataSparkSession()`                                                  | `cluster.sparkConnectSession()`           |
| Returns           | `Data.SparkSession` (C3 type)                                                 | Native PySpark `SparkSession`             |
| DataFrame type    | `Data.Spark.DataFrame`                                                        | `pyspark.sql.connect.dataframe.DataFrame` |
| API style         | Pandas API on Spark 3.5.0                                                     | Standard PySpark DataFrame API            |
| Runtime required  | Any (works from JS console)                                                   | `py-spark_312` only (Python)              |
| C3 integration    | `fetch()`, `evaluate()`, `load_table()`, `upsert()`, `write_table()`, `sql()` | `C3TableProvider` format reader           |

## Data.SparkSession Method Reference

| Method                | Signature                                              | Returns                | Description                                                    |
| --------------------- | ------------------------------------------------------ | ---------------------- | -------------------------------------------------------------- |
| `read_files`          | `(path, format, schema, options)`                      | `Data.Spark.DataFrame` | Generic file reader (CSV, Parquet, JSON, AVRO, XML, ORC, TEXT) |
| `read_csv`            | `(filepath_or_buffer, spec)`                           | `Data.Spark.DataFrame` | Read CSV file(s)                                               |
| `read_parquet`        | `(path, columns, index_col, pandas_metadata, options)` | `Data.Spark.DataFrame` | Read Parquet file(s)                                           |
| `fetch`               | `(typeName, spec: Data.SparkFetchSpec)`                | `Data.Spark.DataFrame` | Fetch C3 entity data                                           |
| `evaluate`            | `(typeName, spec: Data.SparkEvaluateSpec)`             | `Data.Spark.DataFrame` | Evaluate projections                                           |
| `evalMetrics`         | `(typeName, spec, batchSize)`                          | `Data.Spark.DataFrame` | Evaluate metrics                                               |
| `readFeatureSet`      | `(id, batchSize, flatten)`                             | `Data.Spark.DataFrame` | Read ML feature set                                            |
| `load_table`          | `(table, snapshot)`                                    | `Data.Spark.DataFrame` | Load DataLake table                                            |
| `sql`                 | `(query, args, limit, enforceReadOnly)`                | `Data.Spark.DataFrame` | SQL on DataFrames/tables                                       |
| `read_source_files`   | `(sources: [SourceFile])`                              | `Data.Spark.DataFrame` | Read SourceFile objects                                        |
| `read_files_by_regex` | `(spec: Data.Spark.ReadFilesByRegexSpec)`              | `Data.Spark.DataFrame` | Parse files with regex                                         |
| `DataFrame`           | `(data, index, columns, dtype, copy)`                  | `Data.Spark.DataFrame` | Construct DataFrame manually                                   |
| `Series`              | `(data, index, dtype, name, copy, fastpath)`           | `Data.Spark.Series`    | Construct Series manually                                      |
| `Index`               | `(data, dtype, copy, name, tupleize_cols)`             | `Data.Spark.Index`     | Construct Index manually                                       |
| `from_spark`          | `(data)`                                               | `Data.Spark.DataFrame` | Convert native PySpark/pandas-on-Spark to C3 Data Spark        |

## Data.Spark.DataFrame — C3-Specific Methods

| Method              | Signature                                              | Returns                    | Description                                  |
| ------------------- | ------------------------------------------------------ | -------------------------- | -------------------------------------------- |
| `write_table`       | `(table, spec: DataLake.Table.WriteSpec)`              | `DataLake.Table.Snapshot`  | Write to DataLake table                      |
| `upsert`            | `(typeName, spec: Data.SparkUpsertSpec)`               | `int` (count)              | Upsert rows to C3 entity type                |
| `applyC3Transform`  | `(transform: Transform)`                               | `Data.Spark.DataFrame`     | Apply C3 Transform                           |
| `preview`           | `()`                                                   | `Data.Spark.Preview`       | Schema + row count + first 1000 rows         |
| `to_tuples`         | `()`                                                   | `[tuple]`                  | All rows as C3 tuples                        |
| `schema`            | `()`                                                   | `TupleType`                | Schema as TupleType                          |
| `profile`           | `(columns, metrics)`                                   | `[Data.ColumnMetricValue]` | Data quality profiling                       |
| `to_spark`          | `(index_col)`                                          | native PySpark DataFrame   | Convert to native PySpark (py-only)          |
| `to_pandas`         | `()`                                                   | native Pandas DataFrame    | Download to Pandas (py-only, memory warning) |
| `to_numpy`          | `()`                                                   | native NumPy array         | Download to NumPy (py-only)                  |
| `to_csv`            | `(path, sep, header, num_files, mode, partition_cols)` | `string`                   | Write CSV to file storage                    |
| `to_parquet`        | `(path, mode, partition_cols, compression)`            | —                          | Write Parquet to file storage                |
| `to_json`           | `(path, orient, lines, num_files, mode)`               | `string`                   | Write JSON to file storage                   |

## DataLake.Table.WriteSpec Reference

| Field  | Type                       | Default  | Description                                            |
| ------ | -------------------------- | -------- | ------------------------------------------------------ |
| `mode` | `DataLake.Table.ImportMode` | `APPEND` | Write mode: `APPEND`, `OVERWRITE`, `MERGE`             |
| `on`   | `[string]`                 | —        | Merge key columns (required for MERGE mode)            |
| `how`  | `MergeActions`             | —        | Custom merge actions (`whenMatched`, `whenNotMatched`) |

## SparkClusterSpec Field Reference

| Field                       | Type    | Default  | Description                                                                               |
| --------------------------- | ------- | -------- | ----------------------------------------------------------------------------------------- |
| `numExecutors`              | string  | `"1"`    | `spark.executor.instances`                                                                |
| `executorCores`             | string  | `"8"`    | `spark.executor.cores`                                                                    |
| `executorMemory`            | string  | `"32G"`  | `spark.executor.memory`                                                                   |
| `dynamicResourceAllocation` | boolean | `true`   | Enable dynamic executor scaling                                                           |
| `minExecutors`              | string  | `"0"`    | Min executors when dynamic allocation enabled                                             |
| `maxExecutors`              | string  | `"10"`   | Max executors when dynamic allocation enabled                                             |
| `executorTimeoutSeconds`    | string  | `"60"`   | Idle executor shutdown threshold                                                          |
| `executorAllocationRatio`   | string  | `"1"`    | Tasks per executor before scaling                                                         |
| `idleTimeoutMinutes`        | int     | `30`     | Cluster idle shutdown threshold                                                           |
| `requestTimeoutMinutes`     | int     | `30`     | HTTP request timeout                                                                      |
| `additionalConfig`          | map     | `null`   | `map<string, any>` of extra Spark properties, e.g. `{"spark.driver.maxResultSize": "2g"}` |

Note: `numExecutors`, `executorCores`, `executorMemory`, `minExecutors`, `maxExecutors`, `executorTimeoutSeconds`, `executorAllocationRatio` are **string** types (not int). Pass `"4"` not `4`.

**Deprecations:** `numOfExecutor` — deprecated, use `numExecutors`.

## Data.SparkFetchSpec Additional Fields

Extends `FetchSpec` with:

| Field           | Type    | Description               |
| --------------- | ------- | ------------------------- |
| `flatten`       | boolean | Flatten nested structures |
| `partitionSize` | int     | Rows per Spark partition  |
| `batchSize`     | int     | Rows per fetch batch      |

## Advanced Reading Patterns

**Read files by regex (log files):**

```python
spec = c3.Data.Spark.ReadFilesByRegexSpec(
    rootUrls=['gs://bucket/logs/'],
    regex=r'(\d{4}-\d{2}-\d{2})\s+(\w+)\s+(.*)',
    headers=['date', 'level', 'message'],
    includePath=True
)
df = ss.read_files_by_regex(spec)
```

**Read SourceFiles:**

```python
source_files = c3.SourceFile.fetch(filter="...", limit=-1).objs
df = ss.read_source_files(source_files)
```

**Read ML feature set:**

```python
df = ss.readFeatureSet(id="my-feature-set", batchSize=1000, flatten=True)
```

## Multi-Row JSON Schema Sampling

`schema_of_json` uses a single sample. If rows have varying JSON keys, sample multiple rows:

```python
import json as json_mod
non_null = df.dropna(subset=["tags"])
n = min(non_null.shape[0], 50)
sample_df = non_null.head(n)
all_keys = set()
for i in range(n):
    all_keys.update(json_mod.loads(str(sample_df.iloc[i]["tags"])).keys())
schema_str = "STRUCT<%s>" % ", ".join(["`%s` STRING" % k for k in sorted(all_keys)])
parsed = ss.sql("SELECT *, from_json(tags, '%s') as _p FROM src" % schema_str, {"src": df})
```

**Explicit column selection in multi-step SQL:** When adding intermediate columns (e.g., `_parsed`, `_tag_map`) via `ss.sql()`, use explicit column lists in the final SELECT to avoid leaking internal columns:

```python
orig_cols = ["`%s`" % c for c in df.columns]
tag_cols = ["parsed.`field1` as `tag_field1`", "parsed.`field2` as `tag_field2`"]
final = ss.sql("SELECT %s FROM t" % ", ".join(orig_cols + tag_cols), {"t": parsed})
```

## Converting Between APIs

No data transfer occurs for `to_spark()` / `from_spark()` — only execution plans are converted.

```python
# C3 Data Spark -> native PySpark (requires active Spark Connect session)
spark = cluster.sparkConnectSession()
ss = cluster.dataSparkSession()
c3_df = ss.read_csv('gs://bucket/data.csv')
pyspark_df = c3_df.to_spark()
pyspark_df = c3_df.to_spark(index_col="my_idx")  # preserve index as column

# Native PySpark -> C3 Data Spark
c3_df = ss.from_spark(pyspark_df)

# C3 Data Spark -> Pandas (downloads ALL data to client)
pandas_df = c3_df.to_pandas()  # WARNING: ensure data fits in client memory

# C3 Data Spark -> NumPy
numpy_arr = c3_df.to_numpy()
```

**When to convert:**
- **Try `ss.sql()` first** — most operations available through Spark SQL without runtime dependency
- Use `to_spark()` only for Python UDFs or PySpark-specific library APIs
- Use `from_spark()` to bring results back for `write_table()`, `upsert()`, etc.
- Use `to_pandas()` only for small results needed by pandas-specific libraries

## Processing Multiple Files

Spark natively handles multiple files — pass a list of paths or a directory to `read_files` / `read_csv` instead of processing files individually with AsyncAction:

```python
# PREFERRED: Let Spark read all files at once (parallel by default)
ss = c3.SparkCluster.inst().dataSparkSession()
df = ss.read_files('gcs://bucket/data/', format='csv',
                   options={"header": "true", "inferSchema": "true"})

# Or pass a list of specific file paths
df = ss.read_csv(['gcs://bucket/file1.csv', 'gcs://bucket/file2.csv', 'gcs://bucket/file3.csv'])
```

## Scheduling with CronJobs

Three-cron pattern for automated Spark pipelines:

```json
// Seed: CronJob/StartSparkCluster.json
{
    "id": "StartSparkCluster",
    "typeName": "SparkCluster",
    "actionName": "ensureService",
    "actionArgs": {"waitForReady": true},
    "scheduleDef": {"cronExpression": "0 45 5 * * ?"}
}
```

```json
// Seed: CronJob/RunSparkProcessing.json — 15 min after cluster start
{
    "id": "RunSparkProcessing",
    "typeName": "MyProcessor",
    "actionName": "processData",
    "actionArgs": {"inputPath": "gs://bucket/daily/", "outputTable": "daily_output"},
    "scheduleDef": {"cronExpression": "0 0 6 * * ?"}
}
```

```json
// Seed: CronJob/TerminateSparkCluster.json — after processing window
{
    "id": "TerminateSparkCluster",
    "typeName": "SparkCluster",
    "actionName": "terminate",
    "actionArgs": {"confirm": true},
    "scheduleDef": {"cronExpression": "0 0 8 * * ?"}
}
```

## Monitoring

**Cluster status:**

```python
cluster = c3.SparkCluster.inst()
print(cluster.status)            # CloudResourceState
print(cluster.isReady())         # boolean
print(cluster.idleTimeMillis())  # ms since last request

# dataSparkSession() auto-starts the cluster — no manual check needed
ss = cluster.dataSparkSession()
```

**AsyncAction monitoring:**

```python
action_ids = [a.id for a in actions]
results = c3.AsyncAction.fetch(filter=c3.Filter.intersects('id', action_ids))
for r in results.objs:
    print(f"{r.id}: {r.status}")
```

**DataFrame preview (debugging):**

```python
preview = df.preview()    # schema + row count + first 1000 rows as JSON
df.head(10)               # first 10 rows
df.describe()             # summary statistics
df.profile()              # data quality metrics on all columns
```

## Troubleshooting

| Error                                    | Cause                                            | Fix                                                                                  |
| ---------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `CloudResourceState != AVAILABLE`        | Cluster not started                              | Check `cluster.isReady()`, then call `cluster.ensureService(waitForReady=True)` if not ready |
| `No active Spark session found`          | Called `to_spark()` without Spark Connect session | Call `cluster.sparkConnectSession()` before `to_spark()`                             |
| `gcs://` path errors                     | Wrong URI scheme for Spark Connect               | C3 Data Spark accepts C3 URLs (`gcs://`, `s3://`, `azure://`). Spark Connect requires Hadoop schemes: `gs://` (GCS), `s3a://` (S3), `abfss://` (Azure) |
| OOM on `to_pandas()`                     | DataFrame too large for client memory            | Use `write_table()` or `to_csv()` instead; avoid `to_pandas()` for large data        |
| Schema mismatch on `upsert()`            | DataFrame columns don't match C3 type fields     | Rename columns to match entity type field names before upsert                        |
| `CachedRemoteRelation` error             | Stale session after cluster restart              | Get a fresh session: `ss = cluster.dataSparkSession()`                               |
| Merge mode without `on` parameter        | `write_table(table, mode="merge")` missing keys  | Add `on=["key_col1", "key_col2"]` parameter                                         |
| `pyspark` import fails                   | Wrong runtime                                    | Use `ss.sql()` for `from_json`, `explode`, window functions. If you truly need UDFs, switch to `py-spark_312` |
| `no len()` on SeriesImpl                 | Called `len()` on `df["col"].head(n)`            | Use `df.shape[0]` for count, `df.head(n)` on DataFrame, then `iloc[i]["col"]`        |
| `withColumn` not found on DataFrame      | Using PySpark API on `Data.Spark.DataFrame`      | Use Pandas syntax (`df["col"] = expr`) or convert with `to_spark()` first            |
| `write_table` not found on DataFrame     | Using C3 method on native PySpark DataFrame      | Convert with `ss.from_spark(sdf)` first, then call `write_table()`                   |
| Cluster stuck in `STARTING`              | Provisioning delay or resource limits            | Wait and poll `cluster.status`; check cloud resource quotas if persistent             |
| `spark.driver.maxResultSize` exceeded    | Collecting too much data to driver               | Set `additionalConfig: {"spark.driver.maxResultSize": "4g"}` or reduce result size   |
| Empty DataFrame from `read_csv`          | File path incorrect or file empty                | Verify path with `c3.File(url=path).exists()`; check `gs://` vs `gcs://` scheme      |
| `AnalysisException` on SQL               | Table/column name mismatch in SQL query          | Check DataFrame column names with `df.columns` before writing SQL                    |

## Runtime Hierarchy

```
py-data_312 (numpy, pandas, polars)
  └── py-spark_312 (adds pyspark==3.5.0, grpcio, googleapis-common-protos)
```

`py-data` / `py-spark` (Python 3.9 variants) are deprecated.

## Boundary — What Belongs in Other Skills

| Operation                                  | This skill | datafusion-c3.md | c3-data-integration |
| ------------------------------------------ | ---------- | ---------------- | ------------------- |
| `ss.load_table(table)`                     | Yes        | No               | No                  |
| `df.write_table(table, spec)`              | Yes        | No               | No                  |
| `ss.fetch(typeName, spec)`                 | Yes        | No               | No                  |
| `ss.read_source_files(sources)`            | Yes        | No               | No                  |
| `syncToDataLake`                           | No         | Yes              | No                  |
| `DataLake.Table.importCsv(...)` (no Spark) | No         | Yes              | No                  |
| `SqlSourceSystem` / `SqlSourceCollection`  | No         | Yes              | No                  |
| DI pipeline debugging / BatchQueue         | No         | No               | Yes                 |

Rule of thumb: if the operation goes through `Data.SparkSession` or `SparkSession` (Spark Connect), it belongs here. If it's DI-driven sync or non-Spark DataLake import, it belongs elsewhere.
