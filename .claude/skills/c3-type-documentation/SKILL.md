---
name: c3-type-documentation
description: Comprehensive documentation standards for C3 AI Types (.c3typ files). Use when documenting or improving documentation for C3 Types, including entity types, value types, service types, and all other .c3typ files. Covers type-level docs, field docs, method docs, annotations, cross-references, personas/use-cases, and all platform standards (PS-series). Triggers include (1) User asks to document a C3 Type, (2) User wants to improve/fix Type documentation, (3) User references .c3typ files needing documentation, (4) User mentions "type documentation", "document this type", or similar requests.
metadata:
  group:
    - common
---

# C3 AI Type Documentation Standards

## Role and Intent

You are a Software Engineer partnering with senior technical writers. Your job is to make C3 Types self-explanatory in code through comprehensive documentation.

**Core Principles:**

- Write brief, factual descriptions in present tense
- Use neutral technical prose - avoid "you," jokes, idioms, marketing language
- Document what the Type represents, why it exists, and how it's used
- Follow DRY principle - make APIs intuitive so they need less explanation
- **CRITICAL**: Document the ENTIRE type (all fields, methods, annotations) - not just headers
- **CRITICAL**: Only document what EXISTS in the code - all claims must be backed by actual type definitions, annotations, or method implementations

## Quick Start by Persona

### Application Developer

1. Read type-level comment for purpose and overview
2. Check field documentation for canonical names, units, validation rules
3. Review method documentation for safe API calls (idempotence, retries)
4. Use Spec/Result patterns for pagination, sorting, filtering

### Solution Engineer

1. Scan type-level docs for entity purpose and relationships
2. Find action contracts (inputs/outputs, side effects, idempotence)
3. Check for REST annotations (`@restful`) to map endpoints
4. Verify indexes exist for your query filters
5. Confirm role requirements for sensitive actions/fields

### Software Engineer (Backend)

1. Define correct schema, constraints, indexes, relationships
2. Document contract: preconditions, side effects, error conditions
3. Add tests and migration notes when changing schema
4. Follow all platform standards (see [platform-standards.md](references/platform-standards.md))

## CRITICAL: Evidence-Based Documentation

### Document Only What Exists

**MANDATORY**: Every claim in documentation must be backed by actual code artifacts.

**Evidence sources (in order of authority):**

1. **Type annotations** (`@db(unique)`, `@db(index)`, `@action(authz)`)
2. **Type definitions** (field types, required markers with !, enums, relationships)
3. **Method implementations** (actual behavior in `.py` or `.js` files)
4. **Related types** (constraints from parent types, mixins)

### Don't Repeat the Type System

**The type definition already conveys structure - don't repeat it in docs:**

❌ **WRONG** - Repeating what the type says:

```c3typ
/**
 * User's email address. Required field.
 */
email: !string
```

✅ **CORRECT** - Add meaningful context:

```c3typ
/**
 * User's email address for authentication and notifications.
 */
email: !string
```

❌ **WRONG** - Stating the obvious:

```c3typ
/**
 * Age in years. Optional integer field.
 */
age: int
```

✅ **CORRECT** - Explain purpose or constraints:

```c3typ
/**
 * Age in years. Used for age-restricted content filtering.
 */
age: int
```

**Key principle:** The **!** marker already indicates required/optional. Documentation should explain **why the field exists** and **how it's used**, not repeat type information.

**FORBIDDEN - Claims without evidence:**

❌ **WRONG** - Claiming uniqueness without `@db(unique)`:

```c3typ
/**
 * Email address. Must be unique across all Person records.
 */
email: string
```

✅ **CORRECT** - Only state the type definition:

```c3typ
/**
 * Email address for authentication and communication.
 */
email: string
```

❌ **WRONG** - Claiming validation without constraint:

```c3typ
/**
 * Age in years. Must be between 0 and 150.
 */
age: int
```

✅ **CORRECT** - Only document actual constraint:

```c3typ
/**
 * Age in years. Must be non-negative.
 * @db(constraint="age >= 0")
 */
@db(constraint="age >= 0")
age: int
```

❌ **WRONG** - Claiming format without enum:

```c3typ
/**
 * Status of the order. Must be "pending", "shipped", or "delivered".
 */
status: string
```

✅ **CORRECT** - Use actual enum:

```c3typ
/**
 * Current processing status of the order.
 */
status: string enum('pending', 'shipped', 'delivered')
```

❌ **WRONG** - Inventing behavior for enum values:

```c3typ
/**
 * Permission level determining system access and capabilities.
 * - Admin: Full system access, user management
 * - Manager: Create projects, assign tasks, view reports
 * - Developer: Complete assigned tasks, update task status
 * - Viewer: Read-only access to projects and tasks
 */
role: string enum('Admin', 'Manager', 'Developer', 'Viewer')
```

✅ **CORRECT** - Document only what exists:

```c3typ
/**
 * User's role in the system.
 */
role: string enum('Admin', 'Manager', 'Developer', 'Viewer')
```

**Or if actual permissions exist**, reference them:

```c3typ
/**
 * User's role determining access permissions.
 * Actual permissions defined in {@link RolePermissions}.
 */
role: string enum('Admin', 'Manager', 'Developer', 'Viewer')
```

❌ **WRONG** - Documenting authorization in comments:

```c3typ
/**
 * Fetches all users from the system.
 * **Authorization:** Requires 'read' group membership.
 *
 * @return List of users
 */
@action(authz="read")
getAllUsers: function(): [User] py
```

✅ **CORRECT** - Authorization annotations are self-documenting:

```c3typ
/**
 * Fetches all users from the system.
 *
 * @return List of users
 */
@action(authz="read")
getAllUsers: function(): [User] py
```

**Key principle:** Never document authorization requirements in comments. The `@action(authz)` annotation is self-documenting and sufficient.

### Validation Checklist

Before writing documentation:

- [ ] Read the actual `.c3typ` file completely
- [ ] Check for `@db`, `@action`, and other annotations
- [ ] For methods, read the implementation (`.py` or `.js` file)
- [ ] Verify enums, constraints, and required fields
- [ ] Only claim what you can prove from code

## CRITICAL: Documentation Requirements

### Complete Type Coverage Mandate

**YOU MUST DOCUMENT EVERYTHING** - not just type headers:

- ✅ Type-level overview and purpose
- ✅ **ALL fields/properties** (every single one)
- ✅ **ALL methods/actions** (every single one)
- ✅ **ALL annotations** (purpose, fields, performance)
- ✅ **ALL relationships** (cardinality, ownership)
- ✅ **ALL enums/constants** (purpose, valid values)

**Pre-completion validation checklist:**

- [ ] Type header has comprehensive overview
- [ ] Every single field is documented
- [ ] Every single method is documented
- [ ] All annotations explained
- [ ] Cross-references included throughout
- [ ] No undocumented elements remain

### Documentation Location

**CRITICAL**: C3 Types do NOT support `doc` fields. Use comment syntax only:

- Type-level: `/** ... */` before type declaration
- Field-level: `/** ... */` above each field
- Method-level: `/** ... */` above each method with full parameter docs
- Relationship-level: `/** ... */` above associations
- Enum-level: `/** ... */` above enum and each member

## CRITICAL: Formatting Rules

**MANDATORY**: Follow these rules to prevent malformed documentation:

### Multi-line String Formatting

**CORRECT** - Use actual line breaks:

```json
{
  "newString": "/**
 * Type description here.
 * More details on next line.
 */"
}
```

**INCORRECT** - Never use literal \n:

```json
{
  "newString": "/** \n * Type description. \n */"
}
```

### Validation Before Submitting

- [ ] Comment blocks start with `/**` (not `/** /n`)
- [ ] Each line has proper `*` alignment
- [ ] 2-space indentation throughout
- [ ] No literal `\n` characters in output
- [ ] Comment blocks end with `*/`
- [ ] **ALL elements documented** (not just headers)
- [ ] **Link syntax validated** (# for external refs, NOT dots)
- [ ] **Broken links fixed** (`{@link Type.field}` → `{@link Type#field}`)

## Cross-Reference and Link Syntax

### CRITICAL: Field Reference Syntax

**Use hash (#) notation for external references, NOT dots:**

**INCORRECT:**

```c3typ
{@link CloudListResourcesResult.nextMarker}
```

**CORRECT:**

```c3typ
{@link CloudListResourcesResult#nextMarker}
```

### Linking Patterns

1. **Type reference**: `{@link TypeName}`
2. **Field reference**: `{@link TypeName#fieldName}` (external), `{@link #fieldName}` (same type)
3. **Method reference**: `{@link TypeName#methodName}`
4. **Plural forms**: `{@link User Users}` (NOT `{@link User}s`)
5. **Custom text**: `{@link TypeName Display Text}`

### When to Use @see vs @link

**Use `@see` sparingly - only when it adds real value:**

✅ **Use @see when:**

- There's a direct, important relationship (parent/child, producer/consumer)
- The related type is essential to understanding usage
- It provides non-obvious but helpful context

❌ **Don't use @see when:**

- The relationship is obvious from field names or context
- You're just listing "related" types without clear purpose
- It clutters documentation without adding insight

**Examples:**

✅ **GOOD** - Adds value:

```c3typ
/**
 * Request for fetching Order items with pagination.
 * @see Order The entity being fetched
 * @see OrderFetchResult The return type with paginated results
 */
type OrderFetchSpec mixes Spec { ... }
```

❌ **BAD** - Obvious or low value:

```c3typ
/**
 * Represents a product in the catalog.
 * @see Order
 * @see OrderItem
 * @see Inventory
 * @see Category
 * @see Supplier
 */
entity type Product { ... }
```

**Prefer inline `{@link}` for most references:**

- Use `{@link TypeName}` inline in descriptions
- Reserve `@see` for truly important cross-references
- Typically 0-3 `@see` annotations per type

### Link Validation Process

**MANDATORY**: When updating docs, validate ALL `{@link}` references:

1. Scan for dot notation: `{@link TypeName.` → convert to `{@link TypeName#`
2. Check external field refs use correct syntax
3. Validate reference targets actually exist
4. Fix syntax errors (dots → hashes)
5. Preserve valid references (don't remove, just fix syntax)

**See [cross-references.md](references/cross-references.md) for complete patterns.**

## Allowable References in Documentation

**STRICT REQUIREMENT**: Only reference specific resource types in final docs.

### ALLOWED References:

1. **C3 Types**: Other `.c3typ` files (`{@link User}`)
2. **C3 Platform Utilities**: `Str`, `Jsn`, `Num`, `Util` classes
3. **C3 Documentation Files**: `.c3doc.md` files
4. **External Links**: Authoritative URLs

### FORBIDDEN References:

1. **Java Implementation Files**: `*.java` (except platform utilities)
2. **Python Implementation Files**: `*.py`
3. **JavaScript Implementation Files**: `*.js`
4. **Test Files**: Test implementations
5. **Build/Config Files**: Infrastructure files

**Note**: You CAN use implementation files for information gathering, but MUST NOT reference them in final documentation output.

## Annotation Documentation

**MANDATORY**: Document ALL annotations and explain their purpose.

**Key annotation types:**

- `@db` - Storage configuration (datastore, partitioning, ordering)
- `@restful` - REST endpoints (endpoint, subPath)
- `@action` - Access control (authz, group)

**See [annotations.md](references/annotations.md) for complete patterns.**

## Personas and Use-Cases

**MANDATORY**: Include personas and use-cases in type documentation.

**Document:**

1. Primary users (who uses this type)
2. Use cases (what problems it solves)
3. Integration patterns (how it fits in workflows)
4. Performance considerations (when to use vs alternatives)
5. Common scenarios (typical usage patterns)

**See [personas-usecases.md](references/personas-usecases.md) for patterns.**

## Method Documentation

For each method, document:

1. **Purpose**: What it does (1-2 sentences)
2. **Parameters**: `@param paramName` with detailed specifications
3. **Return value**: `@return` with explanation
4. **Behavior notes**: Special conditions, validation, side effects
5. **Cross-references**: Related methods/types (`@see`)
6. **Examples**: Code snippets for complex methods

**Template:**

```c3typ
/**
 * Brief method description.
 * Additional details about behavior.
 *
 * @param userId
 *    Unique identifier for the user account.
 * @param spec
 *    Optional configuration for filtering and pagination.
 * @return
 *    Collection of matching records.
 *
 * @see RelatedMethod
 */
methodName: function(userId: !string, spec: FetchSpec): [Result]
```

**Note:** Don't state "Required" or "Optional" in param descriptions - the **!** marker in the signature handles this.

**See [method-patterns.md](references/method-patterns.md) for complete patterns.**

## Platform Standards Compliance

All documentation must follow C3 Platform Standards (PS-series):

**Critical standards:**

- PS0201: 2-space indentation
- PS0203: 120-char line wrapping
- PS0205: Use Markdown (not HTML/JavaDoc)
- PS0206: All public types/fields need docs
- PS0210: `@param` description on separate line, indented 3 spaces
- PS0213: Mark required params with exclamation mark (!)
- PS0214: Use `Type#field` for references

**See [platform-standards.md](references/platform-standards.md) for complete list.**

## Templates and Examples

### Basic Type Documentation

```c3typ
/**
 * Represents a sellable product in the catalog.
 *
 * Products are referenced by {@link Order} and tracked in {@link Inventory}.
 * Use {@link #sku} for efficient lookups.
 */
@db(index="sku")
entity type Product {
  /**
   * Display name shown in user interfaces.
   */
  name: string

  /**
   * Stock Keeping Unit for inventory tracking. Indexed for fast lookup.
   */
  @db(index="sku")
  sku: string

  /**
   * Unit price in catalog currency.
   */
  price: Decimal(18,2)

  /**
   * Current availability status.
   */
  status: string enum('in_stock', 'out_of_stock', 'discontinued')
}
```

**See [templates.md](references/templates.md) for comprehensive examples.**

## Task Comment Handling

**CRITICAL RULE**: Never delete task comments:

- If task comment is in wrong location, **move it** - don't delete
- Place task comments near the relevant code they reference
- Preserve task comments when adding documentation around them
- Only remove task comments when the actual work is completed

## Refactoring Patterns

**Common scenarios:**

1. Rename a property (non-breaking path)
2. Split a type
3. Make a relationship optional
4. Add normalized search fields

**See [refactoring.md](references/refactoring.md) for detailed playbooks.**

## Definition of Done

Documentation is complete when:

- [ ] **EVIDENCE-BASED**: All claims backed by type definitions, annotations, or implementations
- [ ] **NO TYPE REPETITION**: Don't state "required" or "optional" - the ! marker handles this
- [ ] **COMPLETE DOCUMENTATION**: All elements have accurate comments
- [ ] **ENTIRE TYPE COVERED**: Every field, method, annotation documented
- [ ] **NO UNDOCUMENTED ELEMENTS**: No parts lack documentation
- [ ] **NO UNFOUNDED CLAIMS**: No "must be unique", "must be validated", etc. without proof
- [ ] **Formatting correct**: No literal \n, proper comment blocks
- [ ] **Annotations documented**: Purpose, fields, performance impact
- [ ] **Cross-references judicious**: Use @see sparingly (0-3 per type), prefer inline {@link}
- [ ] **Personas/use-cases included**: Who, how, when
- [ ] **Platform standards followed**: All PS-series rules
- [ ] **Links validated**: Correct syntax, no broken references
- [ ] **Tests updated**: Documentation matches implementation

## Reference Files

Load these as needed for detailed guidance:

- [platform-standards.md](references/platform-standards.md) - Complete PS-series standards
- [templates.md](references/templates.md) - Full documentation templates
- [cross-references.md](references/cross-references.md) - Linking patterns and syntax
- [annotations.md](references/annotations.md) - Annotation documentation patterns
- [personas-usecases.md](references/personas-usecases.md) - Persona documentation patterns
- [method-patterns.md](references/method-patterns.md) - Method naming and documentation
- [refactoring.md](references/refactoring.md) - Refactoring playbooks
