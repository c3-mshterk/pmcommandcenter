# Okta OIDC Integration

Step-by-step guide for setting up single sign-on between Okta and C3 AI Platform.

## Prerequisites

Before you begin, ensure you have:

1. **C3.ClusterAdmin role** - Required for all cluster-level configuration
2. **Okta admin access** - To create and configure the OIDC application
3. **Registered domain** - Your app URL domain must already be registered with C3 Operations (e.g., `myapp.c3.ai`). You cannot use a placeholder or made-up domain.
4. **Whitelisted URL** - The domain must be whitelisted by Operations before proceeding

## Step-by-Step Setup

### Step 1: Verify Domain is Registered and Whitelisted

**This must be done BEFORE any other steps.**

Contact C3 Operations to:
1. Register your domain (e.g., `myapp.c3.ai`)
2. Whitelist the domain for C3 Console access

You cannot proceed until the domain is ready. Using an unregistered domain will fail.

### Step 2: Create OIDC Application in Okta

1. Log into Okta admin portal (e.g., https://c3dev-admin.okta.com/)
2. Navigate to **Applications** → **Create App Integration**
3. Select **OIDC - OpenID Connect** as sign-in method
4. Select **Web Application** as application type
5. Click **Next**

**General Settings:**
- Application name: Enter a descriptive name
- Grant type: Select appropriate grant type (Authorization Code recommended)
- Sign-in redirect URI: `https://<your-domain>/oidc/login`

**Assignments:**
- Limit access to specific groups
- Add the groups that should have access

**Sign On Tab (after creation):**
- Edit OpenID Connect ID Token settings
- Add groups claim:
  - Claim name: `groups`
  - Filter: Matches regex `.*` (or filter to specific groups)

6. Copy these values for later:
   - **Client ID**
   - **Client Secret**
   - **Discovery URL**: `https://<your-okta-domain>/.well-known/openid-configuration`

### Step 3: Create AppUrl in C3

Run in C3 Console (requires ClusterAdmin):

```javascript
// Create the AppUrl
AppUrl.make("<your-domain>")
  .withEnv("<environment>")
  .withApp("<application>")
  .upsert();

// Set authentication type to OIDC
AppUrl.setConfigValue("authenticationKind", AuthenticationKind.OIDC);
```

**Example:**
```javascript
AppUrl.make("myapp.c3.ai").withEnv("prod").withApp("myapp").upsert();
```

### Step 4: Import OIDC Configuration

Run in C3 Console (requires ClusterAdmin):

```javascript
var hostname = "<your-domain>";  // e.g., "myapp.c3.ai"
var discoveryEndPoint = "https://<your-okta-domain>/.well-known/openid-configuration";
var redirectUri = "https://" + hostname + "/oidc/login";

// Create OIDC client
var client = OidcIdpClient.make({
  clientId: "<client-id-from-step-2>",
  redirectUri: redirectUri
});

// Import configuration from Okta discovery endpoint
var config = OidcIdpConfig.importFromDiscoveryUrl(
  hostname,
  discoveryEndPoint,
  client,
  "form_post"
);

// Configure essential settings
config.setConfigValue("jitUserCreation", true);  // Create users on first login
config.setConfigValue("userIdFormat", "EMAIL");
config.setConfigValue("trustedApplicationHosts", Array.of(hostname), ConfigOverride.APP);

// Optional: Enable IdP writeback to allow C3 to manage user groups in Okta
// config.setConfigValue("idpWriteback", true, ConfigOverride.APP);

// For Authorization Code flow (recommended):
config.setConfigValue("flowKind", OidcAuthFlowKind.AUTHORIZATION_CODE);
config.setConfigValue("scopes", Array.of("openid", "email", "profile", "groups"));
config.setSecretValue("clientSecret", "<client-secret-from-step-2>");
```

### Step 5: Map Okta Groups to C3 Roles

Map your Okta groups to C3 UserGroups (roles):

```javascript
// Map an Okta group to a C3 role
UserGroup.forId("<C3-Role>").addIdpGroupForIdp(
  OidcIdpConfig.forId("<your-domain>"),
  "<okta-group-name>"
);
```

**Example:**
```javascript
// Map "App-Developers" Okta group to C3.Developer role
UserGroup.forId("C3.Developer").addIdpGroupForIdp(
  OidcIdpConfig.forId("myapp.c3.ai"),
  "App-Developers"
);

// Map "App-Admins" Okta group to C3.AppAdmin role
UserGroup.forId("C3.AppAdmin").addIdpGroupForIdp(
  OidcIdpConfig.forId("myapp.c3.ai"),
  "App-Admins"
);
```

**Note:** Be careful with ClusterAdmin mapping. Only map groups to `C3.ClusterAdmin` if you explicitly intend to give those users full cluster access.

### Step 6: Test the Configuration

1. Open an **incognito browser window**
2. Navigate to your app URL (e.g., `https://myapp.c3.ai`)
3. You should be redirected to Okta login
4. Log in with your Okta credentials
5. You should be redirected back to C3

**Verify your user in C3 Console:**
```javascript
var user = User.myUser();
user.id;        // Your user ID
user.idpGroups; // Groups received from Okta
user.groups;    // Your C3 roles
```

## Troubleshooting

### Redirect loop after login
- Verify `trustedApplicationHosts` includes your exact domain
- Check that the redirect URI in Okta matches exactly

### Groups not appearing in C3
- Verify Okta is configured to send groups claim
- Check groups claim filter in Okta isn't too restrictive
- Run `User.myUser().idpGroups` to see what groups were received

### User has wrong roles
- Check your group mappings with `UserGroup.forId("<role>").idpGroupMap`
- Ensure user is in the correct Okta groups
- Log out and log back in (role changes require re-authentication)

## Non-Standard Group Names

If your organization uses non-standard group naming (e.g., Active Directory sync), you can map any group name:

```javascript
// Map a non-standard group name to a C3 role
UserGroup.forId("MyApp.Viewer").addIdpGroupForIdp(
  OidcIdpConfig.forId("myapp.c3.ai"),
  "APP-C3AI-Viewers-Production"  // The actual group name in Okta/AD
);
```

## Best Practices

1. **Use Authorization Code flow** - More secure than implicit flow
2. **Filter groups in Okta** - Okta has a 100 group limit per token
3. **Log users out after role changes** - C3 syncs roles on login
4. **Test in incognito** - Avoids cached credentials confusion
5. **Don't auto-map ClusterAdmin** - Only explicit, intentional mappings

## Related Types

- `OidcIdpConfig` - OIDC configuration
- `OidcIdpClient` - OIDC client settings
- `UserGroup` - C3 role management
- `AppUrl` - Application URL configuration
- `ConfigOverride` - Configuration levels (CLUSTER, ENV, APP)
