---
name: c3-topandas-migrate
description: |
  Convert C3 FetchResult to pandas DataFrames. Use when: (1) writing code that calls fetch().toData().to_pandas() or fetch().to_pandas(), (2) converting FetchResult passed as a parameter or variable with explicit type hint, (3) converting manually constructed FetchResult via c3.FetchResult.make()/build(), (4) migrating FetchResult code from version 8.9 to 8.10+, (5) troubleshooting "AttributeError" when accessing fields after to_pandas(). Key changes in 8.10: call to_pandas() directly on FetchResult (no toData() needed), and nested objects return Python dicts instead of C3 objects. IMPORTANT: Only migrate when you can DEFINITIVELY confirm the object is a FetchResult. If uncertain, do NOT migrate.
metadata:
  group:
    - common
---

# FetchResult to Pandas Conversion

Convert C3 `fetch()` results to pandas DataFrames.

## When This Skill Applies

This skill applies to `FetchResult` objects converted to pandas DataFrames. This includes:

1. **Direct `fetch()` calls** - the method must be exactly `fetch`, not `fetchCount`, `fetchObjStream`, or any other variant
2. **`FetchResult` passed as a parameter** - when a function receives a `FetchResult` from another function with explicit `c3.FetchResult` type hint
3. **Manually constructed `FetchResult`** - created via `c3.FetchResult.make()`, `c3.FetchResult.build()`, or similar

```python
# MIGRATE - Only when you can DEFINITIVELY confirm the object is a FetchResult:
c3.MyType.fetch(...).toData().to_pandas()  # 8.9 → remove toData()
c3.FetchResult.make(...).toData().to_pandas()  # 8.9 → remove toData()

# MIGRATE - Parameter/variable with explicit FetchResult type hint:
def process(fr: c3.FetchResult) -> pd.DataFrame:
    return fr.toData().to_pandas()  # 8.9 → remove toData()

# 8.10+ equivalents:
c3.MyType.fetch(...).to_pandas()
c3.FetchResult.make(...).to_pandas()

# DO NOT MIGRATE the toData() call for these APIs:
c3.MyType.evalMetrics(...).toData().to_pandas()
c3.MyType.evaluate(...).toData().to_pandas()
c3.MyType.tsEval(...).toData().to_pandas()
c3.MyType.evalFeatureSetBatch(...).toData().to_pandas()
c3.MyType.fetchObjStream(...).collect().toData().to_pandas()
c3.SomeUtils.fetchSomethingElse(...).toData().to_pandas()
someVariable.toData().to_pandas()  # Unknown type - DO NOT migrate

# For eval().to_pandas(), see eval-pandas-reference.md in this folder:
c3.MyType.eval(...).to_pandas()
```

For `eval().to_pandas()` usage, see [eval-pandas-reference.md](eval-pandas-reference.md) for migration guidance on dot notation → bracket notation changes.

## Migration Decision Rule

**Only migrate when you can DEFINITIVELY confirm the object is a `FetchResult`.** If uncertain, do NOT migrate.

### Definite FetchResult (MIGRATE)

- Direct call to `c3.SomeType.fetch(...)` - the method is exactly `fetch`
- Direct call to `c3.FetchResult.make(...)` or `c3.FetchResult.build(...)`
- Variable/parameter with explicit type hint `c3.FetchResult`

### NOT Definite FetchResult (DO NOT MIGRATE)

- Custom utility methods like `c3.SomeUtils.fetchSomething(...)` - cannot assume return type
- Methods containing "fetch" in the name but not exactly `fetch` (e.g., `fetchObjStream`, `fetchCount`, `fetchSomethingElse`)
- Variables without type hints where the source is unclear
- Results from `.collect()` on streams from custom methods
- Any case where you need to trace through multiple function calls to determine the type

This skill also does NOT apply to direct fetch result access (no pandas conversion) - these work the same in 8.9 and 8.10+:

```python
obj = c3.MyType.fetch(...).objs[0]
obj = c3.MyType.fetch(...).first()
for obj in c3.MyType.fetch(...).objs:
    print(obj.field)  # Dot notation still works here
```

## Version Compatibility

| Version | Method | Notes                                          |
|---------|--------|------------------------------------------------|
| 8.9 | `FetchResult.toData().to_pandas()` | Two-step conversion, returns C3 value types    |
| 8.10+ | `FetchResult.to_pandas()` | Direct conversion, returns native Python types |

## Basic Usage

```python
# 8.9
result = c3.MyType.fetch({'include': 'id, name, customer'})
df = result.toData().to_pandas()

# 8.10+
result = c3.MyType.fetch({'include': 'id, name, customer'})
df = result.to_pandas()
```

## Output Types by Version (in DataFrame cells)

| Field Type | 8.9 Output | 8.10+ Output |
|------------|------------|--------------|
| Obj        | `c3.Obj`   | `dict`       |
| Array      | `c3.Array` | `list`       |
| Map        | `c3.Map`   | `dict`       |
| Set        | `c3.Set`   | `set`        |

## Migration: 8.9 → 8.10

After upgrading your server from 8.9 to 8.10, update your code as follows.

### Finding Migration Candidates

Use this command to find all candidates (respects `.gitignore`, includes untracked files):

```bash
git ls-files --cached --others --exclude-standard '*.py' '*.ipynb' | xargs grep -l 'fetch.*toData.*to_pandas'
```

### 1. Remove toData() Call

#### Direct fetch() calls

```python
# Before (8.9)
df = c3.MyType.fetch({'include': 'id, name, customer, items'}).toData().to_pandas()

# After (8.10+)
df = c3.MyType.fetch({'include': 'id, name, customer, items'}).to_pandas()
```

#### FetchResult passed as parameter

When a `FetchResult` is returned from another function and passed as a parameter, migrate the `toData().to_pandas()` call:

```python
# Before (8.9)
@pytest.fixture(scope="session")
def fetch_result():
    return c3.MyType.fetch(include='id, name', limit=1000)

def test_conversion(fetch_result):
    df = fetch_result.toData().to_pandas()  # 8.9

# After (8.10+)
@pytest.fixture(scope="session")
def fetch_result():
    return c3.MyType.fetch(include='id, name', limit=1000)

def test_conversion(fetch_result):
    df = fetch_result.to_pandas()  # 8.10+
```

#### FetchResult as function parameter with type hint

```python
# Before (8.9)
def process_fetch_result(fr: c3.FetchResult) -> pd.DataFrame:
    return fr.toData().to_pandas()

# After (8.10+)
def process_fetch_result(fr: c3.FetchResult) -> pd.DataFrame:
    return fr.to_pandas()
```

#### Manually constructed FetchResult

```python
# Before (8.9)
result = c3.FetchResult.make(objs=[obj1, obj2])
df = result.toData().to_pandas()

# After (8.10+)
result = c3.FetchResult.make(objs=[obj1, obj2])
df = result.to_pandas()
```

### 2. Change Dot Notation to Brackets in DataFrame Cells

In 8.9, Obj fields returned C3 boxed objects that supported dot notation. In 8.10, they return Python dicts which require square bracket access:

```python
# 8.9: Dot notation on C3 Obj
customer = df['customer'].iloc[0]
name = customer.name

# 8.10+: Brackets on Python dict
customer = df['customer'].iloc[0]
name = customer['name']
```

### 3. Nested Objects in DataFrame Cells

```python
# 8.9: Chained dots
city = customer.billingAddress.city

# 8.10+: Chained brackets
city = customer['billingAddress']['city']
```
