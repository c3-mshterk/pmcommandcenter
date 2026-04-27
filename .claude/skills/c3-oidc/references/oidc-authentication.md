# OIDC Configuration Reference

Detailed configuration options for OpenID Connect authentication in C3 AI Platform.

## Overview

OpenID Connect (OIDC) is an authentication protocol built on OAuth 2.0. It allows users to log into C3 applications using their identity provider (Okta, Azure AD, etc.) credentials.

## Authentication Flows

### Authorization Code Flow (Recommended)
- More secure, two-step process
- Authorization code exchanged for tokens server-side
- Requires client secret
- Supports token refresh

### Implicit Flow
- Simpler but less secure
- Token returned directly to browser
- Use only when Authorization Code flow isn't possible

## Core Configuration

### Import Configuration from Discovery URL

Most identity providers publish a discovery document with all OIDC endpoints:

```javascript
var hostname = "<your-app-domain>";  // e.g., "myapp.c3.ai"
var discoveryEndPoint = "<idp-discovery-url>";  // e.g., "https://idp.example.com/.well-known/openid-configuration"
var redirectUri = "https://" + hostname + "/oidc/login";

var client = OidcIdpClient.make({
  clientId: "<your-client-id>",
  redirectUri: redirectUri
});

var config = OidcIdpConfig.importFromDiscoveryUrl(
  hostname,
  discoveryEndPoint,
  client,
  "form_post"
);
```

### Essential Configuration Values

```javascript
// Trust the application hostname
config.setConfigValue("trustedApplicationHosts", Array.of(hostname), ConfigOverride.APP);

// Auto-create users on first login
config.setConfigValue("jitUserCreation", true, ConfigOverride.APP);

// OAuth scopes to request
config.setConfigValue("scopes", Array.of("openid", "email", "profile"), ConfigOverride.APP);

// For Authorization Code flow:
config.setConfigValue("flowKind", OidcAuthFlowKind.AUTHORIZATION_CODE, ConfigOverride.APP);
config.setSecretValue("clientSecret", "<your-client-secret>", ConfigOverride.APP);

// Token validation (for cluster-level or multi-tenant setups)
config.setConfigValue("issuer", "<your-idp-issuer-url>", ConfigOverride.CLUSTER);
config.setConfigValue("audiences", Array.of("<your-client-id>"), ConfigOverride.CLUSTER);
```

### Issuer and Audiences

These settings validate tokens to ensure they're from the expected identity provider:

- **issuer**: The expected issuer URL (e.g., `https://login.microsoftonline.com/<tenant-id>/v2.0`). Tokens with a different `iss` claim are rejected.
- **audiences**: Array of valid audience values (usually your client ID). Tokens must have an `aud` claim matching one of these values.

These are typically set at `ConfigOverride.CLUSTER` level for multi-tenant or federated setups.

## Group-to-Role Mapping

### Standard Mapping

Map identity provider groups to C3 roles:

```javascript
UserGroup.forId("<C3-Role>").addIdpGroupForIdp(
  OidcIdpConfig.forId("<hostname>"),
  "<idp-group-name>"
);
```

**Example:**
```javascript
UserGroup.forId("C3.Developer").addIdpGroupForIdp(
  OidcIdpConfig.forId("myapp.c3.ai"),
  "Engineering-Team"
);
```

### IdP as Source of Truth

When your identity provider manages all role assignments:

1. **Create matching groups in IdP** using this naming convention:
   ```
   clusterId/environment/application/roleName
   ```
   
   **Example:** `prod-mycluster/prod/myapp/C3.Developer`
   
   - **clusterId**: Find with `Cluster.inst()` in C3 Console
   - **environment/application**: Derive from your appId by replacing `-` with `/`
     - appId `prod-mycluster-prod-myapp` → `prod-mycluster/prod/myapp`

2. **Configure IdP to send groups** in the token:
   - For web login: Groups in `id_token`
   - For API access: Groups in `access_token`

3. **Example decoded token:**
   ```json
   {
     "sub": "user123",
     "name": "Jane Developer",
     "email": "jane@example.com",
     "groups": [
       "prod-mycluster/prod/myapp/C3.Developer",
       "Other-Group-Ignored"
     ]
   }
   ```
   
   C3 recognizes `prod-mycluster/prod/myapp/C3.Developer` as a valid role.
   `Other-Group-Ignored` is ignored because there's no matching C3 role.

### Non-Standard Group Names

If your IdP uses different naming (e.g., Active Directory sync):

```javascript
// Map a non-standard group name to a C3 role
UserGroup.forId("C3.Developer").addIdpGroupForIdp(
  OidcIdpConfig.forId("myapp.c3.ai"),
  "APP-C3AI-Developers-Prod"  // The actual group name in your IdP
);
```

### Remove a Group Mapping

```javascript
UserGroup.forId("C3.Developer").removeIdpGroupForIdp(
  OidcIdpConfig.forId("myapp.c3.ai"),
  "Engineering-Team"
);
```

## Custom Claim Names {#custom-fields-on-oidcidtoken}

Some identity providers use non-standard claim names. C3 supports custom mappings:

### Custom Groups Claim

If your IdP sends groups under a different claim name (e.g., `team_groups` instead of `groups`):

```javascript
OidcIdpConfig.forId(hostname).withClaimNames(
  OidcIdToken.ClaimNames.make().withGroups("team_groups")
).setConfig();
```

**Note:** `team_groups` is just an example - use whatever claim name your IdP actually sends. Check your token's payload to find the actual claim name.

**Important:** Only group claims are supported for role mapping. A separate `roles` claim cannot be configured.

## Configuration Reference

| Config Field | Type | Description |
|-------------|------|-------------|
| `trustedApplicationHosts` | String[] | Hostnames to trust for redirects |
| `jitUserCreation` | Boolean | Create user on first login |
| `scopes` | String[] | OAuth scopes to request |
| `flowKind` | OidcAuthFlowKind | IMPLICIT or AUTHORIZATION_CODE |
| `clientSecret` | String (secret) | Client secret for auth code flow |
| `defaultGroupId` | String | Default role for new users |
| `userIdFormat` | String | How to format user ID (e.g., "EMAIL") |
| `fetchUserInfo` | Boolean | Fetch additional claims from UserInfo endpoint |
| `idpGroupClaimDelimiter` | String | Delimiter if groups are a string (e.g., ",") |
| `directLogin` | Boolean | Allow direct API login with access token |
| `issuer` | String | Expected issuer URL for token validation |
| `audiences` | String[] | Valid audience values (usually client IDs) |

## Configuration Levels

Use `ConfigOverride` to set configuration at the right scope:

- `ConfigOverride.CLUSTER` - Applies to entire cluster
- `ConfigOverride.ENV` - Applies to specific environment
- `ConfigOverride.APP` - Applies to specific application (most common)

```javascript
config.setConfigValue("jitUserCreation", true, ConfigOverride.APP);
```

## Remove OIDC Configuration

To completely remove OIDC configuration for an app:

```javascript
OidcIdpConfig.make(appUrlId).clearConfigAndSecretAllOverrides();
```

## Verify Configuration

### Check Current Config

```javascript
var config = OidcIdpConfig.forId(hostname);
config.trustedApplicationHosts;  // Should include your domain
config.scopes;                   // Should include "openid"
config.flowKind;                 // AUTHORIZATION_CODE or IMPLICIT
```

### Check User After Login

```javascript
var user = User.myUser();
user.id;           // User ID
user.idpGroups;    // Groups received from IdP
user.c3Groups;     // Groups assigned directly in C3
user.groups;       // All active groups (combined)
```

### Check Group Mappings

```javascript
var group = UserGroup.forId("C3.Developer");
group.idpGroupMap;  // Shows all IdP group mappings for this role
```

## Best Practices

1. **Use Authorization Code flow** - More secure than implicit
2. **Limit scopes** - Only request what you need
3. **Test in incognito** - Avoids cached credential issues
4. **Log out after role changes** - C3 syncs roles on authentication
5. **Use ConfigOverride.APP** - Most configuration should be app-specific
6. **Be explicit with mappings** - Don't auto-map privileged roles like ClusterAdmin
