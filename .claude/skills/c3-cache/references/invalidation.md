# Cache Invalidation Reference

## Architecture

Cache invalidation in C3 works at multiple levels to keep distributed caches consistent.

### Invalidation Flow

```
Data Change → Cache.Invalidator → Broadcast → Remote Nodes
                                      │
                  ┌───────────────────┼────────────────────┐
                  ▼                   ▼                    ▼
            APP level           ENV level           CLUSTER level
         (same app only)    (all apps in env)   (all apps in cluster)
```

### Invalidator Types

| Type | Mechanism | Use Case |
|------|-----------|----------|
| `Cache.Invalidator.Http` | Direct HTTP calls | Low latency, same-cluster |
| `Cache.Invalidator.Db` | Via CacheQueue | Reliable, survives restarts |

Cache invalidation uses `nativeCache` and `rawJsonNativeCache` cache kinds internally to distinguish the cache format during invalidation broadcasts.

### CacheMessage

```javascript
CacheMessage.createMessage(
  'MyType',           // typ
  'APP',              // level
  'evictLocal',       // action
  'nativeCache',      // cache kind (nativeCache or rawJsonNativeCache)
  'key-123',          // key
  'admin@c3.ai'       // user
);
```

### Data Change Types

| Type | Description |
|------|-------------|
| `OBJ_CREATED` | Object was created |
| `OBJ_UPDATED` | Object was updated |
| `OBJ_REMOVED` | Object was removed |
| `COLLECTION_UPSERTED` | Collection was upserted |
| `COLLECTION_CLEARED` | Collection was cleared |
| `COLLECTION_DATA_CHANGED` | Collection data changed |
| `AT_CACHE` | Direct cache operation |

## CacheBroadcastConfig

Type (mixes `Config`) controlling broadcast behavior:

```javascript
// Enable broadcast
CacheBroadcastConfig.enable();

// Set broadcast kind (requires ConfigOverride)
CacheBroadcastConfig.setKind('HTTP', 'APP');

// Disable broadcast
CacheBroadcastConfig.disable();

// Reset to defaults
CacheBroadcastConfig.reset();
```

## CacheQueue

The `CacheQueue` is an internal invalidation queue for processing cache events. This is an internal mechanism -- do not call directly.

## Automatic Invalidation

When a `Persistable` type mixes `Cached` with `@cache(dependencies=['SomeType'])`:

1. Any create/update/remove on `SomeType` triggers invalidation
2. `Cache.Invalidator` broadcasts the invalidation event based on `CacheBroadcastConfig`
3. Remote nodes evict or refresh their local cache entries
4. Types that declare `SomeType` in their `@cache(dependencies)` are also invalidated

## Monitoring Invalidation

```javascript
// Cache queue report
CacheQueue.report();

// Check queue stats
CacheQueue.count();

// Check for queue errors
CacheQueue.errors();
```
