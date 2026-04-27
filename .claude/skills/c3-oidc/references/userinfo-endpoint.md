# OIDC UserInfo Endpoint

Guide for fetching additional user claims from the OIDC UserInfo endpoint in C3 AI Platform.

## Overview

If an ID token doesn't contain all required claims, you can fetch additional user claims from an OIDC provider's UserInfo endpoint.

**Important:** The UserInfo endpoint requires Authorization Code flow because it needs an access token.

## When to Use UserInfo

- ID token doesn't include groups (some IdPs have token size limits)
- Need additional profile fields not in the ID token
- IdP uses non-standard claim names

## Claim Precedence

When both ID tokens and UserInfo contain the same claims:

| Claim Type | Precedence |
|------------|------------|
| User ID | ID token (UserInfo as fallback) |
| Profile fields (name, email) | UserInfo when not empty |
| Groups | UserInfo when not empty |

## Enable UserInfo Fetching

```javascript
// 1. Ensure userInfoEndPoint is set (auto-set if imported from discovery URL)
var config = OidcIdpConfig.forId(hostname);

// If not auto-set:
config.setConfigValue("userInfoEndPoint", "https://idp.example.com/userinfo", ConfigOverride.APP);

// 2. Enable UserInfo fetching
config.setConfigValue("fetchUserInfo", true, ConfigOverride.APP);
```

## Custom Claim Names

If your IdP uses non-standard claim names:

```javascript
var claimNames = Oidc.UserInfo.ClaimNames.make({
  givenName: "first_name",     // IdP's "first_name" → C3's "givenName"
  familyName: "last_name",     // IdP's "last_name" → C3's "familyName"
  groups: "roles"              // IdP's "roles" → C3's "groups"
});

config.setConfigValue("userInfoClaimNames", claimNames, ConfigOverride.APP);
```

### Available Claim Mappings

| C3 Field | Default OIDC Claim |
|----------|-------------------|
| `givenName` | `given_name` |
| `familyName` | `family_name` |
| `email` | `email` |
| `name` | `name` |
| `groups` | `groups` |

## Group Delimiter

If groups come as a comma-separated string instead of an array:

```javascript
config.setConfigValue("idpGroupClaimDelimiter", ",", ConfigOverride.APP);
```

**Example:** `"groups": "admin,developer"` becomes `["admin", "developer"]`

## Complete Example

```javascript
var hostname = "myapp.c3.ai";
var config = OidcIdpConfig.forId(hostname);

// Enable UserInfo fetching
config.setConfigValue("fetchUserInfo", true, ConfigOverride.APP);

// Map custom claim names (if needed)
var claimNames = Oidc.UserInfo.ClaimNames.make({
  givenName: "first_name",
  familyName: "last_name",
  groups: "team_roles"
});
config.setConfigValue("userInfoClaimNames", claimNames, ConfigOverride.APP);

// Parse groups from comma-separated string (if needed)
config.setConfigValue("idpGroupClaimDelimiter", ",", ConfigOverride.APP);
```

## Troubleshooting

### UserInfo not fetching
- Is `fetchUserInfo` set to `true`?
- Is Authorization Code flow enabled?
- Is `userInfoEndPoint` configured?

### Claims not appearing
- Check claim precedence (ID token may take priority)
- Verify custom claim name mappings

### Groups not parsing
- Check if groups come as string vs array
- Set `idpGroupClaimDelimiter` if string

## Performance Note

UserInfo adds one HTTP request per authentication (~50-200ms). Enable only if ID token lacks necessary claims.

## Related Types

- `Oidc.UserInfo.ClaimNames` - Custom claim mappings
- `OidcIdpConfig` - IdP configuration
- `ConfigOverride` - Configuration levels
