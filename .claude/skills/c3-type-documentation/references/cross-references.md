# Cross-References and Linking Patterns

Complete guide to creating and validating cross-references in C3 Type documentation.

## Table of Contents

- [Link Syntax Rules](#link-syntax-rules)
- [Common Link Patterns](#common-link-patterns)
- [Broken Link Patterns and Fixes](#broken-link-patterns-and-fixes)
- [Link Validation Process](#link-validation-process)
- [Cross-Reference Categories](#cross-reference-categories)

## Link Syntax Rules

### Basic Syntax

1. **Type Reference**: `{@link TypeName}`

   - Links to the Type itself
   - Example: `{@link User}`, `{@link Config}`

2. **Field Reference**: `{@link TypeName#fieldName}`

   - Links to specific field in external Type
   - Use `#` (hash), NOT `.` (dot)
   - Example: `{@link User#email}`, `{@link Config#value}`

3. **Method Reference**: `{@link TypeName#methodName}`

   - Links to specific method in external Type
   - Use `#` (hash), NOT `.` (dot)
   - Example: `{@link User#create}`, `{@link Config#getValue}`

4. **Current Type Field**: `{@link #fieldName}`

   - Links to field in same Type
   - Omit TypeName, keep `#`
   - Example: `{@link #status}`, `{@link #email}`

5. **Custom Display Text**: `{@link TypeName Display Text}`

   - Shows custom text as link
   - Example: `{@link User user account}`, `{@link Config configuration}`

6. **Plural Forms**: `{@link TypeName TypeNames}`
   - Renders as plural linking to Type
   - Example: `{@link User Users}`, `{@link Order Orders}`
   - NOT `{@link User}s` (incorrect)

### Field Reference Syntax - CRITICAL

**INCORRECT - Using dot notation:**

```c3typ
{@link CloudListResourcesResult.nextMarker}
{@link User.email}
{@link Config.value}
```

**CORRECT - Using hash notation:**

```c3typ
{@link CloudListResourcesResult#nextMarker}
{@link User#email}
{@link Config#value}
```

## Common Link Patterns

### In Type Documentation

```c3typ
/**
 * User authentication and authorization management.
 *
 * Handles user login, session management, and role-based access control.
 * Each {@link User} can have multiple {@link Role Roles} that determine
 * permissions within {@link Organization Organizations}.
 *
 * The {@link User#email} field must be unique across all {@link User Users}.
 * Use {@link User#emailLower} for case-insensitive lookups.
 *
 * Related Types:
 * - {@link User} - Core user profile information
 * - {@link Role} - User authorization roles
 * - {@link Session} - Active user sessions
 * - {@link Organization} - User's organization membership
 *
 * @see oauth-integration.c3doc.md
 * @see SecurityModel
 */
```

### In Method Documentation

```c3typ
/**
 * Validates user credentials and creates session.
 *
 * Checks {@link User#email} and password hash against stored values.
 * On success, creates new {@link Session} with {@link Session#token}
 * for subsequent API calls.
 *
 * @param email
 *    User's {@link User#email} address. Required. Case-insensitive.
 * @param password
 *    Plain text password to validate. Required.
 * @return
 *    New {@link Session} if credentials valid, null otherwise.
 *
 * @see User#authenticate
 * @see Session#create
 */
authenticate: function(email: !string, password: !string): Session
```

### In Parameter Documentation

```c3typ
/**
 * @param userId
 *    Unique identifier for {@link User}. Required. Must reference existing
 *    {@link User} record with valid {@link User#status}.
 * @param options
 *    Processing options. Optional. See {@link ProcessOptions} for available
 *    configuration. Defaults use {@link Config#defaultProcessOptions}.
 * @return
 *    Collection of {@link Result Results} containing processing outcomes.
 *    Each {@link Result} includes {@link Result#status} and {@link Result#message}.
 */
```

### Plural Reference Patterns

**In sentences describing collections:**

```c3typ
/**
 * Updates a group of {@link User Users} to enable new features.
 * Processes multiple {@link Order Orders} in batch operations.
 * Synchronizes {@link Config Configs} across all environments.
 *
 * Each {@link User} in the provided {@link User Users} collection must have
 * valid {@link User#status} and {@link User#email} values.
 */
```

**NOT these patterns:**

```c3typ
/**
 * Updates a group of {@link User}s to enable new features.  // WRONG
 * Processes multiple {@link Order}s in batch operations.    // WRONG
 */
```

## Broken Link Patterns and Fixes

### Common Broken Patterns

1. **Dot Notation Instead of Hash**

   - BROKEN: `{@link TypeName.fieldName}`
   - FIXED: `{@link TypeName#fieldName}`

2. **Typo in Type Name**

   - BROKEN: `{@link AOuth}`, `{@link Conifg}`
   - FIXED: `{@link OAuth}`, `{@link Config}`

3. **Wrong Case**

   - BROKEN: `{@link oauth}`, `{@link CONFIG}`
   - FIXED: `{@link OAuth}`, `{@link Config}`

4. **Outdated Type Name**

   - BROKEN: `{@link UserAuth}` (renamed)
   - FIXED: `{@link UserAuthentication}`

5. **Plural Suffix**

   - BROKEN: `{@link User}s`
   - FIXED: `{@link User Users}`

6. **Missing Type**
   - BROKEN: `{@link NonExistentType}`
   - FIXED: Either create the Type or point to correct Type

### Systematic Fixes

**Before fixing broken links, determine:**

1. Is syntax wrong? (dot vs hash)
2. Is Type name misspelled?
3. Has Type been renamed?
4. Does Type actually exist?
5. Is this a valid field reference?

**Fix priority:**

1. Fix syntax errors first (dots → hashes)
2. Check for typos and near matches
3. Search for renamed Types
4. Verify Type existence
5. Create missing Types if intentional

## Link Validation Process

### Mandatory Validation Steps

**When updating Type documentation, validate ALL `{@link}` references:**

#### Step 1: Scan for Dot Notation

```bash
# Search pattern
{@link TypeName.
```

Convert all instances to:

```c3typ
{@link TypeName#fieldName}
```

#### Step 2: Check External Field References

For each `{@link TypeName#fieldName}`:

- Verify TypeName exists
- Verify fieldName exists in TypeName
- Ensure hash (#) used, not dot (.)

#### Step 3: Validate Reference Targets

For each `{@link TypeName}`:

- Verify Type exists in codebase
- Check for correct capitalization
- Verify no typos in Type name

#### Step 4: Fix Syntax Errors

Common syntax issues:

```c3typ
// WRONG - Dot notation
{@link CloudListResourcesResult.nextMarker}

// CORRECT - Hash notation
{@link CloudListResourcesResult#nextMarker}

// WRONG - Plural suffix
{@link User}s

// CORRECT - Plural form
{@link User Users}
```

#### Step 5: Preserve Valid References

**CRITICAL**: Before removing any `{@link}` reference:

1. Check if it references valid field in current Type
2. Check if it references valid method in current Type
3. Only remove if field/method doesn't exist anywhere

Valid field references to preserve:

- Current Type fields: `{@link #fieldName}`
- Current Type methods: `{@link #methodName}`
- External Type fields: `{@link TypeName#fieldName}`
- External Type methods: `{@link TypeName#methodName}`

### Validation Checklist

Before completing documentation update:

- [ ] Scanned for `{@link TypeName.` patterns
- [ ] Converted all dot notation to hash notation
- [ ] Validated all external field references
- [ ] Checked all Type references exist
- [ ] Fixed typos in Type names
- [ ] Preserved valid field/method references
- [ ] Updated plural forms to use custom display text
- [ ] Verified no broken links remain

## Cross-Reference Categories

### Hierarchical Relationships

**Parent Types**: Types this one extends or mixes

```c3typ
/**
 * Generic MapReduce job framework.
 *
 * Platform Integration:
 * - Extends {@link JobBase} for standard job lifecycle management
 * - Mixes {@link Partitionable} for efficient data organization
 *
 * @see JobBase
 * @see Partitionable
 */
entity type MapReduceTEST mixes JobBase, Partitionable {
```

**Child Types**: Types that extend this one

```c3typ
/**
 * Base configuration Type.
 *
 * Subclasses:
 * - {@link ApplicationConfig} - Application-wide settings
 * - {@link UserConfig} - Per-user preferences
 * - {@link FeatureConfig} - Feature flag configurations
 *
 * @see ApplicationConfig
 * @see UserConfig
 * @see FeatureConfig
 */
abstract type Config {
```

### Functional Relationships

**Collaborating Types**: Types that work together

```c3typ
/**
 * User authentication management.
 *
 * Related Types:
 * - {@link User} - Core user profile
 * - {@link Session} - Active user sessions
 * - {@link Role} - Authorization roles
 * - {@link Permission} - Access permissions
 *
 * @see User
 * @see Session
 * @see Role
 */
```

**Alternative Implementations**: Similar functionality

```c3typ
/**
 * In-memory cache implementation.
 *
 * Alternatives:
 * - {@link RedisCache} - Distributed cache using Redis
 * - {@link MemcachedCache} - Memcached-based caching
 * - {@link FileCache} - File system-based cache
 *
 * @see RedisCache
 * @see CacheStrategy
 */
```

### Documentation Relationships

**Detailed Guides**: Link to `.c3doc.md` files

```c3typ
/**
 * Configuration framework base Type.
 *
 * For detailed explanation of configuration patterns, lifecycle,
 * and best practices, see config-framework.c3doc.md.
 *
 * @see config-framework.c3doc.md
 * @see Configurable
 */
```

**API References**: Link to comprehensive documentation

```c3typ
/**
 * OAuth 2.0 authorization service.
 *
 * For complete OAuth flow documentation, see:
 * - oauth-integration.c3doc.md - Integration guide
 * - security-model.c3doc.md - Security considerations
 * - https://tools.ietf.org/html/rfc6749 - OAuth 2.0 specification
 *
 * @see oauth-integration.c3doc.md
 * @see security-model.c3doc.md
 */
```

### Comprehensive Example

Complete Type with all cross-reference categories:

```c3typ
/**
 * Generic MapReduce job framework for distributed data processing.
 *
 * Related Types:
 * - {@link MapReduceRun} - Job execution tracking
 * - {@link MapReduceStatus} - Job status and progress monitoring
 * - {@link MapReduceOptions} - Job configuration and tuning
 * - {@link ReduceResultTEST} - Output storage for job results
 *
 * Platform Integration:
 * - Extends {@link JobBase} for standard job lifecycle management
 * - Uses {@link Partitionable} for efficient data organization
 * - Integrates with {@link TypeRef} and {@link ValueType} for generic type handling
 *
 * Documentation:
 * - See invalidation-queues.c3doc.md for detailed implementation guide
 * - See job-lifecycle.c3doc.md for job management patterns
 *
 * Each {@link MapReduceRun} processes {@link TargetType} entities and produces
 * {@link ReduceResultTEST Results} organized by {@link OutKeyType} keys.
 *
 * @see invalidation-queues.c3doc.md
 * @see JobBase
 * @see Partitionable
 * @see MapReduceRun
 * @see MapReduceStatus
 * @see ReduceResultTEST
 */
entity type MapReduceTEST<TargetType, OutKeyType, InterValType, OutValType>
  mixes JobBase<...> {
  // implementation...
}
```
