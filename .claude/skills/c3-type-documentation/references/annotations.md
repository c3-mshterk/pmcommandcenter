# Annotation Documentation Patterns

Complete guide to documenting annotations in C3 AI Types.

## Table of Contents

- [Annotation Documentation Requirements](#annotation-documentation-requirements)
- [Database Annotations (@db)](#database-annotations-db)
- [RESTful Service Annotations (@restful)](#restful-service-annotations-restful)
- [Action Annotations (@action)](#action-annotations-action)
- [Other Common Annotations](#other-common-annotations)

## Annotation Documentation Requirements

**MANDATORY**: When Type contains annotations, you MUST:

1. Document ALL annotations present on Type or methods
2. Explain purpose of each annotation and why it's necessary
3. Detail annotation fields and their impact on behavior
4. Describe performance implications
5. Reference related Types using similar annotations

### Documentation Structure

Annotation documentation should include:

- **Purpose**: What the annotation does
- **Configuration**: Explanation of each annotation field
- **Impact**: How it affects behavior, performance, or storage
- **Usage notes**: When to use, best practices, gotchas
- **Related Types**: Other Types using similar patterns

## Database Annotations (@db)

Document storage configuration and data organization patterns.

### Basic Pattern

```c3typ
/**
 * Result storage for MapReduce job outputs.
 *
 * Storage Configuration:
 * - Uses key-value datastore for high-performance lookups
 * - Partitioned by MapReduceRun for efficient data organization and cleanup
 * - Ordered by outKey to enable range queries on result keys
 * - Compact storage reduces memory footprint for large result sets
 * - System type ensures proper lifecycle management
 *
 * @see MapReduceRun
 * @see Partitionable
 */
@db(datastore="kv", partitionKeyField='run', persistenceOrder='outKey', systemType=true, compactType=true)
entity type ReduceResultTEST mixes Partitionable<MapReduceRun> {
```

### Common @db Fields

#### datastore

```c3typ
/**
 * Cache storage using key-value datastore.
 *
 * Storage Configuration:
 * - Uses key-value datastore optimized for cache access patterns
 * - Fast lookups by key with O(1) complexity
 * - No support for complex queries or relationships
 *
 * Performance Characteristics:
 * - Read latency: <5ms for cached entries
 * - Write latency: <10ms for new entries
 * - Optimized for read-heavy workloads
 */
@db(datastore="kv")
entity type CacheEntry {
```

#### partitionKeyField

```c3typ
/**
 * Time-series data points partitioned by source.
 *
 * Storage Configuration:
 * - Partitioned by {@link DataSource} for data isolation
 * - Enables efficient cleanup of all data from a source
 * - Queries scoped to partition avoid full table scans
 * - Partition key must be set before persistence
 *
 * Data Organization:
 * - All measurements from same {@link DataSource} stored together
 * - Improves query performance for source-specific analysis
 * - Simplifies data retention and archival policies
 *
 * @see DataSource
 * @see Partitionable
 */
@db(partitionKeyField='source')
entity type Measurement mixes Partitionable<DataSource> {
```

#### persistenceOrder

```c3typ
/**
 * Event log entries ordered chronologically.
 *
 * Storage Configuration:
 * - Ordered by timestamp for efficient time-range queries
 * - Enables fast retrieval of recent events
 * - Supports ascending and descending iteration
 *
 * Query Optimization:
 * - Range queries on timestamp use index
 * - "Latest N events" queries are O(N)
 * - Time-window queries avoid full table scan
 *
 * @see EventFilter
 */
@db(persistenceOrder='timestamp')
entity type EventLog {
```

#### systemType

```c3typ
/**
 * Internal platform metadata storage.
 *
 * Storage Configuration:
 * - System type managed by platform, not user code
 * - Hidden from standard Type listings
 * - Subject to platform lifecycle management
 * - May have special backup/restore behavior
 *
 * Lifecycle:
 * - Created and managed by platform services
 * - Not directly accessible in user queries
 * - Cleanup coordinated with platform operations
 */
@db(systemType=true)
entity type PlatformMetadata {
```

#### compactType

```c3typ
/**
 * High-volume metrics storage with compact representation.
 *
 * Storage Configuration:
 * - Compact type reduces memory footprint by 40-60%
 * - Optimized binary serialization format
 * - Reduced field padding and alignment waste
 *
 * Trade-offs:
 * - Lower memory usage for large datasets
 * - Slightly slower serialization/deserialization
 * - Best for read-heavy workloads with large volumes
 *
 * Use When:
 * - Storing millions of records per partition
 * - Memory constrained environments
 * - Fields are mostly primitive types
 */
@db(compactType=true)
entity type MetricSample {
```

### Complete @db Example

```c3typ
/**
 * Audit log entries for compliance tracking.
 *
 * Stores all user actions for security auditing and compliance reporting.
 * Partitioned by user for efficient user-specific queries and data retention.
 *
 * Storage Configuration:
 * - Uses time-series datastore optimized for append-only writes
 * - Partitioned by {@link User#id} for user-specific query optimization
 * - Ordered by timestamp for chronological retrieval
 * - System type managed by platform security services
 * - Compact storage handles millions of entries efficiently
 *
 * Performance Characteristics:
 * - Write throughput: >10K entries/second
 * - Query latency: <50ms for user's recent 100 entries
 * - Retention: 7 years for compliance
 * - Automatic archival to cold storage after 1 year
 *
 * Data Organization:
 * - All entries for user stored together (partition key)
 * - Chronological ordering within partition (persistence order)
 * - Efficient cleanup when user deleted (partition removal)
 *
 * Compliance Notes:
 * - Immutable after creation (no updates or deletes)
 * - Tamper-evident with cryptographic signing
 * - Geographic residency per user's jurisdiction
 *
 * @see User
 * @see SecurityEvent
 * @see ComplianceReport
 */
@db(
  datastore="timeseries",
  partitionKeyField='userId',
  persistenceOrder='timestamp',
  systemType=true,
  compactType=true
)
entity type AuditLog mixes Partitionable<User> {
  /**
   * User who performed the action. Partition key.
   */
  userId: User

  /**
   * Timestamp when action occurred. Persistence order field.
   */
  timestamp: datetime

  /**
   * Type of action performed (read, write, delete, admin).
   */
  actionType: string enum('read', 'write', 'delete', 'admin')

  /**
   * Resource accessed or modified.
   */
  resource: string

  /**
   * Outcome of the action (success, failure, denied).
   */
  outcome: string enum('success', 'failure', 'denied')
}
```

## RESTful Service Annotations (@restful)

Document REST endpoint configuration and API patterns.

### Type-Level @restful

```c3typ
/**
 * OAuth 2.0 authorization server endpoints.
 *
 * Implements standard OAuth 2.0 flows for secure API access delegation.
 * All endpoints follow RFC 6749 specification.
 *
 * REST Configuration:
 * - Mounted at `/oauth` endpoint for standard OAuth compliance
 * - Provides authorize, token, and revoke endpoints
 * - Supports PKCE extension (RFC 7636) for enhanced security
 * - CORS enabled for cross-origin authorization flows
 *
 * Endpoint Structure:
 * - POST /oauth/authorize - Initiate authorization flow
 * - POST /oauth/token - Exchange code for token
 * - POST /oauth/revoke - Revoke access token
 *
 * Security:
 * - All endpoints require HTTPS in production
 * - Client credentials validated for each request
 * - Rate limiting: 100 requests/minute per client
 *
 * @see HttpRequest
 * @see HttpResponse
 * @see OAuthClient
 */
@restful(endpoint='oauth')
type OAuthService {
```

### Method-Level @restful

```c3typ
/**
 * Initiates OAuth authorization flow.
 *
 * REST Configuration:
 * - Endpoint: POST /oauth/authorize
 * - Content-Type: application/x-www-form-urlencoded
 * - Response: 302 redirect with authorization code or error
 *
 * Flow:
 * 1. Client redirects user to this endpoint
 * 2. User authenticates and authorizes access
 * 3. Server redirects back to client with code
 * 4. Client exchanges code for token at /oauth/token
 *
 * @param client_id
 *    Registered client identifier. Required.
 * @param redirect_uri
 *    Client callback URI. Required. Must match registered URI.
 * @return
 *    HTTP 302 redirect with authorization code in query params.
 *
 * @see token
 */
@restful(subPath='authorize')
authorize: function(client_id: !string, redirect_uri: !string): HttpResponse
```

### Complete @restful Example

```c3typ
/**
 * User management REST API.
 *
 * Provides CRUD operations for user accounts with role-based access control.
 * All operations require authentication except user registration.
 *
 * REST Configuration:
 * - Base endpoint: `/api/users`
 * - Authentication: Bearer token in Authorization header
 * - Rate limiting: 1000 requests/hour per user
 * - CORS: Enabled for configured origins
 *
 * Endpoint Structure:
 * - GET /api/users - List users (paginated)
 * - GET /api/users/{id} - Get specific user
 * - POST /api/users - Create new user
 * - PUT /api/users/{id} - Update user
 * - DELETE /api/users/{id} - Delete user
 *
 * Authentication:
 * - All endpoints except POST /api/users require authentication
 * - Admin role required for listing all users and deletion
 * - Users can access and update their own data
 *
 * @see User
 * @see UserAuth
 * @see Role
 */
@restful(endpoint='api/users')
type UserService {
  /**
   * Lists users with pagination and filtering.
   *
   * REST Configuration:
   * - Endpoint: GET /api/users
   * - Query params: limit, offset, filter
   * - Response: JSON array of users with pagination metadata
   * - Authentication: Required, admin role
   *
   * @param spec
   *    Filter and pagination options. Optional.
   * @return
   *    User list with pagination metadata.
   */
  @restful(subPath='', method='GET')
  @action(group+='read', authz='admin')
  list: function(spec: UserListSpec): UserListResult

  /**
   * Creates new user account.
   *
   * REST Configuration:
   * - Endpoint: POST /api/users
   * - Body: JSON with user details
   * - Response: Created user with HTTP 201
   * - Authentication: Not required (public registration)
   *
   * Validation:
   * - Email must be unique
   * - Password must meet complexity requirements
   * - Email verification sent upon creation
   *
   * @param user
   *    User data for creation. Required.
   * @return
   *    Created user instance.
   */
  @restful(subPath='', method='POST')
  @action(group+='write')
  create: function(user: !UserCreate): User
}
```

## Action Annotations (@action)

The `@action` annotation controls access and groups methods by operation type. These annotations are self-documenting - do not duplicate authorization information in method comments.

### Authentication and Authorization

**Note:** Authorization annotations are self-documenting. Do NOT document authorization requirements in method comments - the `@action(authz)` annotation is sufficient.

```c3typ
/**
 * Retrieves user's personal profile.
 * Users can only access their own profile unless they have admin privileges.
 *
 * @return
 *    User profile data.
 */
@action(authz='authenticated')
getProfile: member function(): UserProfile

/**
 * Deletes user account permanently.
 * Irreversible operation with audit logging.
 * Cascades to related data per retention policy.
 *
 * @return
 *    Deletion confirmation.
 */
@action(authz='admin')
deleteAccount: member function(): DeleteResult

/**
 * Public health check endpoint.
 * Rate limited to prevent abuse. Returns service status only.
 *
 * @return
 *    Service health status.
 */
@action(authz='always')
healthCheck: function(): HealthStatus
```

### Action Groups

```c3typ
/**
 * Fetches user data with filtering.
 * Read-only operation that is audited but not rate-limited.
 *
 * @param spec
 *    Filter and pagination options.
 * @return
 *    Filtered user data.
 */
@action(group+='read')
fetch: function(spec: FetchSpec): FetchResult

/**
 * Updates user account details.
 * Triggers validation and beforeUpdate hooks.
 * Audited and rate-limited.
 *
 * @param user
 *    Updated user data.
 * @return
 *    Updated user instance.
 */
@action(group+='write')
update: function(user: !User): User

/**
 * Monitors job execution status.
 * Read-only operation safe for monitoring dashboards with higher rate limits.
 *
 * @return
 *    Job execution metrics.
 */
@action(group+='monitor')
getStatus: member function(): JobStatus
```

### Complete @action Example

```c3typ
/**
 * Administrative user management operations.
 *
 * All methods require elevated permissions and are fully audited.
 * Rate limits are stricter than standard user operations.
 */
type AdminUserService {
  /**
   * Lists all user accounts with sensitive data.
   * Full audit logging of access. Rate limited: 100 requests/hour.
   *
   * Security Notes:
   * - Exposes PII (email, name, address)
   * - Includes account status and roles
   * - Geographic access restrictions may apply
   *
   * @param spec
   *    Filter and pagination options. Optional.
   * @return
   *    Complete user list with sensitive data.
   */
  @action(authz='admin', group+='read')
  listAllUsers: function(spec: UserListSpec): UserListResult

  /**
   * Force password reset for user account.
   * Triggers security event notification and invalidates all active sessions.
   *
   * Audit Trail:
   * - Logs admin user ID who initiated reset
   * - Records timestamp and reason
   * - Notifies user via email
   *
   * @param userId
   *    User to reset password for.
   * @param reason
   *    Reason for forced reset. Required for compliance.
   * @return
   *    Password reset confirmation.
   */
  @action(authz='admin', group+='write')
  forcePasswordReset: function(userId: !string, reason: !string): ResetResult
}
```

## Other Common Annotations

### @deprecated

```c3typ
/**
 * Legacy authentication method using MD5 hashing.
 *
 * @deprecated(
 *   details="Use authenticate() with bcrypt instead. MD5 is cryptographically broken.",
 *   finalVersion="8.0"
 * )
 *
 * Security Warning:
 * - MD5 is vulnerable to collision attacks
 * - Not suitable for password hashing
 * - Removed in version 8.0
 *
 * Migration:
 * 1. Update to authenticate() method
 * 2. Rehash passwords using bcrypt
 * 3. Update client code before 8.0 release
 *
 * @see authenticate
 */
@deprecated(details="Use authenticate() with bcrypt", finalVersion="8.0")
authenticateMD5: function(username: !string, password: !string): Session
```

### Combined Annotations

```c3typ
/**
 * High-security audit log storage.
 *
 * Combines storage optimization with strict access control.
 * All accesses logged to separate immutable audit trail.
 *
 * Storage Configuration:
 * - Time-series datastore for append-only writes
 * - Partitioned by organization for data isolation
 * - Ordered by timestamp for chronological queries
 * - Compact storage for high-volume logging
 * - System type protected from user modification
 *
 * Access Control:
 * - Read requires 'auditor' or 'admin' role
 * - Write restricted to platform security services
 * - No deletion allowed (compliance requirement)
 *
 * @see SecurityEvent
 * @see ComplianceReport
 */
@db(
  datastore="timeseries",
  partitionKeyField='organizationId',
  persistenceOrder='timestamp',
  compactType=true,
  systemType=true
)
entity type SecurityAuditLog {
  /**
   * Queries audit logs for compliance reporting.
   * Read-only operation. Rate limited: 50 queries/hour.
   * Query scope limited to authorized organizations.
   *
   * @param spec
   *    Time range and filter options.
   * @return
   *    Matching audit log entries.
   */
  @action(authz='auditor', group+='read')
  query: function(spec: AuditQuerySpec): AuditQueryResult
}
```
