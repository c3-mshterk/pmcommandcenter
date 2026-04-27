---
name: c3-testing
description: |
  Write and run tests on the C3 AI Platform. Use when the Agent must: (1) Run tests using App MCP `runTest` tool, (2) Write Jasmine (JavaScript) tests with TestApi, (3) Write pytest (Python) tests, (4) Write poly tests (.c3poly.md) for cross-runtime validation, (5) Set up test data with TestApi lifecycle, (6) Mock functions with TestApi#spyOn, (7) Write notebook tests.
metadata:
  group:
    - common
---

# C3 AI Testing Framework

The C3 AI Platform supports Jasmine (JavaScript), pytest (Python), poly tests (cross-runtime), and notebook tests. Tests run within an application context and are executed using `TestRunner`.

## Required testtools Dependency

`TestApi` (used for test lifecycle, entity tracking, tear-down, and spying) is provided by the **`testtools`** package. Before writing any test that references `TestApi`, confirm that your application's `c3pkg.json` includes `testtools` in its `dependencies`:

```json
{
  "dependencies": {
    "testtools": "*"
  }
}
```

Without this dependency, `TestApi` won't be available at runtime and tests that call `TestApi.createContext`, `TestApi.teardown`, etc. will fail with a type-not-found error.

## Running Tests

Use the following priority order when running tests:

### 1. App MCP `runTest` Tool (Preferred)

If an App MCP server (`C3AI-*`) is available, check for a **`runTest`** tool first. This is the preferred way to run tests because it handles execution and returns results in YAML format.

**Signature:** `runTest(testPath)`: accepts a glob pattern within the test folder.

```
MCP tool: runTest
Arguments: { "testPath": "**/test_MyType.js" }
```

The `testPath` argument is a glob pattern matching files in the `test/` folder. Examples:

| What to run                 | `testPath` value          |
| --------------------------- | ------------------------- |
| A specific JS test file     | `**/test_MyType.js`       |
| A specific Python test file | `**/test_my_feature.py`   |
| All tests in a directory    | `**/functional/test_*.js` |
| A single test by exact name | `test_MyService`          |

The tool returns the test result in **YAML format** with test suite details (pass/fail per spec, error messages). Under the hood it calls `TestRunner.make().withTestNameGlob(testPath).run()`.

If `runTest` is available, use it. If the tool isn't available or the call fails, fall back to option 2.

### 2. App MCP `runJsCode` + TestRunner (Fallback)

If `runTest` isn't available but the App MCP server exposes **`runJsCode`**, use it to execute TestRunner commands:

```
MCP tool: runJsCode
Arguments: { "code": "TestRunner.make().withTestNameGlob('test_MyType').run()" }
```

Common TestRunner patterns using `runJsCode`:

| Operation                       | Code                                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Run all package tests           | `TestRunner.forPackage(false).run()`                                                                   |
| Run specific test by name       | `TestRunner.make().withTestNameGlob('test_name').run()`                                                |
| Run tests matching path pattern | `TestRunner.make().withTestPathGlob('test/js-rhino/functional/*').run()`                               |
| Run as specific user            | `TestRunner.asUser('testuser', function() { TestRunner.make().withTestNameGlob('test_name').run(); })` |
| Run as specific role            | `TestRunner.asRole('testrole', function() { TestRunner.make().withTestNameGlob('test_name').run(); })` |

### 3. Console (Last Resort)

If no App MCP server is available, instruct the user to run TestRunner commands directly in the C3 console:

```javascript
TestRunner.make().withTestNameGlob('test_MyType').run();
```

### Discovering Available MCP Tools

At the start of a testing Workflow, check which App MCP tools are available:

1. Look for an MCP server matching `C3AI-*` (for example `C3AI-drkjwsne-windturbinetest`).
2. If found, check if `runTest` tool exists and use it.
3. If `runTest` isn't available, check for `runJsCode` and use that with TestRunner.
4. If neither is available, fall back to console instructions.

## Writing Jasmine (JavaScript) Tests

Test files go in `test/js-rhino/{category}/test_{Type}.js`.

Categories: `unit`, `functional`, `integration`, `performance`, `reliability`, `scalability`, `security`.

**Unit tests** test basic behavior of methods and can include data creation. **Integration tests** focus on end-to-end flows and primarily cover the happy path. All code path permutations should be covered by unit tests.

### Quick Example

```javascript
var filename = 'test_MyType';

describe(filename, function () {
  beforeAll(function () {
    this.ctx = TestApi.createContext(filename);
    TestApi.createBatchEntity(this.ctx, MyType, [MyType.make({ name: 'Test 1' }), MyType.make({ name: 'Test 2' })]);
    TestApi.waitForSetup(this.ctx);
  });

  afterAll(function () {
    TestApi.teardown(this.ctx);
  });

  describe('#fetch', function () {
    it('should return one entity when filtering by name', function () {
      var result = MyType.fetch({ filter: "name == 'Test 1'" });
      expect(result.count).toBe(1);
    });
  });

  describe('#create', function () {
    it('should persist a new entity', function () {
      var recordId = Uuid.create();
      TestApi.createEntity(this.ctx, MyType, { id: recordId, name: 'Test 3' });
      expect(MyType.forId(recordId).name).toBe('Test 3');
    });
  });
});
```

For detailed Jasmine conventions (function vs arrow syntax, fixture patterns, spying, membership/order assertions, dynamic variables, shared derived collections), see **references/jasmine-conventions.md**.

### Test Lifecycle Pattern

1. `beforeAll()`: set up test data with `TestApi`
2. `TestApi.createContext(filename)`: create a tracked context for cleanup
3. `TestApi.createBatchEntity(ctx, Type, objs)`: create entities tracked for cleanup
4. `TestApi.waitForSetup(ctx)`: wait for all async actions (queues, triggers) to complete
5. Run test assertions in `it` blocks
6. `afterAll()`: call `TestApi.teardown(ctx)` to remove all tracked entities

## Writing pytest (Python) Tests

Test files: `test/<action-requirement>/**/test_<name>.py`.

The `c3` SDK is injected as a global, no import needed (v8+).

### Quick Example

```python
def test_basic_fetch():
    result = c3.MyType.fetch({'filter': "name == 'test'"})
    assert result.count == 1

def test_create_and_read():
    obj = c3.MyType.make({'id': 'pytest1', 'name': 'PyTest'})
    obj.create()
    fetched = c3.MyType.make('pytest1').get()
    assert fetched.name == 'PyTest'
```

For detailed pytest conventions (conftest.py blueprints, fixtures, TYPE_CHECKING boilerplate, parametrization, action requirements), see **references/pytest-conventions.md**.

### Running pytest from Console or MCP

```javascript
TestRunner.make().withTestNameGlob('test_my_feature.py').run();
```

Use `TesterRunSpec#includePatterns` (type `[string serialized RegexPattern]`) for `-k` style filtering.

## TestApi Reference

All static functions:

| Method                                                                  | Description                        |
| ----------------------------------------------------------------------- | ---------------------------------- |
| `TestApi.createContext(filename, parent, queueBlacklist)`               | Create test execution context      |
| `TestApi.createBatchEntity(ctx, Type, objs, spec)`                      | Create tracked entities            |
| `TestApi.createEntity(ctx, Type, obj)`                                  | Create a single tracked entity     |
| `TestApi.upsertEntity(ctx, Type, obj, spec)`                            | Upsert tracked entity              |
| `TestApi.waitForSetup(ctx, queues, checkInterval, timeout)`             | Wait for async actions to complete |
| `TestApi.waitForJob(ctx, job, checkInterval, timeout)`                  | Wait for batch/MR/Workflow job     |
| `TestApi.waitForFunction(lambda, errorMessage, checkInterval, timeout)` | Wait for arbitrary condition       |
| `TestApi.teardown(ctx, timeLimit, queues)`                              | Remove all tracked entities        |
| `TestApi.spyOn(ctx, Type, actionName)`                                  | Mock any function using Action.Spy |
| `TestApi.spyOnFetch(ctx, Type, ...)`                                    | Mock fetch calls                   |
| `TestApi.removeEntity(ctx, id)`                                         | Remove a single tracked entity     |

### Impersonation

```javascript
TestRunner.asUser('testuser', function () {
  /* run as user */
});
TestRunner.asRole('testrole', function () {
  /* run as role */
});
TestRunner.asWorker(function () {
  /* run as worker */
});
```

### Jasmine Assertions

```javascript
expect(value).toBe(expected); // strict equality
expect(value).toEqual(expected); // deep equality
expect(value).toBeTruthy();
expect(value).toBeFalsy();
expect(value).toContain(item);
expect(fn).toThrow();
```

## Poly Tests (.c3poly.md)

> **Note:** Poly tests are primarily used for platform development to ensure core APIs behave consistently across all runtimes. They aren't typically needed for application development.

Cross-runtime tests that validate APIs work consistently across Java, JavaScript (Rhino, Node, Browser), and Python.

File location: `<pkg>/test/poly/<path>/<Name>.c3poly.md`

### Format

```markdown
# MyType

## basicOperation

### make and access field

\`\`\`
obj = MyType.make({field: 'value'})
obj.field === 'value'
\`\`\`

### null handling

\`\`\`
obj = MyType.make()
obj.field == null
\`\`\`

### error case

\`\`\`
MyType.make({field: -1}).validate() // throws
\`\`\`
```

### Syntax

| Syntax                  | Meaning                                                 |
| ----------------------- | ------------------------------------------------------- |
| `===`                   | Strict equality assertion                               |
| `==`                    | Value equality assertion                                |
| `// throws`             | Expression should throw an error                        |
| ` ```x: py PLAT-12345 ` | Ignore this test block for Python (with JIRA reference) |

### Generating and Running

```bash
./v8 poly-gen
```

Produces 5 test variants in `<pkg>/test/java/c3/<pkg>/poly/<path>/gen/`. Always run `./v8 poly-gen` after editing `.c3poly.md` files. Section names become test method names, so use descriptive names.

## Notebook Tests

Jupyter notebooks can be published as tests. Cell-level configuration controls:

- Whether a cell always executes
- Timeout per cell
- Output checking (exact match or regex)

Tests run in a separate kernel session.

## TestRunner Configuration

### TestRunnerConfig

| Field               | Type         | Default | Description                |
| ------------------- | ------------ | ------- | -------------------------- |
| `tests`             | `[Pkg.File]` |         | Specific tests to run      |
| `excludedTests`     | `[Pkg.File]` |         | Tests to exclude           |
| `includePatterns`   | `[string]`   |         | Regex patterns to include  |
| `includeCategories` | `[string]`   |         | Test categories to include |
| `excludeCategories` | `[string]`   |         | Test categories to exclude |
| `stopOnFailure`     | boolean      | false   | Stop on first failure      |
| `batchSize`         | int          | 500     | Number of tests per batch  |

### TestResult

`TestResult` tracks test execution outcomes including total tests, errors, failures, warnings, skipped, passed counts, and pass percentage. Use `printErrorsAndFailures()` to display failures and `anyErrorsOrFailures()` to check programmatically.

### TestCategory

Tests are categorized as: `functional`, `integration`, `performance`, `reliability`, `scalability`, `security`, `unit`.

## Best Practices

- Use `TestApi.createContext` / `TestApi.teardown` for Jasmine test lifecycle to ensure cleanup.
- Use `TestApi.waitForSetup` after creating entities to wait for async triggers and queues.
- Use `TestApi.waitForJob` for long-running batch jobs, MapReduce, or Workflows.
- Use `TestApi.waitForFunction` for arbitrary conditions instead of polling manually.
- Place test files in the correct category directory (`functional`, `unit`, etc.).
- Unit tests cover basic method behavior; integration tests cover end-to-end flows.
- Use `TestRunner.asUser()` / `asRole()` for security-related tests.
- Always run `./v8 poly-gen` after editing `.c3poly.md` files.
- Use `TestApi#spyOn` to mock functions for isolation testing.
- Use random values (for example `Uuid.create()`, `Str.randomSuffix()`) for test IDs and unique fields to avoid false positives from leftover data.
