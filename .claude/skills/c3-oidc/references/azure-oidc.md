# Microsoft Entra ID (Azure AD) OIDC Integration

Step-by-step guide for setting up single sign-on between Microsoft Entra ID and C3 AI Platform.

## Prerequisites

Before you begin, ensure you have:

1. **C3.ClusterAdmin role** - Required for cluster-level configuration
2. **Microsoft Entra ID access** - Permissions to create app registrations
3. **Registered domain** - Your app URL domain must already be registered with C3 Operations
4. **Whitelisted URL** - The domain must be whitelisted by Operations before proceeding

## Step-by-Step Setup

### Step 1: Register Application in Microsoft Entra ID

1. Sign in to [Microsoft Entra admin center](https://entra.microsoft.com)
2. Navigate to **Identity** → **Applications** → **App registrations**
3. Select **New registration**
4. Configure:
   - **Name**: Enter a descriptive name
   - **Supported account types**: Choose based on your organization
   - **Redirect URI**: Select **Web** and enter `https://<your-domain>/oidc/login`
5. Click **Register**
6. Copy the **Application (client) ID**
7. Click **Endpoints** and copy the **OpenID Connect metadata document** URL

### Step 2: Configure Client Secret

For Authorization Code flow (recommended):

1. Go to **Certificates & secrets**
2. Click **New client secret**
3. Add description and choose expiration
4. Click **Add**
5. **Copy the secret value immediately** (it won't be shown again)

### Step 3: Configure Group Claims

**Required to receive user groups in the token:**

1. Go to **Token configuration**
2. Click **Add groups claim**
3. Select group types (typically **Security groups**)
4. Under **ID token**, select **sAMAccountName** or **Group ID**
5. Click **Add**

**In the Application Manifest:**

1. Go to **Manifest**
2. Find `groupMembershipClaims` and set it:
```json
"groupMembershipClaims": "SecurityGroup"
```

### Step 4: Configure API Permissions

1. Go to **API permissions**
2. Click **Add a permission**
3. Select **Microsoft Graph** → **Delegated permissions**
4. Add these permissions:
   - `openid` - Sign users in
   - `email` - View email address
   - `profile` - View basic profile
   - `User.Read` - Read user profile
5. If user is in many groups (200+), Azure returns a link instead of groups. Add:
   - `GroupMember.Read.All` - Required to fetch groups via separate API call
6. Click **Grant admin consent** if required

**Note on Azure scopes:** Unlike Okta, Azure uses `Group.Read.All` scope. Include it in your C3 scopes config.

### Step 5: Create AppUrl in C3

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

### Step 6: Import OIDC Configuration in C3

Run in C3 Console (requires ClusterAdmin):

```javascript
var hostname = "<your-domain>";
var tenantId = "<your-azure-tenant-id>";
var discoveryEndPoint = "https://login.microsoftonline.com/" + tenantId + "/v2.0/.well-known/openid-configuration";
var redirectUri = "https://" + hostname + "/oidc/login";

// Create OIDC client
var client = OidcIdpClient.make({
  clientId: "<application-client-id>",
  redirectUri: redirectUri
});

// Import configuration from Azure discovery endpoint
var config = OidcIdpConfig.importFromDiscoveryUrl(
  hostname,
  discoveryEndPoint,
  client,
  "form_post",
  true,
  ConfigOverride.APP
);

// Configure essential settings
OidcIdpConfig.forId(hostname).setConfigValue(
  "trustedApplicationHosts",
  Array.of(hostname),
  ConfigOverride.APP
);

OidcIdpConfig.forId(hostname).setConfigValue(
  "jitUserCreation",
  true,
  ConfigOverride.APP
);

OidcIdpConfig.forId(hostname).setConfigValue(
  "scopes",
  Array.of("openid", "email", "profile", "Group.Read.All"),
  ConfigOverride.APP
);

// For Authorization Code flow (recommended):
OidcIdpConfig.forId(hostname).setConfigValue(
  "flowKind",
  OidcAuthFlowKind.AUTHORIZATION_CODE,
  ConfigOverride.APP
);

OidcIdpConfig.forId(hostname).setSecretValue(
  "clientSecret",
  "<your-client-secret>",
  ConfigOverride.APP
);
```

### Step 7: Map Azure AD Groups to C3 Roles

```javascript
// Map an Azure AD group to a C3 role
UserGroup.forId("<C3-Role>").addIdpGroupForIdp(
  OidcIdpConfig.forId("<your-domain>"),
  "<azure-group-name-or-id>"
);
```

**Example:**
```javascript
// Map by group display name
UserGroup.forId("C3.Developer").addIdpGroupForIdp(
  OidcIdpConfig.forId("myapp.c3.ai"),
  "C3-Developers"
);

// Or map by group object ID (more reliable)
UserGroup.forId("C3.Developer").addIdpGroupForIdp(
  OidcIdpConfig.forId("myapp.c3.ai"),
  "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
);
```

**Note:** Be deliberate about role mappings. Only map groups to `C3.ClusterAdmin` if you explicitly intend those users to have full cluster access.

### Step 8: Test the Configuration

1. Open an **incognito browser window**
2. Navigate to your app URL
3. You should be redirected to Microsoft login
4. Log in with your Azure AD credentials
5. You should be redirected back to C3

**Verify in C3 Console:**
```javascript
var user = User.myUser();
user.idpGroups;  // Groups from Azure AD
user.groups;     // Your C3 roles
```

## Common Issues

### Group claims not appearing
- Verify `groupMembershipClaims` is set in the manifest
- Check Token Configuration has groups claim enabled
- If user is in >200 groups, Azure returns a link instead - add `GroupMember.Read.All` permission

### Premium license required error
- Group assignment to enterprise apps requires Azure AD Premium
- Alternative: Use group claims instead of app role assignments

### Groups showing as GUIDs instead of names
- In Token Configuration, select **sAMAccountName** or **cloud_displayname** instead of **Group ID**
- Or use the GUID directly in your group mappings

## Best Practices

1. **Use group object IDs** - More reliable than display names if groups get renamed
2. **Enable fetchUserInfo** - For additional claims not in the token
3. **Test with a non-admin user** - Ensure regular users can authenticate
4. **Don't auto-map ClusterAdmin** - Only explicit, intentional mappings

## Related Types

- `OidcIdpConfig` - OIDC configuration
- `OidcIdpClient` - OIDC client settings
- `UserGroup` - C3 role management
- `AppUrl` - Application URL configuration
- `ConfigOverride` - Configuration levels
- `OidcAuthFlowKind` - IMPLICIT or AUTHORIZATION_CODE
