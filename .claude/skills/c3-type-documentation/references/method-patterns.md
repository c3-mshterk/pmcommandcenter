# Method Naming and Documentation Patterns

Complete guide to C3 AI method naming conventions and documentation standards.

## Table of Contents

- [Method Naming Conventions](#method-naming-conventions)
- [Method Documentation Structure](#method-documentation-structure)
- [Parameter Documentation](#parameter-documentation)
- [Return Value Documentation](#return-value-documentation)
- [Common Method Patterns](#common-method-patterns)

## Method Naming Conventions

### Standard Method Prefixes

#### Predicates: "is" prefix

**Use for**: Methods that return boolean values
**Pattern**: `isSomething(): boolean`

```c3typ
/**
 * Checks if user account is currently active.
 *
 * @return
 *    True if account status is 'active' and not suspended.
 */
isActive: member function(): boolean

/**
 * Checks if session has expired.
 *
 * @return
 *    True if current time exceeds {@link Session#expiresAt}.
 */
isExpired: member function(): boolean
```

**Note**: Boolean FIELDS don't use "is" prefix (just `active`, not `isActive`)

#### Coercion: "as" prefix

**Use for**: Converting to assignment-compatible Type (casting)
**Pattern**: `asType(): Type`

```c3typ
/**
 * Converts value to string representation.
 *
 * @return
 *    String representation of this value. Never null.
 */
asString: member function(): string

/**
 * Converts measurement to integer by rounding.
 *
 * @return
 *    Rounded integer value.
 */
asInt: member function(): int
```

#### Conversion: "to/from" prefixes

**Use for**: Converting between Types (may involve computation)
**Pattern**: `toType()` / `fromType()`

```c3typ
/**
 * Converts user data to JSON representation.
 *
 * Includes all fields except sensitive data like password hashes.
 *
 * @return
 *    JSON object with user data. Never null.
 */
toJson: member function(): json

/**
 * Creates User instance from JSON data.
 *
 * Validates all required fields present and have correct types.
 *
 * @param json
 *    JSON object with user data. Required.
 * @return
 *    New User instance. Never null.
 * @throws
 *    ValidationError if required fields missing or invalid.
 */
fromJson: function(json: !json): !User
```

#### Lookup: "for" prefix

**Use for**: Static methods that look up by key or predicate
**Pattern**: `forKey(key)` / `forPredicate(...)`

```c3typ
/**
 * Looks up user by unique identifier.
 *
 * @param userId
 *    User's unique identifier. Required.
 * @return
 *    User instance if found, null otherwise.
 */
forId: function(userId: !string): User

/**
 * Looks up user by email address.
 *
 * Performs case-insensitive match using {@link User#emailLower}.
 *
 * @param email
 *    User's email address. Required. Case-insensitive.
 * @return
 *    User instance if found, null otherwise.
 */
forEmail: function(email: !string): User
```

#### Safe Accessors: "safe" prefix

**Use for**: Methods that return cached value or compute if missing
**Pattern**: `safeValue()`

```c3typ
/**
 * Returns configuration, computing and caching if not yet loaded.
 *
 * First call may be slow due to computation. Subsequent calls return cached value.
 *
 * @return
 *    Configuration instance. Never null.
 */
safeConfig: member function(): !Config

/**
 * Returns user profile, fetching from database if not yet loaded.
 *
 * Caches result for subsequent calls within same request.
 *
 * @return
 *    User profile. Never null.
 */
safeProfile: member function(): !UserProfile
```

#### Mutations: "set" and "remove" prefixes

**Use for**: Methods that modify state
**Pattern**: `setSomething(value)` / `removeSomething()`

```c3typ
/**
 * Updates user's active status.
 *
 * Triggers status change event and notifies dependent systems.
 *
 * @param active
 *    New active status. Required.
 * @return
 *    Updated User instance.
 */
setActive: member function(active: !boolean): !User

/**
 * Removes user from specified group.
 *
 * Updates both user's groups list and group's members list.
 *
 * @param groupId
 *    Group identifier. Required.
 * @return
 *    Updated User instance.
 */
removeFromGroup: member function(groupId: !string): !User
```

### Naming Anti-Patterns

**Avoid these patterns:**

❌ **get/is/has prefixes for simple accessors**

```c3typ
// WRONG
getEmail: member function(): string
isActive: member function(): boolean  // Field should just be 'active'

// RIGHT - just use field name
email: string
active: boolean
```

❌ **Redundant Type name in method**

```c3typ
// WRONG
getUserData: function(): User
createUserAccount: function(): User

// RIGHT
getData: function(): User
create: function(): User
```

## Method Documentation Structure

### Complete Method Documentation Template

```c3typ
/**
 * [1-2 sentence description of what method does]
 *
 * [Optional: Additional details about behavior, side effects, or special cases]
 *
 * [Optional: Usage example for complex methods]
 *
 * @param paramName
 *    [Parameter description with type info, constraints, and requirements]
 * @param anotherParam
 *    [Parameter description]
 * @return
 *    [Return value description with conditions and special cases]
 *
 * [Optional: @throws for documented error conditions]
 *
 * @see RelatedMethod
 * @see RelatedType
 */
methodName: function(paramName: !Type, anotherParam: Type): ReturnType
```

### Minimal Documentation (Simple Methods)

```c3typ
/**
 * Retrieves user's email address.
 *
 * @return
 *    Email address. Never null for persisted users.
 */
getEmail: member function(): string
```

### Standard Documentation (Typical Methods)

```c3typ
/**
 * Authenticates user with email and password.
 *
 * Validates credentials and creates new session on success.
 * Increments failed login counter on failure.
 *
 * @param email
 *    User's email address. Required. Case-insensitive.
 * @param password
 *    Plain text password. Required.
 * @return
 *    New Session if authentication succeeds, null otherwise.
 *
 * @see Session
 * @see logout
 */
authenticate: function(email: !string, password: !string): Session
```

### Comprehensive Documentation (Complex Methods)

```c3typ
/**
 * Executes batch update operation across multiple entities.
 *
 * More efficient than individual updates. Validates all entities before applying
 * changes. If any validation fails, entire batch is rolled back.
 *
 * Behavior:
 * - Pre-validates all entities using Type validation rules
 * - Groups updates by partition for optimal performance
 * - Executes updates in transaction (all-or-nothing)
 * - Triggers beforeUpdate/afterUpdate hooks for each entity
 * - Returns detailed results including any validation errors
 *
 * Performance:
 * - ~50-100x faster than individual updates for large batches
 * - Processes ~10K entities/second on typical hardware
 * - Memory usage: ~100 bytes per entity
 *
 * Error Handling:
 * - ValidationError: One or more entities fail validation (includes details)
 * - TransactionError: Database transaction fails (all updates rolled back)
 * - PermissionError: Caller lacks write permission for one or more entities
 *
 * @param entities
 *    Collection of entities to update. Required. Each must have valid ID and pass
 *    Type validation. Maximum 10,000 entities per batch.
 * @param validateOnly
 *    If true, performs validation without persisting changes. Useful for dry-run
 *    testing. Defaults to false.
 * @param spec
 *    Batch operation options controlling transaction behavior, timeout, and error
 *    handling. Optional. Defaults from {@link BatchUpdateSpec#defaults}.
 * @return
 *    Result containing updated entities, validation errors (if any), and operation
 *    metadata (timing, counts). Never null.
 *
 * @see updateOne
 * @see BatchUpdateSpec
 * @see BatchUpdateResult
 */
@action(group+='write')
batchUpdate: function(entities: ![mixing Persistable],
                      validateOnly: boolean = false,
                      spec: BatchUpdateSpec): !BatchUpdateResult
```

## Parameter Documentation

### Parameter Documentation Standards

**Required elements:**

- Description of what parameter represents
- Required vs Optional designation
- Valid values, ranges, or constraints
- Default values if applicable
- Null handling behavior

### Parameter Documentation Patterns

#### Required Parameter

```c3typ
/**
 * @param userId
 *    Unique identifier for user. Required. Must be non-empty string matching
 *    UUID format.
 */
```

#### Optional Parameter with Default

```c3typ
/**
 * @param limit
 *    Maximum number of results to return. Optional. Defaults to 100. Must be
 *    positive integer. Use -1 for unlimited (use with caution).
 */
```

#### Parameter with Constraints

```c3typ
/**
 * @param email
 *    User's email address. Required. Must be valid email format (RFC 5322).
 *    Case-insensitive. Maximum 255 characters. Used for {@link User#emailLower}.
 */
```

#### Parameter with Null Handling

```c3typ
/**
 * @param filter
 *    Filter expression for query. Optional. If null or empty, returns all records.
 *    Supports field comparisons and logical operators. See {@link FilterSyntax}.
 */
```

#### Parameter with Multiple Valid Formats

```c3typ
/**
 * @param date
 *    Date for query. Required. Accepts ISO 8601 string (e.g., "2024-01-15"),
 *    Unix timestamp (milliseconds), or {@link DateTime} instance. Converted to
 *    UTC for comparison.
 */
```

#### Complex Parameter (Object/Spec)

```c3typ
/**
 * @param spec
 *    Query specification controlling filtering, sorting, and pagination. Optional.
 *    If omitted, uses Type defaults (no filter, default sort, limit=100, offset=0).
 *    See {@link FetchSpec} for available options.
 */
```

## Return Value Documentation

### Return Value Documentation Standards

**Required elements:**

- Description of what is returned
- Null vs non-null guarantees
- Conditions affecting return value
- Type information for complex returns

### Return Value Patterns

#### Never Null

```c3typ
/**
 * @return
 *    User's email address. Never null for persisted users.
 */
```

#### May Be Null

```c3typ
/**
 * @return
 *    User instance if found, null otherwise.
 */
```

#### Conditional Return

```c3typ
/**
 * @return
 *    New Session if authentication succeeds, null if credentials invalid.
 *    Never null if user exists and password matches.
 */
```

#### Collection Return

```c3typ
/**
 * @return
 *    List of matching users. Empty list if no matches. Never null.
 *    Ordered by {@link User#name} ascending.
 */
```

#### Complex Object Return

```c3typ
/**
 * @return
 *    FetchResult containing {@link FetchResult#objs} array and
 *    {@link FetchResult#totalCount}. Never null. objs may be empty if no matches.
 */
```

#### Result with Metadata

```c3typ
/**
 * @return
 *    Result containing updated entities in {@link BatchUpdateResult#entities},
 *    validation errors in {@link BatchUpdateResult#errors}, and operation metadata
 *    in {@link BatchUpdateResult#metadata}. Never null.
 */
```

## Common Method Patterns

### CRUD Methods

#### Create

```c3typ
/**
 * Creates new user account.
 *
 * Validates all required fields, enforces uniqueness constraints, and triggers
 * beforeCreate hooks. Sends welcome email on successful creation.
 *
 * @param user
 *    User data for creation. Required. Must have {@link User#email} and
 *    {@link User#name}. ID auto-generated if not provided.
 * @return
 *    Created user instance with server-generated fields populated (id, meta).
 *    Never null.
 * @throws
 *    ValidationError if required fields missing or invalid.
 *    UniqueConstraintError if email already exists.
 *
 * @see update
 * @see upsert
 */
@action(group+='write')
create: function(user: !User): !User
```

#### Read (Fetch)

```c3typ
/**
 * Fetches users matching filter criteria with pagination.
 *
 * Supports complex filtering, sorting, field selection, and pagination.
 * Returns both matching objects and total count for pagination UIs.
 *
 * @param spec
 *    Filter, sort, and pagination settings. Optional. If omitted, returns first
 *    100 users ordered by name ascending.
 * @return
 *    FetchResult containing {@link FetchResult#objs} array and
 *    {@link FetchResult#totalCount}. Never null. objs may be empty.
 *
 * @see FetchSpec
 * @see FetchResult
 * @see fetchCount
 */
@action(group+='read')
fetch: function(spec: FetchSpec): !FetchResult<User>
```

#### Update

```c3typ
/**
 * Updates existing user account.
 *
 * Merges provided fields with existing data. Null fields are ignored (not cleared).
 * Validates all changed fields and enforces constraints. Triggers beforeUpdate and
 * afterUpdate hooks.
 *
 * @param user
 *    User data with updates. Required. Must have valid {@link User#id}.
 *    Only non-null fields are updated.
 * @return
 *    Updated user instance with latest data from database. Never null.
 * @throws
 *    NotFoundError if user ID doesn't exist.
 *    ValidationError if updates violate constraints.
 *
 * @see create
 * @see merge
 */
@action(group+='write')
update: function(user: !User): !User
```

#### Delete

```c3typ
/**
 * Permanently deletes user account.
 *
 * Irreversible operation. Cascades to related data per retention policy.
 * Triggers beforeDelete and afterDelete hooks. Creates audit log entry.
 *
 * @param userId
 *    Identifier of user to delete. Required. Must be valid UUID.
 * @return
 *    True if user deleted, false if user not found.
 *
 * @see softDelete
 */
@action(group+='delete')
delete: function(userId: !string): boolean
```

### Query Methods

#### Lookup by Key

```c3typ
/**
 * Looks up user by unique identifier.
 *
 * Uses primary key index for O(1) lookup performance.
 *
 * @param userId
 *    User's unique identifier. Required. Must be non-empty string.
 * @return
 *    User instance if found, null otherwise.
 *
 * @see forEmail
 * @see fetch
 */
forId: function(userId: !string): User
```

#### Search

```c3typ
/**
 * Searches users by name with case-insensitive prefix matching.
 *
 * Uses {@link User#nameLower} index for efficient prefix queries.
 * Returns results ordered by relevance (exact matches first, then prefix matches).
 *
 * @param namePrefix
 *    Name prefix to match. Required. Minimum 2 characters.
 * @param limit
 *    Maximum results to return. Optional. Defaults to 20. Maximum 100.
 * @return
 *    List of matching users ordered by relevance. Empty list if no matches.
 *    Never null.
 *
 * @see fetch
 */
searchByName: function(namePrefix: !string, limit: int = 20): [User]
```

### Validation Methods

```c3typ
/**
 * Validates user data without persisting.
 *
 * Checks all Type validation rules, uniqueness constraints, and business rules.
 * Useful for pre-validation in UIs before submission.
 *
 * @param user
 *    User data to validate. Required.
 * @return
 *    ValidationResult containing {@link ValidationResult#isValid} flag and
 *    {@link ValidationResult#errors} list. Never null. errors empty if valid.
 *
 * @see ValidationResult
 * @see create
 */
validate: function(user: !User): !ValidationResult
```
