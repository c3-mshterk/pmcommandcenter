---
name: c3-spark-data-preparation
description: |
  Develop Spark-based data processing pipelines on the C3 AI Platform. Use when the agent needs to:
  (1) Manage Spark cluster lifecycle (start, configure, monitor, stop, terminate),
  (2) Use C3 Data Spark (Pandas-on-Spark API via Data.SparkSession) to read, transform, and write data,
  (3) Use Spark Connect (native PySpark API) for UDFs, native Spark functions, or C3TableProvider reads,
  (4) Read data from files, C3 entities, DataLake tables, or SourceFiles into Spark DataFrames,
  (5) Write Spark DataFrames to DataLake tables, C3 entity types, or file storage,
  (6) Convert between C3 Data Spark and native PySpark DataFrames (to_spark, from_spark, to_pandas),
  (7) Define C3 types with py-spark_312 runtime claims for Spark functions,
  or (8) Debug Spark cluster or DataFrame errors.
  Covers SparkCluster, SparkCluster.Config, SparkClusterSpec, Data.SparkSession (Pandas-on-Spark),
  SparkSession (Spark Connect), Data.Spark.DataFrame, DataLake.Table read/write, error handling, and monitoring.
metadata:
  group:
    - custom
  tags:
    - spark
    - data-preparation
    - data-processing
    - datalake
---

# C3 AI Spark Data Processing

Process data at scale using Spark on the C3 AI Platform. Two APIs are available: **C3 Data Spark** (Pandas-on-Spark, works in any runtime) and **Spark Connect** (native PySpark, requires `py-spark_312`). Always start with Data Spark.

## Quick Reference

| Operation | C3 Data Spark (default) | Spark Connect (when needed) |
|-----------|------------------------|----------------------------|
| Get session | `ss = cluster.dataSparkSession()` | `spark = cluster.sparkConnectSession()` |
| Read CSV | `ss.read_csv(path)` | `spark.read.csv(path, header=True)` |
| Read Parquet | `ss.read_parquet(path)` | `spark.read.parquet(path)` |
| Read C3 entity | `ss.fetch(typeName="T", include="f")` | `spark.read.format("c3...C3TableProvider")` |
| Read DataLake | `ss.load_table(table)` | n/a |
| SQL | `ss.sql("SELECT ...", {"t": df})` | `spark.sql("SELECT ...")` |
| Write DataLake | `df.write_table(table, mode="overwrite")` | n/a |
| Upsert entity | `df.upsert("Type", {"batchSize": 1000})` | n/a |
| Convert | `df.to_spark()` / `ss.from_spark(sdf)` | — |
| Runtime required | Any (`py`, `py-data_312`, JS) | `py-spark_312` only |

## Important Constraints

**Never process large data interactively.** Interactive code execution has a request timeout. Create a C3 service type (`.c3typ`) with a Python implementation (`.py`) that runs the Spark processing on the server.

**Always default to Data Spark.** Only escalate to Spark Connect if you hit a genuine limitation (Python UDFs, PySpark-only libraries). Data Spark works in any runtime. Spark Connect requires `py-spark_312` and will fail with `ModuleNotFoundError: No module named 'pyspark'` in any other runtime.

**`ss.sql()` is the escape hatch.** Functions like `from_json`, `schema_of_json`, `explode`, `filter` (higher-order), and window functions are all available through `ss.sql()` without any PySpark imports.

```python
# CORRECT: Use ss.sql() for advanced Spark SQL functions — works in any runtime
ss = cluster.dataSparkSession()
df = ss.read_files(input_path, format='csv', options={"header": "true", "inferSchema": "true", "escape": '"'})
result = ss.sql("SELECT *, from_json(tags, schema_of_json('{...}')) as parsed FROM src", {"src": df})

# WRONG: Don't reach for Spark Connect just because you need from_json
# spark = cluster.sparkConnectSession()  # fails outside py-spark_312
```

## Core Concept — Two Distinct APIs

**C3 Data Spark** (`cluster.dataSparkSession()` -> `Data.SparkSession`) — **USE THIS BY DEFAULT**:
- Returns `Data.Spark.DataFrame` — a **Pandas-like API** (Pandas API on Spark 3.5.0)
- Works in **any runtime** including JavaScript console
- Has built-in C3 integration: `fetch()`, `evaluate()`, `load_table()`, `upsert()`, `write_table()`, `sql()`
- `ss.sql()` gives access to ALL Spark SQL functions without needing PySpark imports

**Spark Connect** (`cluster.sparkConnectSession()` -> native PySpark `SparkSession`) — **ONLY when strictly needed**:
- Requires **`py-spark_312` runtime**; standard PySpark DataFrame API
- Best for: **only** when you need Python UDFs or PySpark-specific libraries

**Conversion:** `data_spark_df.to_spark()` -> native PySpark; `ss.from_spark(pyspark_df)` -> Data.Spark.DataFrame; `data_spark_df.to_pandas()` -> Pandas (memory warning).

## Spark Cluster Lifecycle

```python
# Get default cluster — dataSparkSession() auto-starts the cluster if needed
cluster = c3.SparkCluster.inst()
ss = cluster.dataSparkSession()

# Create cluster with custom spec
spec = c3.SparkClusterSpec(
    numExecutors="4", executorCores="8", executorMemory="32G",
    dynamicResourceAllocation=True, maxExecutors="10"
)
cluster = c3.SparkCluster.create(spec)

# Status
cluster.status            # CloudResourceState: AVAILABLE, STARTING, etc.
cluster.isReady()         # True if Spark pods can take requests
cluster.idleTimeMillis()  # ms since last request
c3.SparkCluster.listForApp()  # all clusters for this app

# Stop / terminate
cluster.stop()       # stop (can restart)
cluster.terminate(True)  # terminate permanently (requires confirm=True)
```

**IMPORTANT:** `dataSparkSession()` handles cluster startup automatically — no need to manually check `isReady()` or call `ensureService()` before getting a session. See [api-reference.md](references/api-reference.md) for full `SparkClusterSpec` field reference.

## C3 Data Spark — Reading Data

Entry point: `ss = cluster.dataSparkSession()`. All read methods return `Data.Spark.DataFrame`.

```python
# Flat files (C3 Data Spark accepts C3 URLs: gcs://, s3://, azure://)
df = ss.read_csv('gcs://bucket/data.csv')
df = ss.read_parquet('gcs://bucket/data.parquet')
df = ss.read_files('gcs://bucket/data.json', format='json')

# C3 entity data
df = ss.fetch(typeName="WindTurbine", include="location,power,manufacturer.name", limit=100)
df = ss.evaluate(typeName="WindTurbine", projection="location,power,manufacturer.name", limit=100)

# DataLake tables
table = c3.DataLake.Catalog.inst().table("my_table")
df = ss.load_table(table)

# SQL on DataFrames
result = ss.sql("SELECT a.id, b.score FROM a JOIN b ON a.id = b.id", {"a": df_a, "b": df_b})
```

**IMPORTANT — CSV with JSON or embedded quotes:** `read_csv` uses `\` as default escape, which silently truncates fields using `""` escaping. **Always use `read_files` with explicit escape for such CSVs:**

```python
df = ss.read_files('gcs://bucket/data.csv', format='csv',
                   options={"header": "true", "inferSchema": "true", "escape": '"'})
```

**Path rule:** C3 Data Spark APIs accept **C3 URLs** (`gcs://`, `s3://`, `azure://`) — the platform handles conversion to Hadoop schemes internally. Spark Connect (native PySpark) requires **Hadoop-native schemes** (`gs://`, `s3a://`, `abfss://`). When using `dataSparkSession()`, prefer C3 URL schemes.

## C3 Data Spark — Writing Data

```python
# DataLake table
snapshot = df.write_table(table, mode="overwrite")
snapshot = df.write_table(table, mode="merge", on=["id", "timestamp"])

# Upsert to C3 entity type (columns must match field names)
count = df.upsert("WindTurbine", {"batchSize": 1000})

# File storage
df.to_csv('gcs://bucket/output.csv', header=True)
df.to_parquet('gcs://bucket/output.parquet', mode="overwrite", compression="snappy")
df.to_json('gcs://bucket/output.json', orient="records", lines=True)

# Write to FileSourceCollection inbox (for DI processing)
inbox_url = c3.FileSourceCollection.forName("MyFSC").inboxUrl()
df.to_csv(inbox_url + "/" + str(c3.Uuid.create()) + ".csv", header=True)
```

**Files written by Spark are available immediately** — no polling or sleep needed.

**Avoid `num_files=1`** — it forces single-node execution which is slow and under-utilizes the cluster. Let Spark write multiple files (the default) and process the output directory instead of a single file.

## C3 Data Spark — Transforming Data

`Data.Spark.DataFrame` uses a **Pandas-like API**. Do NOT use PySpark methods (`withColumn`, `select`, `where`).

```python
# Column operations
df["new_col"] = df["price"] * df["quantity"]
df = df.rename(columns={"old_name": "new_name"})
df = df.drop(columns=["unwanted_col"])
df = df.astype({"price": "float", "quantity": "int"})

# Filtering — prefer dropna and query over boolean indexing
df = df.dropna(subset=["required_field"])
df = df.query("price > 100 and quantity < 50")

# Deduplication
df = df.sort_values("timestamp", ascending=False).drop_duplicates(subset=["id"])

# Aggregation, joins, reshape
grouped = df.groupby("category").agg({"price": ["mean", "max"], "quantity": "sum"})
result = df_a.merge(df_b, on="id", how="left")
pivoted = df.pivot_table(values="amount", index=["date"], columns="category", aggfunc="sum")

# Fill and string/datetime methods
df = df.fillna({"price": 0.0, "name": "unknown"})
df["upper"] = df["name"].str.upper()
df["day"] = df["timestamp"].dt.day_name()
```

**IMPORTANT — Iterating over DataFrame values:** `df["col"].head(n)` returns a `Data.Spark.SeriesImpl` which does NOT support `len()` or iteration. Always use:

```python
n = min(df.shape[0], 50)
sample_df = df.head(n)
for i in range(n):
    val = str(sample_df.iloc[i]["col_name"])
```

**Spark SQL via `ss.sql()` — for `from_json`, `explode`, window functions:**

```python
# Parse JSON column
sample_json = df.dropna(subset=["tags"])["tags"].head(1).iloc[0]
sql = "SELECT *, from_json(tags, schema_of_json('%s')) as parsed FROM src" % sample_json.replace("'", "\\'")
parsed = ss.sql(sql, {"src": df})

# Explode arrays
exploded = ss.sql("SELECT *, explode(items) as item FROM t", {"t": df})

# Window functions
ranked = ss.sql(
    "SELECT *, row_number() OVER (PARTITION BY group_id ORDER BY ts DESC) as rn FROM t", {"t": df})
```

**IMPORTANT — `schema_of_json` uses a single sample.** If rows have varying keys, sample multiple rows and build an explicit schema. See [api-reference.md](references/api-reference.md) for the full pattern.

## Spark Connect — Native PySpark

Use **only** when you need Python UDFs, PySpark-specific libraries, or `C3TableProvider`. Requires `py-spark_312`.

```python
spark = cluster.sparkConnectSession()

# Read C3 data via C3TableProvider
spec = c3.Data.SparkFetchSpec.builder().include("location,power").build()
sdf = spark.read.format("c3.spark.c3source.C3TableProvider") \
    .option("typeName", "WindTurbine").option("spec", spec.toJsString()) \
    .option("action", "fetch").load()

# Standard PySpark
from pyspark.sql import functions as F
sdf = spark.read.csv('gs://bucket/data.csv', header=True, inferSchema=True)
sdf = sdf.withColumn("upper_name", F.upper(F.col("name")))
sdf = sdf.filter(F.col("value") > 100)

# Convert back to C3 Data Spark for write operations
c3_df = ss.from_spark(sdf)
c3_df.upsert("MyType", {"batchSize": 1000})
```

## C3 Type Definition Pattern

```
// Data Spark only — any Python runtime works
type MyProcessor {
    processData: function(inputPath: !string, outputTable: !string): int py
}

// Spark Connect needed — requires py-spark_312
type MyAdvancedProcessor {
    processWithUDFs: function(inputPath: !string): int py-spark_312
}
```

Use `py` runtime when your code only uses `dataSparkSession()` / `ss.sql()`. Use `py-spark_312` only when you `import pyspark`.

```python
def processData(cls, inputPath, outputTable):
    ss = c3.SparkCluster.inst().dataSparkSession()
    df = ss.read_csv(inputPath)
    df = df.drop_duplicates(subset=['id'])
    table = c3.DataLake.Catalog.inst().table(outputTable)
    df.write_table(table, mode="overwrite")
    return df.shape[0]
```

## Error Handling

```python
import time
log = c3.Logger.for_(name="spark-processing")
try:
    t0 = time.time()
    ss = c3.SparkCluster.inst().dataSparkSession()
    df = ss.read_csv(input_path)
    log.info("Read %d rows" % df.shape[0])
    df.write_table(table, mode="overwrite")
    log.info("Done in %.1fs" % (time.time() - t0))
except Exception as e:
    log.error("Failed: %s" % str(e))
    raise
```

See [api-reference.md](references/api-reference.md) for the full error/troubleshooting table.

## Development Checklist

- [ ] **Data Spark first:** Start with `dataSparkSession()` + `ss.sql()` — only use Spark Connect if you truly need Python UDFs
- [ ] **CSV escape:** If CSV has JSON/quoted fields, use `read_files` with `"escape": '"'`
- [ ] **Filtering:** Use `dropna()` and `query()` — avoid complex boolean indexing
- [ ] **Iterating values:** Use `df.shape[0]` + `df.head(n)` + `iloc` — never `len()` on a Series
- [ ] Runtime set: `py` for Data Spark; `py-spark_312` for Spark Connect
- [ ] Paths use C3 URL schemes for Data Spark (`gcs://`, `s3://`, `azure://`); Hadoop schemes for Spark Connect (`gs://`, `s3a://`, `abfss://`)
- [ ] DataLake merge mode includes `on` keys
- [ ] Error handling: try/except with logging around all Spark operations

## Additional Resources

- For full API method reference, session comparison, and troubleshooting, see [api-reference.md](references/api-reference.md)
- For file path operations (`gs://` URLs, mounts, listing files), see the `c3-filesystem` skill
- For writing to FileSourceCollection inboxes and DI pipeline integration, see the `c3-data-integration` skill
- For creating `.c3typ` type definitions, see the `c3-type-documentation` skill
