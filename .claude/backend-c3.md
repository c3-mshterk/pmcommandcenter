# C3 AI Backend Advanced Patterns

These instructions guide advanced C3 AI backend development focusing on service layers, complex type patterns, and business logic. For basic CRUD operations, see @crud-c3.md.

## Language Selection Guidelines

**Choose the right implementation language:**

- **JavaScript (`.js`)**: Use for simple CRUD operations, data transformations, and general business logic
  - See `@javascript-c3.md` for detailed JS patterns
  - Faster for simple operations
  - Easier debugging and testing
- **Python (`.py`)**: Use for complex tasks, especially ML-related operations
  - See `@python-c3.md` for detailed Python patterns
  - Better for data science, ML models, and complex computations
  - Access to rich Python libraries (pandas, numpy, sklearn, etc.)

**Decision Rule**:

1. **If the user specifies a language preference (Python or JavaScript), use that**
2. **Otherwise, decide based on task complexity:**
   - Simple CRUD/data operations → JavaScript
   - Complex computations/ML/data science → Python

## 1. Advanced Type Definitions

### Relationships & References

```c3typ
entity type ChatQAPair {
  question: !ChatQuestion
  answer: ChatAnswer
  chat: !UserChat  // Parent reference
  feedback: [ChatExperimentFeedback](qaPair)  // Inverse relationship
  pipeline: ChatPipeline
}
```

### Mixins & Extensions

```c3typ
// Base mixin for auditable entities
type Auditable {
  auditLog: [AuditEntry](entity)
}

// Extend with mixins
entity type UserChat mixes Auditable {
  // chat-specific fields
}

// Type inheritance
entity type AdminUser extends User {
  permissions: [Permission]
  lastAdminAction: datetime
}
```

### Complex Field Types

```c3typ
entity type DataPipeline {
  config: json  // JSON configuration
  processors: map<string, ProcessorConfig>  // Key-value mapping
  inputSources: set<DataSource>  // Unique set of sources
  schedule: CronExpression  // Custom type

  // Computed properties
  isActive: function(): boolean py
  nextRunTime: function(): datetime py
}
```

### Stream Functions & Agents

```c3typ
entity type UserChat {
  // Streaming response for real-time chat
  askQuestion: function(chatId: string, question: string, context: ProjectState): stream<string> py-agents

  // Batch processing
  processMultipleChats: function(chatIds: [string]): [ChatResult] py

  // Native Python objects
  getAnalytics: function(): native py
}
```

## 2. Service Layer

### Type Definition with Methods

Methods can be implemented in either JavaScript or Python. Use `py` suffix to specify Python, or `js` for JavaScript (or omit for JavaScript default).

```c3typ
entity type WindTurbine {
  status: string enum('Operational','Maintenance','Offline')
  sensors: [Sensor](windTurbine)
  facility: Facility

  // JavaScript implementation (simple CRUD - preferred)
  getWindTurbine: function(turbineId: string): WindTurbine js
  getAllTurbines: function(): [WindTurbine] js

  // Python implementation (complex/ML tasks - preferred)
  predictMaintenanceNeeds: function(): native py
  analyzePerformancePatterns: function(dateRange: string): json py
}
```

### Field Types

- Primitive types: `int`, `double`, `string`, `boolean`, `datetime`, `binary`, `json`.
- Collections: arrays (`[Type]`), sets (`set<Type>`), maps (`map<Type1,Type2>`).
- Use `native` instead of specifying a type to return native Python/JavaScript objects
- Use `!` to mark required fields (e.g., `id: !string`).
- Note: `make` is a reserved keyword and CANNOT be a field/function name.
- All entity types have `id` as a field as default so you should NEVER add it to the `c3typ`.

## 3. Implementing Methods

Method implementations live alongside `.c3typ` files in `src/`. Choose JavaScript or Python based on the complexity of your logic.

### JavaScript Implementation (`.js` files)

**Preferred for**: Simple CRUD operations, data transformations, basic business logic

- Do **not** create classes; define top-level functions matching the c3 type signatures.
- Do **not** use `c3` prefix (unlike Python) - types are globally available.
- Example:

  ```javascript
  function getWindTurbine(turbineId) {
    return WindTurbine.forId(turbineId).get('this, sensors.this');
  }

  function getTurbinesInDateRange(start, end) {
    return WindTurbine.fetch({
      limit: -1,
      include: 'this, sensors.this',
      excludeMeta: true,
      filter: Filter.gt('meta.created', start).and(Filter.lt('meta.created', end)),
      order: 'descending(meta.created)',
    }).objs;
  }
  ```

### Python Implementation (`.py` files)

**Preferred for**: Complex tasks, ML operations, data science workflows, advanced computations

- Do **not** create classes; define top-level functions matching the c3 type signatures.
- Each method receives `cls` as the first parameter for static functions.
- Use `c3.<TypeName>` prefix to access types.
- Example:

  ```python
  def getWindTurbine(cls, turbineId):
      return c3.WindTurbine.forId(turbineId).get("this, sensors.this")

  def getTurbinesInDateRange(cls, start, end):
      return c3.WindTurbine.fetch({
          "limit": -1,
          "include": "this,sensors.this",
          "excludeMeta": "true",
          "filter": c3.Filter.gt("meta.created", start)
                      .and_(c3.Filter.lt("meta.created", end)),
          "order": "descending(meta.created)"
      }).objs
  ```

**Key Differences**:

- JavaScript: No `c3` prefix, no `cls` parameter, use `.and()` for filters
- Python: Requires `c3` prefix, `cls` parameter, use `.and_()` for filters

**Common to Both**:

- Use `<TypeName>.forId(...)`, `fetch()`, and filter utilities
- When using fetch, you MUST add `"include": "this, objectField1.this, objectField2.this"`. For fields that are other objects, you must add the fieldName.this to fetch the entire object instead of just the id.
- Ensure all implementations satisfy any provided Jasmine tests.

## 4. Seeding Data and Sample Data

**The choice between `seed/` and `data/` is based solely on whether the type mixes `SeedData` — not on data volume or any other factor.**

### `seed/` — Types That Mixin `SeedData` Only

For each type that mixes `SeedData`, place JSON (or CSV) under `seed/<TypeName>/<TypeName>.json`. Deployed automatically on app start or package upgrade, with user modification tracking and upgrade preservation via the `@seed` annotation.

- Each object must include `"id"` plus all `!`-required fields:

  ```json
  [{ "id": "seed_turbine_us_1", "identifier": "WT-US-001", "status": "Operational", "facility": "seed_facility_us" }]
  ```

### `data/` — Standard Persistable Entity Types (No `SeedData` Mixin)

For Persistable entity types that do **not** mixin `SeedData`, `Metadata`, or `Config`, place JSON or CSV files under `data/<TypeName>/`. Same path convention as `seed/`. Also collected by `Pkg.upsertAllSeed()` but uses standard persistence without user modification tracking or upgrade preservation.

## 5. Backend Type Examples

```c3typ
Canonical type files should be in the src directory
Example File Path: src/canonical/CanonicalType.c3typ

type OrderCanonical mixes Canonical<OrderCanonical> {{
  customerName: string
  productDescription: string
  orderQuantity: int
  unitPrice: double

  @ser(name="Order Date") // Example of serialization in canonical file
  orderDate: datetime
}}
```

## 6. Using MCP Tools

- Always use the provided MCP tools to create or edit type and implementation files.
- Use `generate_python_implementation` for Python (`.py`) implementations
- Use `generate_js_implementation` for JavaScript (`.js`) implementations
- Refer to @backend-c3.md for Python-specific patterns
- Refer to `javascript-c3.instructions.md` for JavaScript-specific patterns

## 7. Best Practices

- Maintain strict TypeScript typing in frontend API calls (`c3Action` usage is defined in frontend instructions).
- Keep the backend focused on business logic; do not include console logging.
- Review and lint all `.py` files for syntax and style consistency before committing.
- Never fill out 'meta' fields anywhere, they are automatically populated.
- Do not put an applyTo block anywhere

## 8. Things to Avoid

- **Do NOT create README.md files in C3 packages** - they are not part of the C3 package structure
- Do not use `console.log` or print statements for logging
- Do not manually populate `meta`, `id`, `type`, or `version` fields - these are auto-generated
- Do not use `make` or `type` as field names - these are reserved keywords
