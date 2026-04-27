# OAuth Token Management (Server Flow)

Configure token durations, handle token refresh, and manage the lifecycle of tokens **issued by the C3 AI Platform** (server flow).

> **Note:** This document covers management of tokens that C3 *issues*. For managing tokens that C3 *obtains from OAuth providers*, see the Client Flow section in the main SKILL.md — use `OAuth.Credentials.refresh()` and `OAuth.Credentials.revoke()` for those tokens.

## Overview

OAuth tokens issued by C3 have configurable lifetimes. Proper management ensures security while maintaining application usability.

## Default Token Durations

| Token Type | Default Duration |
|------------|------------------|
| Access Token | 2 hours |
| Refresh Token | 365 days |
| Authorization Code | 10 minutes |

## Configure Token Durations

### Access Token Duration

```javascript
var config = OAuth.Application.Config.inst().getConfig();
config.setConfigValue("accessTokenDuration", "24h");
```

### Refresh Token Duration

```javascript
var config = OAuth.Application.Config.inst().getConfig();
config.setConfigValue("refreshTokenDuration", "30d");
```

### Authorization Code Duration

```javascript
var config = OAuth.Application.Config.inst().getConfig();
config.setConfigValue("authorizationCodeDuration", "15m");
```

### All Durations at Once

```javascript
var config = OAuth.Application.Config.inst().getConfig();
config.setConfigValue("accessTokenDuration", "8h");
config.setConfigValue("refreshTokenDuration", "90d");
config.setConfigValue("authorizationCodeDuration", "10m");
```

## Duration Format

| Format | Example | Description |
|--------|---------|-------------|
| Minutes | `30m` | 30 minutes |
| Hours | `8h` | 8 hours |
| Days | `30d` | 30 days |
| Combination | `1d12h` | 1 day 12 hours |

## Refresh Token Flow

### Enable Refresh Token Reissuance

Use this when you want every refresh to rotate the refresh token (limits replay risk at the cost of more state management on the client).

```javascript
var config = OAuth.Application.Config.inst().getConfig();
config.setConfigValue("reissueRefreshToken", true);
```

### Request New Access Token

```javascript
var urlParams = UrlQuery.make().withStringParameters({
    grant_type: "refresh_token",
    client_id: "<client_id>",
    refresh_token: "<refresh_token>"
});

var request = HttpRequest.make({method: "POST"})
    .withBodyString(urlParams.encode());

var response = OAuth.token(request);
var tokenData = JSON.parse(response.json());

var newAccessToken = tokenData.access_token;
var newRefreshToken = tokenData.refresh_token;
```

> **Client flow alternative:** When refreshing tokens from an OAuth provider, you may also use `credentials.refresh()` on an `OAuth.Credentials` instance instead of constructing HTTP requests manually.

## Token Revocation

### Revoke Access Token

```javascript
var request = HttpRequest.make({method: "POST"})
    .withBodyString("token=" + accessToken + "&token_type_hint=access");

OAuth.revoke(request);
```

### Revoke via HTTP

```bash
curl -X POST "https://<app-url>/oauth/revoke" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -H "Authorization: Basic <base64_credentials>" \
  -d "token=<access_token>&token_type_hint=access"
```

## JWT Token Structure

Access tokens are JWTs with the following claims:

| Claim | Description                       |
|-------|-----------------------------------|
| `app` | Application name                  |
| `oauthappid` | OAuth application ID              |
| `firstname` | User first name                   |
| `lastname` | User last name                    |
| `kind` | Token type (`OAuth.Token.Access`) |
| `iss` | Issuer (`c3.ai`)                  |
| `groups` | Assigned groups                   |
| `c3groups` | C3-specific groups                |
| `idp` | Identity provider                 |
| `idpuserid` | User ID from IDP                  |
| `exp` | Expiration timestamp              |
| `email` | User email                        |

### Decode JWT Token

```javascript
function decodeJWT(token) {
    var parts = token.split('.');
    // Base64.decodeString(value, charset, failIfInvalid, for)
    var payload = Base64.decodeString(parts[1], "UTF-8", false, "jwt");
    return JSON.parse(payload);
}

var claims = decodeJWT(accessToken);
claims.exp;
claims.groups;
claims.email;
```

## Token Validation

### Check Token Expiration

```javascript
function isTokenExpired(token) {
    var claims = decodeJWT(token);
    var expiration = claims.exp;
    var now = Date.now();
    return now >= expiration;
}
```

### Validate Token Format

```javascript
function isValidJWT(token) {
    var parts = token.split('.');
    return parts.length === 3;
}
```

#### C3 checks
- `OAuth.token(request)` validates grant parameters and returns token data.
- `OAuth.Application.Config.inst().getConfig().configValue(<path>, false)` inspects current durations.
- `OAuth.Token.Access.fetch()` lets you verify issued tokens server-side.

## Configuration Retrieval

### Get Current Configuration

```javascript
var config = OAuth.Application.Config.inst().getConfig();

// configValue(path, failIfMissing) - use false to return null if not set
var accessDuration = config.configValue("accessTokenDuration", false);
var refreshDuration = config.configValue("refreshTokenDuration", false);
var codeDuration = config.configValue("authorizationCodeDuration", false);
var reissue = config.configValue("reissueRefreshToken", false);
```

## Configuration Override Levels

```javascript
var config = OAuth.Application.Config.inst().getConfig();
config.setConfigValue("accessTokenDuration", "4h", ConfigOverride.CLUSTER);
config.setConfigValue("accessTokenDuration", "8h", ConfigOverride.ENV);
config.setConfigValue("accessTokenDuration", "24h", ConfigOverride.APP);
```

## Client Secret Management

### Rotate Client Secret

```javascript
var app = OAuth.Application.forId("my-app");
app.revokeSecret();
var newCredentials = app.generateSecret();
```

### Revoke Client Secret

```javascript
var app = OAuth.Application.forId("my-app");
app.revokeSecret();
```

## Best Practices

### Token Duration Guidelines

| Use Case | Access Token | Refresh Token |
|----------|-------------|---------------|
| Web Application | 1-4 hours | 7-30 days |
| Mobile App | 1-8 hours | 30-90 days |
| Backend Service | 1-24 hours | N/A (use client credentials) |
| CI/CD Pipeline | 1-4 hours | N/A |

### Security Recommendations

1. **Minimize access token lifetime** - Shorter durations reduce exposure from stolen tokens
2. **Rotate refresh tokens** - Enable `reissueRefreshToken` for better security
3. **Revoke on logout** - Always revoke tokens when users sign out
4. **Use appropriate scopes** - Request minimum required permissions

## Troubleshooting

### Token Expired

```javascript
if (isTokenExpired(accessToken)) {
    if (refreshToken) {
        accessToken = refreshAccessToken(refreshToken);
    } else {
        accessToken = getNewToken(clientId, clientSecret);
    }
}
```

### Invalid Refresh Token

```javascript
try {
    var response = OAuth.token(refreshRequest);
} catch (e) {
    accessToken = getNewToken(clientId, clientSecret);
}
```

## Related Topics

- [Client Credentials Flow](oauth-client-credentials.md) - Token generation (server flow)
- [Authorization Code Flow](oauth-authorization-code.md) - Refresh token usage (server flow)
- [OAuth Troubleshooting](oauth-troubleshooting.md) - Token-related issues
