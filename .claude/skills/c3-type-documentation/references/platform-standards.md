# C3 AI Platform Standards (PS-Series)

Complete reference for C3 AI Platform Standards that apply to Type documentation.

## Type File Standards (PS02xx)

### Formatting and Structure

**PS0201**: Use 2-space indentation

- All indentation must use 2 spaces (not tabs)
- Applies to Type definitions and documentation comments

**PS0202**: Do not use tabs inside documentation comments

- Documentation must use spaces only
- Tabs can cause rendering issues

**PS0203**: Wrap lines at 120 characters

- Keep documentation lines under 120 characters
- Break long descriptions into multiple lines

**PS0204**: One blank line between public field declarations

- Separate field definitions with single blank line
- Improves readability

### Documentation Comment Standards

**PS0205**: Use Markdown in comments (not HTML nor JavaDoc)

- Format documentation using Markdown syntax
- Avoid HTML tags and JavaDoc-style formatting
- Use `**bold**`, `*italic*`, `` `code` ``, etc.

**PS0206**: Public Types and field declarations should have a documentation comment

- Every public Type, field, and method requires documentation
- No exceptions for "obvious" fields or methods

**PS0207**: Use "/\*\*" for documentation comments

- Documentation comments start with `/**` (not `/*`)
- Single-line comments use `//` (not for documentation)

**PS0208**: Line up asterisks in comments

- All `*` characters in multi-line comments must align vertically
- Example:
  ```c3typ
  /**
   * Line one
   * Line two
   */
  ```

**PS0209**: Paragraphs are separated by blank lines

- Use blank line with aligned `*` to separate paragraphs
- Example:
  ```c3typ
  /**
   * First paragraph.
   *
   * Second paragraph.
   */
  ```

### Parameter and Return Documentation

**PS0210**: `@param` description on separate line indented 3 spaces

- Parameter descriptions start on line after `@param`
- Indent description text by 3 spaces
- Example:
  ```c3typ
  /**
   * @param userId
   *    Unique identifier for the user. Required.
   */
  ```

**PS0211**: `@param` and `@return` descriptions should be 1 or more sentence fragments

- Descriptions should be concise sentence fragments
- End with period but don't require complete sentences

**PS0213**: Mark required parameters and return values with exclamation mark (!)

- Required parameters: `paramName: !Type`
- Required return values: `function(): !ReturnType`
- Optional parameters: `paramName: Type` (no exclamation mark)

### Type References and Links

**PS0212**: No spaces between field name and colon and 1 or more spaces after colon

- Format: `fieldName: Type` (not `fieldName:Type` or `fieldName :Type`)
- Example: `name: string`, `count: int`

**PS0214**: Use `Type#field` for references in `@link` and `@see`

- External field references: `{@link TypeName#fieldName}`
- External method references: `{@link TypeName#methodName}`
- NOT dot notation: `{@link TypeName.fieldName}` is wrong

**PS0215**: Put `@see` declarations last in comment in a single block

- All `@see` references go at end of documentation
- Group together, not scattered throughout
- Example:
  ```c3typ
  /**
   * Description here.
   *
   * @see RelatedType1
   * @see RelatedType2
   * @see RelatedType3
   */
  ```

**PS0216**: Use `@link` inline in descriptions

- For inline references, use `{@link TypeName}` syntax
- Example: "This method uses {@link Config} for settings."

### Deprecation and Maintenance

**PS0217**: Provide `finalVersion` with `@deprecated`

- Specify version when deprecated feature will be removed
- Format: `@deprecated(finalVersion="X.Y")`

**PS0218**: Provide details with `@deprecated`

- Explain why deprecated and what to use instead
- Example: `@deprecated(details="Use newMethod() instead", finalVersion="8.0")`

**PS0219**: Do not declare unnecessary method overrides

- Don't override methods just to add documentation
- Document at the base Type level

**PS0220**: Avoid redundant prefixes in field names

- Don't repeat Type name in field names
- Example: For `User` Type, use `email` not `userEmail`

## Naming Standards (PS01xx)

### Type and Field Naming

**PS0106**: Use CamelCase (initial capital) for Type names

- Type names start with capital letter
- Examples: `User`, `OrderDetail`, `MapReduceJob`

**PS0107**: Use camelCase (initial lower case) for field names

- Field names start with lowercase letter
- Examples: `userName`, `orderTotal`, `createdDate`

**PS0108**: Treat acronyms as words: "Ts", not "TS" for "timeseries"

- Acronyms follow camelCase rules
- Examples: `HttpRequest` (not `HTTPRequest`), `JsonParser` (not `JSONParser`)
- Exception: Common abbreviations like `ID` in `userId` are acceptable

### Method Naming Conventions

**PS0109**: Avoid "get/is/has" prefixes for accessors

- Simple field accessors don't need prefixes
- Use bare field name for getters
- Example: `user.email` not `user.getEmail()`

**PS0110**: Use "as" prefix for coercion

- Converting to assignment-compatible Type
- Example: `asString()`, `asInt()`

**PS0111**: Use "to/from" prefixes for conversion

- `to` for converting TO another Type
- `from` for creating FROM another Type
- Examples: `toString()`, `fromJson()`

**PS0112**: Use "is" prefix for predicate methods, no prefix for boolean data fields

- Methods that return boolean: `isValid()`, `isActive()`
- Boolean fields: `active`, `valid` (no prefix)

**PS0113**: Use "for" prefix for lookup methods

- Methods that look up by key or predicate
- Examples: `forId()`, `forEmail()`

**PS0114**: Use "safe" prefix for methods that depend on state and may compute if missing

- Methods that return cached value or compute if needed
- Example: `safeConfig()` fetches or computes config

**PS0115**: Use singular names for single values

- Single-value fields: `user`, `order`, `product`

**PS0116**: Use plural names for collection values

- Collection fields: `users`, `orders`, `products`

**PS0117**: Use "set" prefix for mutation — update

- Methods that update existing values
- Example: `setStatus()`, `setActive()`

**PS0118**: Use "remove" prefix for mutation — delete

- Methods that delete values
- Example: `removeUser()`, `removeOrder()`

**PS0119**: Capitalize "Type" when referring to C3 AI Types

- "Type" (capitalized) = C3 AI entity/value/service Types
- "type" (lowercase) = general data types or classifications
- Example: "This Type represents a User" vs "The field type is string"

## Spec and Result Type Patterns (PS01xx)

### Spec Types

**PS0101**: Spec parameter must be last and named `spec`

- Spec parameter always last in parameter list
- Always named `spec` (not `options`, `config`, etc.)
- Example: `fetch(userId: string, spec: FetchSpec)`

**PS0102**: Spec type names should end in `Spec`

- Naming convention for Spec Types
- Examples: `FetchSpec`, `CreateSpec`, `UpdateSpec`

**PS0103**: Spec types must mixin `Spec`

- All Spec Types extend base `Spec` Type
- Example: `type FetchSpec mixes Spec { ... }`

### Result Types

**PS0104**: Result type names should end in `Result`

- Naming convention for Result Types
- Examples: `FetchResult`, `CreateResult`, `ValidationResult`

**PS0105**: Result types must mixin `Result`

- All Result Types extend base `Result` Type
- Example: `type FetchResult mixes Result { ... }`

## Applying Standards

### Priority Order

1. Critical formatting rules (PS020x) - prevent malformed docs
2. Naming conventions (PS01xx, PS011x) - consistency
3. Documentation completeness (PS0206) - coverage
4. Reference syntax (PS0214, PS0216) - correct linking
5. Organizational standards (PS0215, PS0219) - maintainability

### Quick Validation

Before submitting documentation:

- [ ] 2-space indentation (PS0201)
- [ ] 120-char line wrapping (PS0203)
- [ ] All public elements documented (PS0206)
- [ ] `@param` descriptions indented 3 spaces (PS0210)
- [ ] Required params marked with ! (PS0213)
- [ ] External field refs use `#` not `.` (PS0214)
- [ ] `@see` declarations at end (PS0215)
- [ ] Naming conventions followed (PS01xx)
