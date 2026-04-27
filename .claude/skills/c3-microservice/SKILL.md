---
name: c3-microservice
description: |
  Build and deploy C3 AI microservices for cross-app communication using Microservice.Iface, Microservice.Proxy, and Microservice.Service. Use when the agent needs to: (1) Define a microservice interface, (2) Implement a microservice server, (3) Configure a microservice client proxy, (4) Deploy microservices across apps, (5) Handle cross-app authentication and access control, (6) Transfer content/files between microservice apps, (7) Configure microservice retries and RPC.
metadata:
  group:
    - custom
---

# C3 AI Microservices

C3 microservices enable cross-app communication with a clean interface/proxy/service pattern. Define an interface, implement the server, and call through a proxy - with automatic auth, retries, and serialization.

> **Note:** All `Microservice.*` types (`Microservice.Iface`, `Microservice.Service`, `Microservice.Proxy`, etc.) are defined in the **platform** package, which is included by default to any C3 package.

## Quick Reference

| Operation       | Code                                                              |
| --------------- | ----------------------------------------------------------------- |
| Allow access    | `MyService.allowAccess('client-app-id', 'client-app-public-key')` |
| Set service app | `MyProxy.setServiceAppId('service-app-id', 'service-app-url')`    |
| Call service    | `MyProxy.myMethod(args)`                                          |
| Deploy service  | `myDeployment.deploy()` (no args; `@beta`)                        |
| List configs    | `Microservice.Config.listConfigs().collect()`                     |

## Architecture

```
Interface Package (shared)
┌──────────────────────────┐
│ MyIface                  │
│ (mixes Microservice.Iface│
│  + shared entity types)  │
│                          │
│ MyProxy type definition  │
│ (mixes Microservice.Proxy│
│  + MyIface)              │
└──────────────────────────┘
        │                │
        ▼                ▼
Client Package      Service Package
┌──────────────┐   ┌──────────────┐
│ depends on   │   │ MyService    │
│ Interface    │   │ (your impl)  │
│ Package      │   │              │
│              │   │ mixes        │
│ Calls        │   │ Microservice │
│ MyProxy.*()  │   │ .Service     │
│              │   │ + MyIface    │
└──────────────┘   └──────────────┘
        │                 ▲
        └──── RPC ────────┘
```

## Quick Start

### 1. Define the Interface

Shared between client and service apps:

```c3typ
type MyIface mixes Microservice.Iface {
  processData: function(input: !json): json
  getStatus:   function(): string
}
```

Create a config type and a proxy that binds to it:

```c3typ
type MyProxy.Config mixes Microservice.Config
```

```c3typ
type MyProxy mixes Microservice.Proxy<MyProxy.Config>, MyIface {
  // Methods from MyIface are inherited — no need to redeclare them
}
```

### 2. Implement the Service

In the service app:

```c3typ
type MyService mixes Microservice.Service, MyIface {
  processData: ~ js-server
  getStatus:   ~ js-server
}
```

```javascript
function processData(input) {
  // Process and return result
  return { result: 'processed', data: transform(input) };
}

function getStatus() {
  return 'healthy';
}
```

### 3. Add the interface package as a dependency to the client package

```json
{
  "dependencies": {
    "interface-package-name": "version"
  }
}
```

### 4. Grant Access and Connect

```javascript
// On the service app: allow the client app
// The second argument, client app's public key, is optional when client and service apps are on the same cluster
MyService.allowAccess('client-app-id', 'client-app-public-key');

// On the client app: point to the service app
// The second argument, serviceAppUrl, is optional when client and service apps are on the same cluster
MyProxy.setServiceAppId('service-app-id', 'service-app-url');

// Now call the service
var result = MyProxy.processData({ key: 'value' });
var status = MyProxy.getStatus();
```

## Microservice.Config

```c3typ
type Microservice.Config mixes Config, Named {
  serviceAppId:      string serialized AppId
  serviceAppUrl:     string serialized AppUrl
  serviceTypeName:   string
  serviceRetrySpec:  Microservice.RetrySpec
  actionRetrySpecs:  map<string, Microservice.RetrySpec>
}
```

### Configuration File

Create `config/<Microservice.Config>/default.json` (e.g., `config/MyProxy.Config/default.json`):

```json
{
  "serviceRetrySpec": {
    "maxRetries": 3,
    "initialSleepMillis": 1000,
    "maxSleepMillis": 30000,
    "exponent": 2.0
  }
}
```

> **Note**: `serviceAppId` is deployment-specific and should be set at runtime via `setServiceAppId()` or `ConfigOverride`, not hardcoded in the config file.

## Access Control

When `allowAccess` is called, the platform automatically assigns a role to the client derived from the service type name by removing the "Service" suffix (i.e., `Str.removeSuffix(type().name(), "Service")`). For example, if the service is named `MyCoolService`, the client role would be `MyCool`. This role must be defined on the service side with permissions to call all service APIs available to clients. Ensure the service app defines this role with appropriate action group permissions.

```javascript
// Allow a client app to call the service (member function)
MyService.allowAccess('client-app-id');

// Revoke access
MyService.revokeAccess('client-app-id');
```

## Content Transfer

For large data transfer between apps:

```c3typ
type MyContent mixes Microservice.Content {
  // contentLanguage field controls strategy: STREAM, MULTI_PART, PRESIGNED, SHARED (default)
}
```

Implement `Microservice.Content.Iface` on your service interface to support content operations (`updateContentMetadata`, `contentFor`).

### File Transfer

File transfer methods (`uploadFile`, `downloadFile`) are **private member** functions on `Microservice.Proxy.File` — they are called internally by the platform for content transfer, not invoked directly by user code. Use `Microservice.Content` for cross-app data transfer instead.

## Microservice Deployment

> **Note:** `Microservice.Deployment` is marked `@beta` and may change in future releases.

```javascript
// Deploy a new microservice (member function, no args)
Microservice.Deployment.make({
  name: 'my-service',
  envName: 'prod',
  appName: 'myapp',
  rootPkg: 'myPkg',
}).deploy();
```

## Entity Bridging

For sharing entity data between apps.

1. Create a type definition in the interface package with the public facing entity fields.
2. Mix that type into a type that mixes `Microservice.Entity` in the service implementation package

**interface package** (defines the client-side shape — does not need to mix `Iface`):

```c3typ
type MyProxy.MyType {
  name:  string
  value: int
}
```

**service implementation package** (entity lives here):

```c3typ
entity type MyService.MyServiceType mixes MyProxy.MyType, Microservice.Entity {
  fieldThatIsInternalToService: string
}
```

## Retry Configuration

```c3typ
type Microservice.RetrySpec mixes ExponentialBackoff, RetrySpec {
  statusCodesToRetry:   [int]
  errorRegexesToRetry:  [string]
}
```

Inherits exponential backoff fields from `ExponentialBackoff` (`baseMillis`, `exponent` = 2.0, `maxSleepMillis`, `jitter` = FULL) and retry fields from `RetrySpec` (`maxRetries` = 2, `initialSleepMillis` = 20). `statusCodesToRetry` and `errorRegexesToRetry` let you control which HTTP errors or exception messages trigger retries.

## Best Practices

- Keep the `Iface` type minimal - only expose needed methods
- Use `Microservice.RetrySpec` for resilience against transient failures
- Always call `allowAccess` before clients connect
- Use `Microservice.Content` for large payloads instead of inline data
- Store config in `config/<Microservice.Config>/` for environment-specific settings
- Create a concrete `Config` subtype per proxy (e.g., `MyProxy.Config mixes Microservice.Config`)
- For cluster-level microservices, consider setting Microservice.Config at the environment or cluster level so that individual apps do not each need a separate `allowAccess` call
- **Testing limitation**: C3 does not support running tests for packages other than the main package, which makes it difficult to test microservice code directly from within C3. Use integration-level tests where both service and proxy apps are provisioned

## Common Anti-Patterns

1. **Direct app-to-app calls** - use the microservice pattern for proper auth and retries
2. **Large payloads in RPC** - use Content transfer strategies
3. **No retry config** - transient failures are common in distributed systems
4. **Hardcoded service app IDs** - use config files for environment flexibility
5. **Missing access grants** - `allowAccess` must be called on the service side
