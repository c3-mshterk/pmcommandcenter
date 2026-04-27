---
name: c3-cache
description: |
  Work with C3 AI caching system including Cache, Cached mixin, cache invalidation, and LocalDisk cache. Use when the agent needs to: (1) Configure caching on types using @cache annotation, (2) Use the Cached mixin for singleton or per-app cached data, (3) Monitor cache statistics with Cache.histo(), (4) Implement cache invalidation (local, app, env, cluster levels), (5) Use Cache.LocalDisk for persistent disk-based caching, (6) Debug cache issues or optimize cache performance, (7) Configure cache broadcast levels and kinds.
metadata:
  group:
    - common
---

# C3 AI Cache System

C3 provides a multi-level caching system with in-memory caches, the `Cached` mixin for type-level caching, distributed invalidation, and persistent disk caching.

## Quick Reference

| Operation           | Code                         |
| ------------------- | ---------------------------- |
| Get cache histogram | `Cache.histo()`              |
| List caches         | `Cache.list()`               |
| Empty a cache       | `cache.empty()`              |
| Empty all caches    | `Cache.emptyAll()`           |
| Cache hit ratio     | `cache.hitRatio()`           |
| Evict by key        | `cache.evict(key)`           |
| Evict by regex      | `cache.evictKeyMatch(regex)` |
| Find cached data    | `MyType.find()`              |
| Refresh cached type | `MyType.refreshCache()`      |
| Clear cached type   | `MyType.clearCache()`        |
| Disk cache stats    | `Cache.LocalDisk.stats()`    |

## @cache Annotation

Configure caching on types:

```c3typ
@cache(maxSize=1000, ttl='PT1H', ttr='PT5M')
type MyConfig mixes Cached, Singleton {
  // fields
}
```

| Parameter         | Type                       | Description                                       |
| ----------------- | -------------------------- | ------------------------------------------------- |
| `maxSize`         | int                        | Maximum entries                                   |
| `ttl`             | string serialized Duration | Time to live (e.g. `'PT1H'` for 1 hour)           |
| `ttr`             | string serialized Duration | Time to refresh (e.g. `'PT5M'` for 5 min)         |
| `refresh`         | string serialized Period   | Auto-refresh period (e.g. `'P1D'` for daily)      |
| `dependencies`    | [string]                   | Types that invalidate this cache when they change |
| `doNotCacheNulls` | boolean                    | Skip null values                                  |
| `include`         | string                     | Fields to include in cache                        |
| `all`             | boolean                    | Cache all instances                               |
| `softRef`         | boolean                    | Allow GC under memory pressure                    |

## Cached Mixin

The `Cached` mixin provides automatic caching for types. Three implicit patterns:

### Singleton Pattern

```c3typ
type MyConfig mixes Cached, Singleton {
  setting1: string
  setting2: int
}
```

```javascript
var config = MyConfig.inst();
```

### Named Pattern (Keyed Lookup)

`forCacheKey` is the primary lookup method on all `Cached` types. It returns the cached instance for a key, producing it if not yet cached:

```c3typ
type MyAppSetting mixes Cached {
  produce: ~ js-server
}
```

```javascript
var setting = MyAppSetting.forCacheKey('my-key');
```

### Persistable + Cached

Entity types can mix `Cached` for automatic cache refresh on DB changes:

```c3typ
@cache(dependencies=['DependencyType'])
entity type MyCachedEntity mixes Cached {
  // changes to DependencyType auto-invalidate this cache
}
```

### Key Cached Methods

| Method                 | Description                                                     |
| ---------------------- | --------------------------------------------------------------- |
| `forCacheKey(key)`     | **Primary API** — get cached instance by key, producing on miss |
| `find()`               | Get all cached instances (stream)                               |
| `findBy(field, value)` | Find by a field value                                           |
| `findByCacheKey(key)`  | Find by exact cache key                                         |
| `getCached()`          | Get from cache (null if missing, no produce)                    |
| `refreshCache()`       | Force refresh this entry                                        |
| `clearCache()`         | Clear all cache entries (private)                               |
| `produce(key)`         | Produce cache entry on miss (private, override)                 |
| `produceAll()`         | Produce all entries (private, override)                         |

**IMPORTANT**: Never use `@dependency(include)` on `cached` methods - it defeats caching. Use `getMissing({ include: 'fields' })` inside the method instead.

## Cache Monitoring

### Histogram

```javascript
// Full histogram
Cache.histo();

// Grouped by kind
Cache.histo(Cache.Histo.Spec.make({ group: 'kind' }));

// Filter to specific cache (takes an Expr string, e.g. "cache == 'MyType'")
Cache.histo(Cache.Histo.Spec.make({ filter: "cache == 'MyType'" }));

// Print formatted table
Cache.histo().print();
```

### Histogram Spec Options

| Option       | Values                                                             | Description                                    |
| ------------ | ------------------------------------------------------------------ | ---------------------------------------------- |
| `group`      | `cache`, `kind`, `entryClass`, `objectClass`, `path`, `pkg`, `app` | Group entries                                  |
| `filter`     | string (Expr)                                                      | Filter expression (e.g. `"cache == 'MyType'"`) |
| `order`      | string                                                             | Sort field                                     |
| `levels`     | int                                                                | Nesting depth                                  |
| `skipMemory` | boolean                                                            | Skip memory calculation (faster)               |

### Cache Stats

```javascript
var cache = Cache.list().get(0);
cache.hitCount(); // total hits
cache.accessCount(); // total accesses
cache.hitRatio(); // hit/access ratio
cache.size; // current entries
cache.memoryB; // memory bytes
```

## Cache Invalidation

### Levels

| Level     | Scope                    |
| --------- | ------------------------ |
| `APP`     | Current application only |
| `ENV`     | All apps in environment  |
| `CLUSTER` | All apps in cluster      |

### Broadcast Kinds

| Kind   | Description                                      |
| ------ | ------------------------------------------------ |
| `HTTP` | Direct HTTP invalidation (low latency)           |
| `DB`   | Via CacheQueue (reliable, works across restarts) |

### Configuration

```javascript
// Configure broadcast
CacheBroadcastConfig.enable();
CacheBroadcastConfig.setKind('HTTP', ConfigOverride.APP);

// Manual invalidation
cache.evict('key');
cache.evictKeyMatch('prefix.*');
cache.clear();

// Local-only operations (no broadcast)
cache.evictLocalOnly('key');
cache.clearLocalOnly();
cache.emptyLocalOnly();
```

## Cache.LocalDisk

Persistent LRU disk cache stored under `/usr/local/share/c3/cache/{name}/`:

```javascript
// Get or create a disk cache
var diskCache = Cache.LocalDisk.forName('myCache');

// Store data (binary)
diskCache.put('filePath', binaryContent);

// Retrieve
var content = diskCache.get('filePath');

// Check existence
diskCache.contains('filePath');

// Remove
diskCache.remove('filePath');

// Stats
diskCache.stats(); // totalSizeMb, entryCount, hitRatio, etc.

// Cleanup old entries
diskCache.cleanup(false); // force: boolean
```

### LocalDisk Configuration

```c3typ
type Cache.LocalDisk.Config {
  maxSizeMb:            int = 500
  maxAgeDays:           double = 30.0
  cleanupIntervalMins:  int = 60
  doNotTouchOnRead:     boolean
  disabled:             boolean
}
```

## Best Practices

- Use `Cached` mixin for configuration and reference data that rarely changes
- Set appropriate `ttl` and `maxSize` to prevent memory issues
- Use `dependencies` to auto-invalidate when source data changes
- Monitor cache hit ratios to validate caching effectiveness
- Use `Cache.LocalDisk` for large objects that survive restarts
- Never use `@dependency(include)` on cached methods - use `getMissing()` inside instead
- Use `evictKeyMatch(regex)` for pattern-based invalidation

## Common Anti-Patterns

1. **@dependency on cached methods** - bypasses cache, issues DB query every access
2. **No TTL on volatile data** - stale data served indefinitely
3. **Caching too aggressively** - memory pressure, GC pauses
4. **Not monitoring** - use `Cache.histo()` regularly to check memory and hit rates
5. **Ignoring broadcast config** - cache inconsistency across nodes

## Detailed Reference

- For invalidation architecture, see [references/invalidation.md](references/invalidation.md)
