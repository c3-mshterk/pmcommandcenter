# Documentation Templates and Examples

Complete templates for documenting C3 AI Types with real-world examples.

## Table of Contents

- [Basic Entity Type](#basic-entity-type)
- [Complex Type with Multi-Paragraph Overview](#complex-type-with-multi-paragraph-overview)
- [Method Documentation with Full Parameters](#method-documentation-with-full-parameters)
- [Spec and Result Types](#spec-and-result-types)
- [Service Type with REST Annotations](#service-type-with-rest-annotations)
- [Type with Database Annotations](#type-with-database-annotations)

## Basic Entity Type

Simple entity with fields and basic documentation:

```c3typ
/**
 * Represents a sellable product in the catalog.
 *
 * In the C3 AI Platform, Product is the source of truth for pricing,
 * availability, and category membership. Used by order processing and
 * inventory management services.
 *
 * @see Order
 * @see Inventory
 * @see Category
 */
entity type Product {
  /**
   * Stable identifier. Immutable after creation.
   */
  id: string

  /**
   * Display name shown in user interfaces. Preserve original casing.
   */
  name: string

  /**
   * External stock-keeping unit. Uppercase and strip spaces on write.
   */
  sku: string

  /**
   * Unit price in catalog currency. Use Decimal, not Float.
   * Use Decimal(18,2) in persistence; expose currency and amount together in APIs.
   */
  price: Decimal(18,2)

  /**
   * Current availability status.
   * - Active: Available for purchase
   * - Inactive: Not displayed in catalog
   * - Discontinued: No longer available
   */
  status: string enum('Active', 'Inactive', 'Discontinued')

  /**
   * Product category for organization and filtering.
   */
  category: Category

  /**
   * Toggles product availability status.
   *
   * @param active
   *    New availability status for the product. Required.
   * @return
   *    Updated Product instance.
   */
  setActive: function(active: !boolean): Product
}
```

## Complex Type with Multi-Paragraph Overview

Type with comprehensive documentation using personas and use-cases:

````c3typ
/**
 * Base Type for all configurations.
 *
 * For a quick reference, see the end of this comment, but read the overview first.
 *
 * Config classifications:
 * - Singleton: one instance regardless of context
 * - SubType: one instance per subtype of this Config
 * - UserSingleton: one instance per user
 * - Identified: keyed by ID of the target
 * - Named: keyed by human-readable name
 *
 * Key Use Cases:
 * 1. Application Settings: Store and retrieve application-wide configuration
 * 2. User Preferences: Manage per-user settings and customizations
 * 3. Feature Flags: Control feature availability dynamically
 * 4. Environment Configuration: Separate dev, staging, prod settings
 *
 * Integration Patterns:
 * - Use {@link Configurable} mixin to make Types configuration-aware
 * - Access via `myConfigurable.config().configValue('path.to.value')`
 * - Override at runtime using ConfigOverride levels
 *
 * Quick reference (using {@link Configurable}):
 *
 *   ```
 *   myConfigurable.config().configValue('path.to.my.value');
 *   myConfigurable.config().configValue('path.to.my.value', true);
 *   ```
 *
 * See config-framework.c3doc.md for detailed overview of C3 AI Configuration Framework.
 *
 * @see Configurable
 * @see ConfigChild
 * @see ConfigOverride
 */
abstract type Config mixes Cached {
  /**
   * Configuration classification that determines lookup behavior.
   * - singleton: One instance system-wide
   * - subtype: One instance per Config subtype
   * - userSingleton: One instance per user
   * - identified: Keyed by target entity ID
   * - named: Keyed by human-readable name
   */
  classification: string enum ConfigClassification

  /**
   * Nested configuration values organized hierarchically.
   * Access using dot notation: 'parent.child.value'
   */
  children: [ConfigChild]

  /**
   * Retrieves configuration value at specified path.
   *
   * @param path
   *    Field path in dot notation (e.g., 'database.connection.timeout'). Required.
   * @param required
   *    If true, throws error when path not found. Defaults to false.
   * @return
   *    Configuration value at path, or null if not found and not required.
   *
   * @see setConfigValue
   * @see clearConfigValue
   */
  @action(authz='always')
  configValue: member function(path: !string, required: boolean = false): any

  /**
   * Sets configuration field value at provided path.
   * Will not set secret values. If embeddedFileName provided, value stored in embedded file.
   *
   * @param path
   *    Field path in dot notation. Required.
   * @param value
   *    Configuration value to set. Required; may be null.
   * @param override
   *    Configuration override level. Required. Enum: ConfigOverride.
   * @param embeddedFileName
   *    Optional filename for embedded storage.
   *
   * @see configValue
   * @see clearConfigValue
   */
  @action(authz='always')
  setConfigValue: member function(path: !string,
                                  value: !?any,
                                  override: string enum ConfigOverride,
                                  embeddedFileName: string)

  /**
   * Removes configuration value at specified path.
   *
   * @param path
   *    Field path in dot notation. Required.
   * @param override
   *    Configuration override level. Required.
   *
   * @see configValue
   * @see setConfigValue
   */
  @action(authz='always')
  clearConfigValue: member function(path: !string, override: string enum ConfigOverride)
}
````

## Method Documentation with Full Parameters

Complete method documentation following all standards:

```c3typ
/**
 * Fetches multiple entity instances with filtering and pagination.
 *
 * Supports complex queries with filtering, sorting, field selection, and pagination.
 * Returns both matching objects and total count for pagination UIs.
 *
 * @param spec
 *    Filter, sort, and pagination settings. If omitted, no filter and Type-defined
 *    default limit applies. Optional.
 * @return
 *    FetchResult containing objs array and totalCount. Required.
 *
 * @see FetchSpec
 * @see FetchResult
 * @see fetchCount
 */
@action(group+='read')
fetch: function(spec: FetchSpec): !FetchResult<mixing Fetchable>

/**
 * Creates new entity instance with validation.
 *
 * Validates all required fields, enforces constraints, and triggers beforeCreate hooks.
 * Idempotent if ID provided and already exists - returns existing instance.
 *
 * @param obj
 *    Entity instance to create. Required. All required fields must be set.
 * @param spec
 *    Creation options controlling validation and side effects. Optional.
 * @return
 *    Created entity instance with server-generated fields populated.
 *
 * @see update
 * @see upsert
 * @see CreateSpec
 */
@action(group+='write')
create: function(obj: !mixing Persistable, spec: CreateSpec): !mixing Persistable

/**
 * Executes batch update operation across multiple entities.
 *
 * More efficient than individual updates. Validates all entities before applying changes.
 * If any validation fails, entire batch is rolled back.
 *
 * @param entities
 *    Collection of entities to update. Required. Each must have valid ID.
 * @param validateOnly
 *    If true, performs validation without persisting changes. Defaults to false.
 * @param spec
 *    Batch operation options controlling transaction behavior. Optional.
 * @return
 *    Result containing updated entities and any validation errors.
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

## Spec and Result Types

Standard patterns for Spec and Result Types:

```c3typ
/**
 * Specification for fetch operations.
 *
 * Controls filtering, sorting, pagination, and field selection.
 * All fields optional - omitted fields use Type defaults.
 *
 * @see fetch
 * @see FetchResult
 */
type FetchSpec mixes Spec {
  /**
   * Filter expression to match entities.
   * Supports field comparisons, logical operators, and nested conditions.
   */
  filter: string

  /**
   * Sort order specification.
   * Format: 'ascending(field)' or 'descending(field)'
   * Can sort by multiple fields: 'ascending(name), descending(created)'
   */
  order: string

  /**
   * Maximum number of results to return.
   * Use -1 for unlimited (use with caution). Defaults to Type-specific limit.
   */
  limit: int

  /**
   * Number of results to skip for pagination.
   * Use with limit for page-based navigation. Defaults to 0.
   */
  offset: int

  /**
   * Fields to include in results.
   * Dot notation for nested fields: 'user.email,user.profile.avatar'
   * Use 'this' to include all scalar fields.
   */
  include: string

  /**
   * If true, excludes meta fields from results to reduce payload size.
   * Defaults to false.
   */
  excludeMeta: boolean
}

/**
 * Result of fetch operation with metadata.
 *
 * Contains matched objects plus count for pagination.
 * Count may exceed objs length when limit applied.
 *
 * @see fetch
 * @see FetchSpec
 */
type FetchResult mixes Result {
  /**
   * Objects that matched filter criteria.
   * Limited by FetchSpec#limit parameter.
   */
  objs: [mixing Fetchable]

  /**
   * Total count of matches (may exceed objs length).
   * Use for pagination UI to show total pages.
   */
  totalCount: int

  /**
   * Indicates if more results available beyond returned objs.
   * True when totalCount > objs.length.
   */
  hasMore: boolean
}
```

## Service Type with REST Annotations

Service Type with RESTful endpoints:

```c3typ
/**
 * Implements OAuth 2.0 authorization server endpoints for secure API access delegation.
 *
 * In the C3 AI Platform, OAuthService handles client authorization flows and token lifecycle
 * management. Used by applications requiring third-party authentication integration.
 *
 * REST Configuration:
 * - Mounted at `/oauth` endpoint for standard OAuth compliance
 * - Provides authorize, token, and revoke endpoints
 * - Supports PKCE extension for enhanced security
 *
 * Key Use Cases:
 * 1. Third-Party Authorization: Enable external apps to access user data securely
 * 2. Single Sign-On (SSO): Integrate with enterprise identity providers
 * 3. API Access Control: Issue and manage access tokens for API clients
 * 4. Mobile App Security: Use PKCE for native mobile applications
 *
 * Integration Patterns:
 * - Authorization Code Flow: Standard web application flow
 * - PKCE Flow: Enhanced security for mobile and SPA clients
 * - Token Refresh: Long-lived sessions with refresh tokens
 *
 * @see HttpRequest
 * @see HttpResponse
 * @see OAuthClient
 * @see AccessToken
 */
@restful(endpoint='oauth')
type OAuthService {
  /**
   * Initiates OAuth authorization flow for client applications.
   *
   * Returns authorization code or redirects with error. Supports PKCE extension for
   * enhanced security. User must authenticate and authorize client access before
   * code generation.
   *
   * @param client_id
   *    Unique identifier for client application. Required. Must be registered.
   * @param response_type
   *    OAuth response type, typically "code" for authorization code flow. Required.
   * @param redirect_uri
   *    URI where authorization server redirects after authorization. Required.
   *    Must match registered redirect URI for client.
   * @param scope
   *    Requested permissions scope (space-separated values). Optional.
   *    Examples: "read write", "profile email"
   * @param state
   *    Opaque value to prevent CSRF attacks. Recommended. Echoed back in redirect.
   * @param code_challenge
   *    Base64-URL encoded SHA256 hash of code_verifier for PKCE. Optional.
   *    Required for public clients (mobile, SPA).
   * @param code_challenge_method
   *    Method used to generate challenge, typically "S256". Optional.
   *    Required if code_challenge provided.
   * @return
   *    HTTP response with authorization code or error details.
   *
   * @see token
   * @see OAuthClient
   */
  @restful(subPath='authorize')
  authorize: function(client_id: !string,
                      response_type: !string,
                      redirect_uri: !string,
                      scope: string,
                      state: string,
                      code_challenge: string,
                      code_challenge_method: string): HttpResponse

  /**
   * Exchanges authorization code for access token using client credentials.
   *
   * Validates request parameters and returns token response with expiration metadata.
   * Supports authorization code grant and refresh token grant types.
   *
   * @param req
   *    HTTP request containing grant_type, client credentials, and authorization details.
   *    Required. Body must be application/x-www-form-urlencoded.
   * @return
   *    HTTP response with access token, refresh token, and token metadata.
   *    Response format: { "access_token": "...", "token_type": "Bearer", "expires_in": 3600 }
   *
   * @see authorize
   * @see revoke
   * @see AccessToken
   */
  @restful(subPath='token')
  token: function(req: !HttpRequest): HttpResponse

  /**
   * Revokes active access or refresh tokens.
   *
   * Idempotent operation - revoking already-revoked token succeeds silently.
   * Revoked tokens immediately become invalid for API access.
   *
   * @param req
   *    HTTP request containing token to revoke and client authentication.
   *    Required. Body format: { "token": "...", "token_type_hint": "access_token" }
   * @return
   *    HTTP response confirming token revocation or error status.
   *    Status 200 indicates success, even for already-revoked tokens.
   *
   * @see token
   * @see AccessToken
   */
  @restful(subPath='revoke')
  revoke: function(req: !HttpRequest): HttpResponse
}
```

## Type with Database Annotations

Entity Type with storage configuration:

```c3typ
/**
 * Result storage for MapReduce job outputs.
 *
 * Persists outputs from reduce operations for querying and downstream processing.
 * Partitioned by job run for efficient cleanup and isolation.
 *
 * Storage Configuration:
 * - Uses key-value datastore for high-performance lookups
 * - Partitioned by {@link MapReduceRun} for efficient data organization and cleanup
 * - Ordered by outKey to enable range queries on result keys
 * - Compact storage reduces memory footprint for large result sets
 * - System type ensures proper lifecycle management
 *
 * Key Use Cases:
 * 1. Result Persistence: Store outputs from reduce operations durably
 * 2. Result Querying: Enable efficient lookup of results by key or job
 * 3. Job Monitoring: Track progress and validate job outputs
 * 4. Data Pipeline Integration: Feed results to downstream processing stages
 *
 * Storage Characteristics:
 * - Partitioned by job run for efficient cleanup and isolation
 * - Ordered by output key for range queries and sorting
 * - Compact storage for memory efficiency with large result sets
 *
 * @see MapReduceTEST
 * @see MapReduceRun
 * @see Partitionable
 */
@db(datastore="kv", partitionKeyField='run', persistenceOrder='outKey', systemType=true, compactType=true)
entity type ReduceResultTEST mixes Partitionable<MapReduceRun> {
  /**
   * MapReduce job run that generated this result.
   * Partition key for efficient data organization.
   */
  run: MapReduceRun

  /**
   * Output key from reduce operation.
   * Used for ordering and range queries.
   */
  outKey: OutKeyType

  /**
   * Reduced output value.
   * May be single value or collection depending on reducer logic.
   */
  outVal: OutValType | [OutValType]

  /**
   * Timestamp when result was generated.
   * Useful for monitoring job progress and debugging.
   */
  timestamp: datetime
}
```

## Text Fields with Case Handling

Documenting text field normalization:

```c3typ
/**
 * User account information.
 *
 * Stores both display and normalized forms of text fields for search efficiency.
 * Email stored in both original and lowercase forms for case-insensitive matching.
 *
 * @see UserAuth
 * @see UserProfile
 */
entity type User {
  /**
   * User's email address as entered. Preserve original casing for display.
   * Use {@link #emailLower} for lookups and matching.
   */
  email: string

  /**
   * Lowercase copy of email for case-insensitive search and uniqueness.
   * Indexed for efficient lookup. Automatically synchronized with {@link #email}.
   */
  emailLower: string

  /**
   * External stock-keeping unit in canonical uppercase form.
   * Automatically normalized: uppercased and whitespace stripped on write.
   */
  sku: string

  /**
   * User's full name as entered. Preserve original casing for display.
   */
  displayName: string
}
```
