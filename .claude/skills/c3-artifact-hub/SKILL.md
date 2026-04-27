---
name: c3-artifact-hub
description: |
  Work with the C3 AI ArtifactHub for managing build artifacts, package versions, and cross-cluster promotion. Use when the agent needs to: (1) Register or retrieve artifacts, (2) Promote artifacts between hubs (upstream/downstream), (3) Export/import artifacts for air-gap deployments, (4) Manage artifact expiration and retention, (5) Query available artifact versions, (6) Understand artifact kinds (ROOT_SOURCE, LEGACY_PKG, NPM, Conda, etc.).
metadata:
  group:
    - custom
  tags:
    - studio
---

# C3 AI ArtifactHub

ArtifactHub is a **microservice** that manages build artifacts across C3 clusters in a hub-and-spoke model. It stores versioned artifacts (packages, conda, npm, notebooks, etc.) and supports cross-cluster promotion and air-gap deployments.

> **Note:** `ArtifactHub` mixes `Microservice.Proxy` and is available in the `platform` package. It can be used by any application to query their ArtifactHub.

## Quick Reference

| Operation             | Code                                                                  |
| --------------------- | --------------------------------------------------------------------- |
| Get artifact by ID    | `ArtifactHub.artifactForId(artifactId)`                               |
| Get specific version  | `ArtifactHub.artifactForVersion(name, version)`                       |
| List artifact names   | `ArtifactHub.availableArtifacts(spec)`                                |
| List versions         | `ArtifactHub.availableVersions(spec)`                                 |
| Best version per name | `ArtifactHub.bestVersions(spec)`                                      |
| Register artifacts    | `ArtifactHub.registerArtifacts(artifacts)`                            |
| Delete artifacts      | `ArtifactHub.deleteArtifacts(spec, force)`                            |
| Export for air-gap    | `ArtifactHub.exportArtifacts(spec, expiresAt, keepForever)`           |
| Import from zip       | `ArtifactHub.importArtifacts(exportLocation, deleteExportZip)`        |
| Promote upstream      | `ArtifactHub.registerArtifactsUpstream(spec, targetHub)`              |
| Validate dependencies | `ArtifactHub.validateArtifactDependencies(artifacts, validationSpec)` |
| Pull from upstream    | `ArtifactHub.importUpstreamArtifacts(spec)`                           |

## Core Types

### ArtifactHub.Artifact

Represents a versioned artifact with dependency metadata:

| Field                   | Type                                | Description                                                                     |
| ----------------------- | ----------------------------------- | ------------------------------------------------------------------------------- |
| `id`                    | `!string`                           | UUID (in 8.10+: `Str.safeId(name + "~" + [kind + "~"] + version)`)              |
| `name`                  | `string`                            | Artifact name (usually package name)                                            |
| `semanticVersion`       | `SemanticVersion`                   | Artifact version                                                                |
| `kind`                  | `string`                            | Artifact kind (including but limited to `ArtifactKind` values)                  |
| `content`               | `ArtifactHub.Artifact.Content`      | Metadata about the actual artifact content (ex: contentLength, contentLocation) |
| `dependencies`          | `map<string, SemanticVersionRange>` | Declared dependency ranges                                                      |
| `resolvedDependencies`  | `map<string, SemanticVersion>`      | Exact resolved versions                                                         |
| `backwardsCompatibleTo` | `SemanticVersion`                   | Earliest compatible version                                                     |
| `parent`                | `ArtifactHub.Artifact`              | Parent artifact (for hierarchies)                                               |
| `children`              | `[ArtifactHub.Artifact]`            | Child artifacts                                                                 |
| `expiresAt`             | `datetime`                          | Expiration date                                                                 |
| `keepForever`           | `boolean`                           | Prevent expiration                                                              |
| `active`                | `boolean`                           | Whether artifact is being used                                                  |
| `data`                  | `string`                            | Miscellaneous metadata (JSON)                                                   |

**Member methods:**

- `dataMap()` — parse `data` field as `map<string, string>`
- `register()` — register this artifact in ArtifactHub
- `registerBatch(artifacts)` — bulk register artifacts (static)

### ArtifactHub.ArtifactKind (enum)

| Kind                          | Description                        |
| ----------------------------- | ---------------------------------- |
| `ROOT_SOURCE`                 | Single C3 package source           |
| `LEGACY_PKG`                  | C3 package with dependencies       |
| `CONDA_PKG`                   | Conda repository artifact          |
| `PY_PACKAGE_INDEX_PKG`        | Python package index artifact      |
| `PY_PACKAGE_INDEX_SIMPLE`     | Python package index listing       |
| `NPM_PKG`                     | NPM repository artifact            |
| `NPM_PKG_METADATA`            | NPM package metadata               |
| `CONFIGURED_MICROSERVICE_PKG` | Microservice package configuration |
| `NOTEBOOK`                    | Jupyter notebook                   |
| `APPLICATION_CARD`            | App package card                   |
| `PLUGIN_CARD`                 | Plugin/dependency card             |
| `QUICKSTART_CARD`             | Instructional card                 |
| `RESOURCE`                    | Supporting document                |
| `DOC_SITE`                    | Documentation site                 |
| `EXPORT`                      | Set by `exportArtifacts`           |

## Querying Artifacts

### List Available Artifacts

```javascript
// List all artifact names. Example: List all artifact names with version 1.2 in them
var names = ArtifactHub.availableArtifacts(
  ArtifactHub.EvaluateSpec.make({
    filter: Filter.contains('semanticVersion', '1.2'),
  })
);

// List artifact kinds. Example: List all artifact kinds with version 1.2 in them
var kinds = ArtifactHub.availableArtifactKinds(
  ArtifactHub.EvaluateSpec.make({
    filter: Filter.contains('semanticVersion', '1.2'),
  })
);
```

### Get Specific Artifacts

```javascript
// By ID (UUID; in 8.10+: Str.safeId(name + "~" + (kind != null ? kind + "~" : "") + semanticVersion))
var artifact = ArtifactHub.artifactForId(artifactId);

// By name and version
var artifact = ArtifactHub.artifactForVersion('myPkg', '1.2.3');

// Best version matching commit SHAs
var version = ArtifactHub.bestVersion(['abc123', 'def456'], Filter.eq('kind', 'LEGACY_PKG'));
```

### List Versions

```javascript
// All versions of a package (returns full artifact metadata).
var artifacts = ArtifactHub.availableVersions(
  ArtifactHub.FetchSpec.make({
    filter: Filter.eq('name', 'myPkg'),
    order: 'descending(sortableSemanticVersion)',
    limit: 10,
  })
);

// Best (highest) version per artifact name
var best = ArtifactHub.bestVersions(
  ArtifactHub.FetchSpec.make({
    filter: Filter.eq('kind', 'LEGACY_PKG'),
  })
);
```

### Dependency Validation

```javascript
// Validate artifact dependencies exist
ArtifactHub.validateArtifactDependencies(
  artifacts,
  ArtifactHub.Artifact.DependencyValidationSpec.make({
    scope: 'LOCAL',
    validationLevel: 'NAME_AND_VERSION',
  })
);
```

#### DependencyValidationSpec

| Field             | Type                                        | Default                         | Description       |
| ----------------- | ------------------------------------------- | ------------------------------- | ----------------- |
| `scope`           | `enum('INPUT', 'LOCAL', 'UPSTREAM', 'ALL')` | `'INPUT'`                       | Where to check    |
| `validationLevel` | `enum('NAME', 'NAME_AND_VERSION')`          | `'NAME_AND_VERSION'`            | Strictness        |
| `validationKinds` | `[string]`                                  | `['LEGACY_PKG', 'ROOT_SOURCE']` | Kinds to validate |

## Registering Artifacts

```javascript
// Register a single artifact (metadata only)
var artifact = ArtifactHub.Artifact.make({
  name: 'myNotebook',
  semanticVersion: '1.2.3',
  kind: 'NOTEBOOK',
  content: ArtifactHub.Artifact.Content.make({ name: 'myNotebook-1.2.3.c3nb' }),
}).register();
// IMPORTANT: register() only stores metadata. You must write the content separately:
// artifact.content.writeStream(notebookStream);

// Bulk register
ArtifactHub.Artifact.registerBatch([artifact1, artifact2]);
```

## Registering an Upstream ArtifactHub

Before promoting or pulling artifacts across clusters, you must register the upstream ArtifactHub using `ArtifactHubProxy`:

```javascript
// Register a default upstream artifacthub that this hub can push to / pull from. Ensure that your artifacthubservice has access to this app. Once registered, you can call `registerArtifactsUpstream` or `importUpstreamArtifacts`.
ArtifactHubProxy.inst().setServiceAppId(
  'cluster-env-artifacthubservice',
  'https://mycluster.com/env/artifacthubservice/'
);

// A named upstream artifacthub allows you to specify specific destinations for pushing upstream. Once registered, you can call `registerArtifactsUpstream` with the targetHub parameter to specify which upstream hub to push to.
ArtifactHubProxy.forName('prod-hub').setServiceAppId('prod-hub-id', 'https://mycluster.com/prod/artifacthubservice/');
```

## Cross-Cluster Promotion

### Push Upstream (Dev → Staging → Prod)

```javascript
// Promote artifacts matching filter to upstream hub. Will validate that the artifacts will be valid in the upstream ArtifactHub.

ArtifactHub.registerArtifactsUpstream(
  ArtifactHub.FetchSpec.make({
    filter: Filter.eq('name', 'myPkg'),
  }),
  'prod-hub' // target upstream ArtifactHub
);

// With expiration
ArtifactHub.registerArtifactsUpstream(
  ArtifactHub.FetchSpec.make({
    filter: Filter.intersects('name', ['pkg1', 'pkg2']),
  }),
  'prod-hub',
  DateTime.now().plusDays(90), // expiration
  false // keepForever
);

// Promote only independently deployable artifacts. No validation will be run on this promotion.
ArtifactHub.registerDeployableArtifactsUpstream(
  ArtifactHub.FetchSpec.make({
    filter: Filter.intersects('name', ['pkg1', 'pkg2']),
  }),
  'prod-hub',
  expiration,
  keepForever
);
```

### Pull from Upstream

```javascript
// Pull matching artifacts from default upstream hub
var imported = ArtifactHub.importUpstreamArtifacts(
  ArtifactHub.FetchSpec.make({
    filter: Filter.eq('name', 'myPkg'),
  })
);
```

## Air-Gap Export/Import

For clusters without network access to upstream hubs:

```javascript
// Export: bundle artifacts + content into a zip. The exportArtifact describes the metadata and location of the zip file.
var exportArtifact = ArtifactHub.exportArtifacts(
  ArtifactHub.FetchSpec.make({
    filter: Filter.eq('name', 'myPkg'),
  }),
  DateTime.now().plusDays(365), // expiresAt
  false // keepForever
);

// The exportArtifact.content.contentLocation has the location of the zip file. Download the zip from the blob storage and transfer to the air-gapped cluster.

// Import it into ArtifactHub so that the metadata is available.
var imported = ArtifactHub.importArtifacts(
  '/path/to/export.zip',
  true // deleteExportZip after import
);

// Check if hub is in air-gap mode
ArtifactHub.pullThroughCachingDisabled();
```

## Artifact Expiration

```javascript
// Update expiration for matching artifacts
ArtifactHub.updateExpiration(
  ArtifactHub.FetchSpec.make({
    filter: Filter.eq('name', 'myPkg'),
  }),
  DateTime.now().plusDays(90), // new expiration
  false // keepForever
);

// Keep artifacts forever (no expiration)
ArtifactHub.updateExpiration(spec, null, true);

// Delete artifacts
ArtifactHub.deleteArtifacts(spec, true); // force=true for immediate delete
```

## Spec Types

### ArtifactHub.FetchSpec

Extends `FetchSpec` with ArtifactHub-specific fields:

| Field             | Type                                | Default | Description             |
| ----------------- | ----------------------------------- | ------- | ----------------------- |
| `filter`          | `Filter`                            | —       | Standard fetch filter   |
| `include`         | `string`                            | —       | Fields to include       |
| `limit`           | `int`                               | `2000`  | Max results             |
| `offset`          | `int`                               | `0`     | Pagination offset       |
| `order`           | `string`                            | —       | Sort order              |
| `clientVersion`   | `string`                            | —       | Client version hint     |
| `doNotGoUpstream` | `boolean`                           | —       | Prevent upstream lookup |
| `ranges`          | `map<string, SemanticVersionRange>` | —       | Version range filter    |

## Metrics

```javascript
// Fetch artifact hub metrics (for UI dashboards)
ArtifactHub.fetchArtifactMetrics();
```

## Best Practices

- Use `ArtifactHub.FetchSpec` with `filter` and `limit` for efficient queries
- Set `doNotGoUpstream: true` when you only need local artifacts
- Use `keepForever: true` for production-critical artifacts
- Use `validateArtifactDependencies` before promotion to ensure completeness
- Use `exportArtifacts`/`importArtifacts` for air-gapped clusters, not manual file copy

## Common Anti-Patterns

1. **No expiration policy** — artifacts accumulate; set `expiresAt` or `keepForever`
2. **Hardcoding artifact IDs** — use `bestVersions()` or `availableVersions()` with filters
3. **Ignoring `doNotGoUpstream`** — unnecessary upstream calls slow queries; set when local-only
4. **Deleting without `force`** — non-force delete only marks for cleanup, may not free space immediately
