# Eval Result to Pandas - Reference

Convert C3 eval() query results to pandas DataFrames. Use when: (1) writing code that calls eval().to_pandas(), (2) migrating eval() code from version 8.9 to 8.10+, (3) troubleshooting "AttributeError" when accessing fields after eval().to_pandas(). Key change in 8.10: nested objects return Python dicts instead of C3 objects, so field access changes from dot notation (obj.field) to brackets (obj['field']).

## Basic Usage

```python
result = c3.MyType.eval({
    'projection': 'id, name, metadata, config',
    'filter': "status == 'Active'"
})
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

The API call does not change. Only the nested object access changes from dot notation to brackets:

### Change Dot Notation to Brackets in DataFrame Cells

```python
# 8.9: Dot notation on C3 Obj in DataFrame cell
metadata = df['metadata'].iloc[0]
name = metadata.name

# 8.10+: Brackets on Python dict in DataFrame cell
metadata = df['metadata'].iloc[0]
name = metadata['name']
```

### Nested Objects in DataFrame Cells

```python
# 8.9: Chained dots
config = df['config'].iloc[0]
threshold = config.alertSettings.threshold

# 8.10+: Chained brackets
config = df['config'].iloc[0]
threshold = config['alertSettings']['threshold']
```
