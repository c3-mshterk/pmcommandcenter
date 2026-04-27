# Jasmine (JavaScript) Testing Conventions

Detailed conventions for writing Jasmine-based C3 unit tests. These guidelines apply to all test files under a `test/js*` directory (for example `test/js-rhino/`, `test/js-client/`, `test/js-node/`).

**C3 JavaScript in tests:** For C3 JS APIs (`make`, `forId`, `get`, `fetch`, `Filter`, collections, error handling, and worked examples), see the `javascript-c3` instruction. This document focuses on **Jasmine structure**, **TestApi**, spies, and **test-specific** conventions.

## File Structure

- Use **Jasmine** for tests (`describe`, `it`, `expect`, `beforeAll`, `afterAll`).
- Place test files under the appropriate `test/js*` tree (use `js-rhino` if you don't know) with names like `test_<TypeName>.js`. For inner types mirror the type name (for example `test_MyPackage.MyType.js`).

```js
/**
 * Unit tests for MyPackage.MyType.
 */
const filename = 'test_MyPackage.MyType';
```

## Describe Layout

- Outer `describe(filename, …)` wraps the whole file.
- Prefer **nested** `describe` blocks that mirror structure: type under test → `#methodName` (or logical grouping) → optional scenario blocks (`when feature flag is true`, etc.).
- Put **top-level** `beforeAll` / `afterAll` immediately after the outer `describe` opens: create context (and optional anchors like `this.now = DateTime.now()` for time-sensitive tests), then `afterAll` with `TestApi.teardown(this.ctx)` before nested suites.

## Function Syntax: `function` vs Arrow Functions

- **Never** use arrow functions for **`describe`**, **`it`**, **`beforeAll`**, **`afterAll`**, **`beforeEach`**, or **`afterEach`**. Those hooks **must** use a classic **`function () { … }`** callback so Jasmine can bind **`this`** to the suite/spec context (`this.ctx`, `this.person`, etc.). Arrow callbacks don't get Jasmine's `this` and break fixture access.
- **Inner callbacks** (arguments to `.mapToStr`, `.each`, `.filter`, `expect(() => { … })`, etc.): **arrow functions are preferred** when the callback doesn't need its own dynamic `this` from the caller.
- **Exception:** if a C3 or host API invokes your callback with a meaningful **`this`** you must read, use `function (…) { … }` for that callback (rare in tests).

## Context Setup and Cleanup

In the outer `beforeAll`:

```js
beforeAll(function () {
  this.now = DateTime.now(); // optional, for time-based tests
  this.ctx = TestApi.createContext(filename);
});
```

In the outer `afterAll`:

```js
afterAll(function () {
  TestApi.teardown(this.ctx);
});
```

## Creating Test Objects

**Entity types**: pass the **type reference** (for example `Person`, `MyPackage.MyType`) to `TestApi.createEntity`, not a string literal. The API resolves a type name string; using the reference coerces to that name and **fails fast** if the type is missing, renamed, or not in scope.

```js
this.myEntity = TestApi.createEntity(this.ctx, MyPackage.MyType, {
  /* required fields */
}).get();
```

**Batch creation**: `TestApi.createBatchEntity(ctx, Type, [obj1, obj2, ...])` persists every object in the array. It returns an **array of created entity IDs** with **the same length** as the input array. Use that return value for cleanup tracking and **count assertions**.

```js
beforeAll(function () {
  this.entityIds = TestApi.createBatchEntity(this.ctx, MyPackage.MyType, [
    MyPackage.MyType.make({ parent: this.parent /* fields */ }),
    MyPackage.MyType.make({ parent: this.parent /* fields */ }),
  ]);
  this.expectedCount = this.entityIds.length;
});

it('returns one row per created entity', function () {
  expect(MyPackage.MyType.fetchCount({ filter: Filter.eq('parent', this.parent.id) })).toEqual(this.expectedCount);
});
```

**Filtered counts and scoped queries:** When asserting a **count or fetch** with a **filter**, add **extra persisted rows that must be excluded** so the test fails if the filter is dropped.

**Non-entity / value types**: use `.make()`

```js
this.value = ValueType.make({ field: 1, name: 'A' });
```

- Use **`Str.randomSuffix()`** for unique strings so tests don't collide.
- Ensure every field you pass exists on the type in `.c3typ`. Don't invent fields.
- Don't add a `meta` field; the platform adds it.
- Verify the `.c3typ` exists before creating instances.

## Test Fixture Fields

Read the `.c3typ` and only supply what the scenario needs. Avoid decorative literals that don't affect the behavior under test.

1. **Optional field, not relevant to this spec:** omit it. Rely on platform defaults.
2. **Required field, any valid value is fine:** use `Str.randomSuffix()` (or a stable pattern like `Str.randomSuffix() + '@test.example'` for emails).
3. **Required field with a real constraint:** set it to the correct value: enum literals, foreign keys to entities created in the same `beforeAll`, exact strings your `expect` asserts on.

```js
// Good: #getById only needs a persisted id; omit optional fields
this.person = TestApi.createEntity(this.ctx, Person, {
  email: Str.randomSuffix() + '@test.example',
}).get();

// Avoid: filling optional fields for decoration
this.person = TestApi.createEntity(this.ctx, Person, {
  email: Str.randomSuffix() + '@test.example',
  firstName: Str.randomSuffix(),
  lastName: Str.randomSuffix(),
  status: 'Active',
}).get();
```

## Dynamic Variables (Inputs and Expectations)

When the code under test **derives** its output from field values, use **variables for inputs** and **derive the expected value** from those variables:

```js
beforeAll(function () {
  this.firstName = Str.randomSuffix();
  this.lastName = Str.randomSuffix();
  this.person = TestApi.createEntity(this.ctx, Person, {
    email: Str.randomSuffix() + '@test.example',
    firstName: this.firstName,
    lastName: this.lastName,
  }).get();
  this.expectedFullName = (this.firstName + ' ' + this.lastName).trim();
});

it('returns first and last separated by a space', function () {
  expect(this.person.getFullName()).toEqual(this.expectedFullName);
});
```

- Avoid **magic literals** in `expect`. Prefer `this.expected*` or batch counts.
- **Fixed contract** values (enum member, required error substring) may stay as literals.

## Where to Store the Result

- **Default:** Call the method **inside the `it`**, inside `expect(...)`, when only one `it` consumes it.
- **Use `beforeAll`** when **multiple** `it` blocks need the **same** return value, or when you must capture the result before subsequent setup mutates state.

## Shared Derived Collections

When **several** `it` blocks under the same `describe` all need the **same** derived value (for example `Person.getActivePeople().mapToStr((p) => p.id)`), read once in `beforeAll` and assign to `this.results`:

```js
describe('#getActivePeople', function () {
  beforeAll(function () {
    this.results = Person.getActivePeople().mapToStr((p) => {
      return p.id;
    });
  });

  it('includes both active scenario persons', function () {
    C3.Array.ofStr(this.personEarlier.id, this.personLater.id).each((id) => {
      expect(this.results.contains(id))
        .withContext('Missing active person ' + id)
        .toBeTrue();
    });
  });

  it('excludes inactive persons', function () {
    expect(this.results.contains(this.inactivePerson.id)).toBeFalse();
  });

  it('lists active persons in ascending lastName order', function () {
    expect(this.results.indexOf(this.personEarlier.id)).toBeLessThan(this.results.indexOf(this.personLater.id));
  });
});
```

## Spying on Functions

Use `TestApi#spyOn(this.ctx, Type, 'methodName')`, then chain `.returnValue(...)`, `.callFake(...)`, or `.callThrough()`, and **`.register()`**. Pass the **type reference** for `Type`, not a string literal.

- **`.callThrough()`**: real implementation runs (assert spy was called while keeping real behavior).
- **`.callFake(...)`**: replace behavior with custom logic.
- **`.returnValue(...)`**: fixed return value (simpler than `callFake` for constant stubs).

**Unregister** in the suite's `afterAll`:

```js
beforeAll(function () {
  this.spy = TestApi.spyOn(this.ctx, MyType, 'helperMethod')
    .callFake((_action, _input) => {
      /* no-op */
    })
    .register();
  MyType.entryPointUnderTest();
});

afterAll(function () {
  this.spy.unregister();
});

it('calls helperMethod', function () {
  expect(this.spy.toHaveBeenCalled()).toBeTrue();
});
```

Note: `expect(spy.toHaveBeenCalled())` not `expect(spy).toHaveBeenCalled()`.

## Assertions

- Prefer C3/Jasmine patterns: `expect(list.contains(x)).toBeTrue()`, `expect(fn).toThrowError(/pattern/)`.
- **Collections:** Prefer **C3 collection / `C3.Array` APIs** (`.each`, `.mapToStr`, `.contains`, `.indexOf`, `.filter`) over **JavaScript `Array.prototype`** on raw literals.

### Absent Values

- **Avoid** `toBeNull` / `toBeUndefined`. C3 bridge code doesn't always use them consistently.
- **Prefer** `toBeFalsy()` for absent values, `toBeTruthy()` when a value must exist.

### Membership, Exclusion, and Sort Order

| Goal                          | Pattern                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------- |
| Value **is** in collection    | `.mapToStr(...)` → `expect(ids.contains(x)).toBeTrue()`                         |
| Value **isn't** in collection | `.mapToStr(...)` → `expect(ids.contains(x)).toBeFalse()`                        |
| **Both** A and B appear       | `C3.Array.ofStr(aId, bId).each(...)` with `expect(ids.contains(id)).toBeTrue()` |
| A appears **before** B        | `expect(ids.indexOf(aId)).toBeLessThan(ids.indexOf(bId))`                       |
| Same check for a fixed set    | `C3.Array.ofStr(id1, id2, ...).each(...)` with one `expect` inside              |

**Anti-pattern:** Walking the collection with `.each` while incrementing a manual index. Use `mapToStr` → `contains` / `indexOf` instead.

**Existence vs. order** are different behaviors. Use **two** `it` blocks.

### One `expect` Per `it`

- Exactly one `expect(...)` per `it` at the statement level outside of loops.
- **Loop exception:** When proving "every one of these items satisfies the same check," use one `it` and iterate with `C3.Array.ofStr(...).each(...)`.

## Full Example

```js
const filename = 'test_MyService';

describe(filename, function () {
  beforeAll(function () {
    this.ctx = TestApi.createContext(filename);
  });

  afterAll(function () {
    TestApi.teardown(this.ctx);
  });

  describe('MyService', function () {
    describe('#doThing', function () {
      beforeAll(function () {
        this.entity = TestApi.createEntity(this.ctx, Widget, {
          serialNumber: Str.randomSuffix(),
        }).get();
        this.processWidgetSpy = TestApi.spyOn(this.ctx, Widget, 'processWidget').callThrough().register();
        this.result = MyService.doThing(this.entity.id);
        this.expectedValue = 'expected';
      });

      afterAll(function () {
        this.processWidgetSpy.unregister();
      });

      it('returns expected value', function () {
        expect(this.result).toEqual(this.expectedValue);
      });

      it('calls Widget#processWidget', function () {
        expect(this.processWidgetSpy.toHaveBeenCalled()).toBeTrue();
      });

      it('throws when Widget doesn't exist', function () {
        expect(() => {
          MyService.doThing(Uuid.create());
        }).toThrow();
      });
    });
  });
});
```

JavaScript tests don't use the `c3.` prefix; types are in scope by default.
