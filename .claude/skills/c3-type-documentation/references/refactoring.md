# Refactoring Playbooks and Common Fixes

Step-by-step guides for common Type refactoring scenarios and documentation improvements.

## Table of Contents

- [Rename a Property](#rename-a-property)
- [Split a Type](#split-a-type)
- [Make a Relationship Optional](#make-a-relationship-optional)
- [Add Normalized Search Fields](#add-normalized-search-fields)
- [Fix Common Documentation Errors](#fix-common-documentation-errors)
- [Add Indexes for Performance](#add-indexes-for-performance)

## Rename a Property

**Goal**: Rename a property without breaking existing code (non-breaking path)

### Steps

1. **Add the new property**

```c3typ
/**
 * User account information.
 */
entity type User {
  /**
   * User's email address.
   * @deprecated(details="Use emailAddress instead", finalVersion="8.0")
   */
  email: string

  /**
   * User's email address as entered. Preserve original casing for display.
   * Use {@link #emailLower} for lookups and matching.
   */
  emailAddress: string
}
```

2. **Backfill from old property**

```python
# Migration script
def migrate_email_to_emailAddress():
    users = c3.User.fetch({"filter": "emailAddress == null"}).objs
    for user in users:
        user = user.withField("emailAddress", user.email)
        user.merge()
```

3. **Update all callers**

```typescript
// OLD
const email = user.email;

// NEW
const email = user.emailAddress;
```

4. **Deprecate the old property**

```c3typ
/**
 * User's email address.
 * @deprecated(details="Use emailAddress instead", finalVersion="8.0")
 */
email: string
```

5. **Remove old property in later version**

- After version 8.0, remove `email` field entirely
- Update documentation to remove deprecation notices

### Documentation Updates

**During transition period:**

```c3typ
/**
 * User account information.
 *
 * **Note**: {@link #email} field deprecated in favor of {@link #emailAddress}.
 * Code should migrate to {@link #emailAddress} before version 8.0.
 */
```

**After removal:**

```c3typ
/**
 * User account information.
 *
 * Email storage migrated from 'email' to 'emailAddress' in version 7.5.
 */
```

## Split a Type

**Goal**: Split a large Type into parent and child Types

### Example Scenario

Split `User` Type with embedded address into `User` + `Address`

### Steps

1. **Create the new child Type**

```c3typ
/**
 * Physical address information.
 */
entity type Address {
  /**
   * Street address line 1.
   */
  street1: string

  /**
   * Street address line 2 (optional).
   */
  street2: string

  /**
   * City name.
   */
  city: string

  /**
   * State or province code.
   */
  state: string

  /**
   * Postal code.
   */
  postalCode: string

  /**
   * Country code (ISO 3166-1 alpha-2).
   */
  country: string
}
```

2. **Update parent Type to reference child**

```c3typ
/**
 * User account information.
 */
entity type User {
  /**
   * User's name.
   */
  name: string

  /**
   * User's email address.
   */
  email: string

  /**
   * User's physical address.
   */
  address: Address

  // OLD FIELDS - deprecated
  /**
   * @deprecated(details="Use address.street1", finalVersion="8.0")
   */
  street1: string

  /**
   * @deprecated(details="Use address.city", finalVersion="8.0")
   */
  city: string
  // ... other deprecated address fields
}
```

3. **Migrate data to child Type**

```python
# Migration script
def migrate_user_addresses():
    users = c3.User.fetch({"filter": "address == null && street1 != null"}).objs
    for user in users:
        address = c3.Address.make({
            "street1": user.street1,
            "street2": user.street2,
            "city": user.city,
            "state": user.state,
            "postalCode": user.postalCode,
            "country": user.country
        }).create()
        user = user.withField("address", address)
        user.merge()
```

4. **Update callers**

```typescript
// OLD
const city = user.city;

// NEW
const city = user.address?.city;
```

5. **Remove deprecated fields in later version**

### Documentation Updates

**During transition:**

```c3typ
/**
 * User account information.
 *
 * **Migration Note**: Address fields moving to {@link Address} Type. Direct address
 * fields (street1, city, etc.) deprecated in favor of {@link #address} reference.
 * Update code to use {@link #address} before version 8.0.
 *
 * @see Address
 */
```

## Make a Relationship Optional

**Goal**: Allow entities to be created without required relationship

### Example Scenario

Allow `Order` creation without immediate `Customer` assignment

### Steps

1. **Remove required constraint**

```c3typ
/**
 * Customer order.
 */
entity type Order {
  /**
   * Order identifier.
   */
  id: string

  /**
   * Customer who placed order. Optional during order creation, must be assigned
   * before order fulfillment.
   */
  customer: Customer  // Changed from: customer: !Customer

  /**
   * Order status.
   * - draft: Being created, no customer assigned yet
   * - pending: Customer assigned, awaiting payment
   * - paid: Payment received
   * - fulfilled: Order completed
   */
  status: string enum('draft', 'pending', 'paid', 'fulfilled')
}
```

2. **Add validation**

```c3typ
/**
 * Validates order can be fulfilled.
 *
 * Checks that customer assigned and payment received before allowing fulfillment.
 *
 * @return
 *    ValidationResult indicating if order ready for fulfillment.
 */
validateForFulfillment: member function(): ValidationResult
```

3. **Update create methods**

```python
def createDraftOrder(items):
    """Create order without customer assignment."""
    return c3.Order.make({
        "status": "draft",
        "items": items,
        "customer": None  # Allowed now
    }).create()

def assignCustomer(orderId, customerId):
    """Assign customer to existing order."""
    order = c3.Order.forId(orderId).get()
    customer = c3.Customer.forId(customerId).get()

    # Validate customer exists
    if not customer:
        raise ValueError("Customer not found")

    # Update order
    order = order.withField("customer", customer)
    order = order.withField("status", "pending")
    return order.merge()
```

4. **Update documentation**

```c3typ
/**
 * Customer order with staged creation support.
 *
 * Orders can be created in 'draft' status without customer assignment, allowing
 * items to be added before customer identification. Customer must be assigned
 * before order transitions to 'pending' status.
 *
 * Creation Flow:
 * 1. Create draft order with items ({@link #createDraftOrder})
 * 2. Assign customer when identified ({@link #assignCustomer})
 * 3. Process payment (transitions to 'paid')
 * 4. Fulfill order (transitions to 'fulfilled')
 *
 * @see Customer
 * @see OrderItem
 */
```

## Add Normalized Search Fields

**Goal**: Add case-insensitive search capability for text fields

### Example Scenario

Enable case-insensitive email and SKU lookups

### Steps

1. **Add normalized fields**

```c3typ
/**
 * Product catalog item.
 */
entity type Product {
  /**
   * Stock-keeping unit as entered. Preserve original casing for display.
   */
  sku: string

  /**
   * Uppercase copy of SKU for case-insensitive search and uniqueness.
   * Indexed for efficient lookup. Automatically synchronized with {@link #sku}.
   */
  skuUpper: string

  /**
   * Product name as entered. Preserve original casing for display.
   */
  name: string

  /**
   * Lowercase copy of name for case-insensitive search.
   * Indexed for efficient prefix matching. Automatically synchronized with {@link #name}.
   */
  nameLower: string
}
```

2. **Add indexes**

```c3typ
/**
 * Product catalog item.
 */
@db(indexes=['skuUpper', 'nameLower'])
entity type Product {
  // ... fields
}
```

3. **Update on write**

```python
def beforeCreate(products):
    """Normalize fields before persistence."""
    result = []
    for product in products:
        product = product.withField("skuUpper", product.sku.upper().strip())
        product = product.withField("nameLower", product.name.lower().strip())
        result.append(product)
    return result

def beforeUpdate(products):
    """Normalize fields before persistence."""
    return beforeCreate(products)
```

4. **Backfill existing data**

```python
def backfill_normalized_fields():
    """One-time migration to populate normalized fields."""
    products = c3.Product.fetch({"filter": "skuUpper == null"}).objs
    for product in products:
        product = product.withField("skuUpper", product.sku.upper().strip())
        product = product.withField("nameLower", product.name.lower().strip())
        product.merge()
```

5. **Update search methods**

```python
def forSKU(sku):
    """Look up product by SKU (case-insensitive)."""
    return c3.Product.fetch({
        "filter": c3.Filter.eq("skuUpper", sku.upper().strip()),
        "limit": 1
    }).objs[0] if sku else None

def searchByName(namePrefix):
    """Search products by name prefix (case-insensitive)."""
    return c3.Product.fetch({
        "filter": c3.Filter.startsWith("nameLower", namePrefix.lower().strip()),
        "order": "ascending(nameLower)"
    }).objs
```

6. **Document the pattern**

```c3typ
/**
 * Product catalog item.
 *
 * Text Field Normalization:
 * - {@link #sku} stored as entered for display
 * - {@link #skuUpper} used for case-insensitive lookup (indexed)
 * - {@link #name} stored as entered for display
 * - {@link #nameLower} used for case-insensitive search (indexed)
 *
 * Search Patterns:
 * - Exact SKU lookup: Use {@link #forSKU} (case-insensitive)
 * - Name prefix search: Use {@link #searchByName} (case-insensitive)
 * - Display: Always use {@link #sku} and {@link #name} (preserves casing)
 */
```

## Fix Common Documentation Errors

### Fix: Literal \n Characters

**Problem**: Multi-line comments with literal `\n` instead of line breaks

```c3typ
/** \n * Type description \n * More details \n */
```

**Fix**: Use actual line breaks

```c3typ
/**
 * Type description
 * More details
 */
```

### Fix: Broken Link Syntax (Dot vs Hash)

**Problem**: Field references using dot notation

```c3typ
/**
 * Value from {@link CloudListResourcesResult.nextMarker} to get more results.
 */
```

**Fix**: Use hash notation

```c3typ
/**
 * Value from {@link CloudListResourcesResult#nextMarker} to get more results.
 */
```

### Fix: Incorrect Plural Links

**Problem**: Plural suffix on link

```c3typ
/**
 * Updates multiple {@link User}s in batch.
 */
```

**Fix**: Use custom display text

```c3typ
/**
 * Updates multiple {@link User Users} in batch.
 */
```

### Fix: Missing Documentation

**Problem**: Undocumented fields

```c3typ
entity type User {
  name: string
  email: string
  status: string
}
```

**Fix**: Add documentation for ALL fields

```c3typ
/**
 * User account information.
 */
entity type User {
  /**
   * User's full name as entered. Preserve original casing for display.
   */
  name: string

  /**
   * User's email address. Use {@link #emailLower} for case-insensitive lookups.
   */
  email: string

  /**
   * Account status indicating availability.
   * - active: Account in good standing
   * - suspended: Temporarily disabled
   * - deleted: Marked for deletion
   */
  status: string enum('active', 'suspended', 'deleted')
}
```

### Fix: Missing Annotation Documentation

**Problem**: Annotations without explanation

```c3typ
@db(datastore="kv", partitionKeyField='run')
entity type ReduceResult {
```

**Fix**: Document annotation purpose

```c3typ
/**
 * Result storage for MapReduce job outputs.
 *
 * Storage Configuration:
 * - Uses key-value datastore for high-performance lookups
 * - Partitioned by {@link MapReduceRun} for efficient cleanup
 * - Enables parallel query across partitions
 */
@db(datastore="kv", partitionKeyField='run')
entity type ReduceResult {
```

## Add Indexes for Performance

**Goal**: Add database indexes to improve query performance

### Identify Index Candidates

Check for these patterns:

- Fields used in `filter` clauses frequently
- Fields used for sorting (`order` clauses)
- Foreign keys used in joins
- Fields used in uniqueness checks

### Add Indexes

```c3typ
/**
 * User account information.
 *
 * Index Strategy:
 * - {@link #emailLower}: Unique index for fast user lookup by email
 * - {@link #status}: Non-unique index for filtering active users
 * - {@link #createdDate}: Non-unique index for date range queries
 * - {@link #organizationId}: Foreign key index for organization member queries
 */
@db(indexes=['emailLower unique', 'status', 'createdDate', 'organizationId'])
entity type User {
  /**
   * Lowercase email for case-insensitive lookup. Indexed unique.
   */
  emailLower: string

  /**
   * Account status. Indexed for filtering.
   */
  status: string enum('active', 'suspended', 'deleted')

  /**
   * Account creation timestamp. Indexed for date range queries.
   */
  createdDate: datetime

  /**
   * User's organization. Foreign key indexed for member queries.
   */
  organizationId: string
}
```

### Document Index Usage

```c3typ
/**
 * Fetches active users in organization.
 *
 * Performance:
 * - Uses {@link User#organizationId} and {@link User#status} indexes
 * - Query latency: <10ms for typical organization (<1000 users)
 * - Scales linearly with organization size
 *
 * @param organizationId
 *    Organization identifier. Required.
 * @return
 *    List of active users in organization. Never null, may be empty.
 */
getActiveUsers: function(organizationId: !string): [User]
```

## Quick Reference: Common Fixes

### Email Fields

```c3typ
/**
 * User's email address as entered. Preserve original casing for display.
 * Use {@link #emailLower} for case-insensitive lookups.
 */
email: string

/**
 * Lowercase copy of email for case-insensitive search and uniqueness.
 * Indexed unique for efficient lookup. Automatically synchronized with {@link #email}.
 */
emailLower: string
```

### Timestamps

```c3typ
/**
 * Creation timestamp in UTC. Immutable after creation.
 */
createdDate: datetime

/**
 * Last modification timestamp in UTC. Updated automatically on every change.
 */
modifiedDate: datetime
```

### IDs

```c3typ
/**
 * Unique identifier. Immutable after creation. Auto-generated if not provided.
 */
id: string
```

### Status Fields

```c3typ
/**
 * Processing status indicating current state.
 * - pending: Waiting to be processed
 * - processing: Currently being processed
 * - completed: Successfully completed
 * - failed: Processing failed, see {@link #error} for details
 */
status: string enum('pending', 'processing', 'completed', 'failed')
```
