---
name: c3-oauth
description: Configure OAuth 2.0 for C3 applications. Covers two distinct flows — the **server flow** (C3 as an OAuth authorization server issuing tokens to clients) and the **client flow** (C3 as an OAuth client obtaining tokens from external providers). Use this skill for third-party integrations, service-account API access, user login flows, or connecting to external OAuth 2.0 services.
metadata:
  group:
    - custom
---

# C3 OAuth 2.0 Authorization Skill

The C3 AI Platform supports two distinct OAuth 2.0 roles. Understanding which role your use case requires is critical:

|                     | OAuth Server Flow                                                                   | OAuth Client Flow                                                       |
| ------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **C3's role**       | Authorization server — _issues_ tokens                                              | OAuth client — _acquires_ tokens                                        |
| **Use case**        | External apps calling C3 APIs                                                       | C3 code calling external APIs (GitHub, Azure AD, etc.)                  |
| **Key types**       | `OAuth.Application`, `OAuth.Application.Config`, `OAuth.authorize`/`token`/`revoke` | `OAuth.AuthorizationServer`, `OAuth.Request.Token`, `OAuth.Credentials` |
| **Token issued by** | C3 AI Platform                                                                      | External OAuth 2.0 provider                                             |
| **Reference**       | [Server flow references](#server-flow-reference-documentation)                      | [Client flow references](#client-flow-reference-documentation)          |

## Common Questions This Skill Answers

### Server flow (C3 issues tokens)

- How do I list OAuth applications?
- How do I refresh/regenerate/rotate my client secret?
- How do I create/register an OAuth client?
- How do I revoke an OAuth token?
- How do I get an access token using client credentials?
- How do I configure token duration?

### Client flow (C3 acquires tokens from external providers)

- How do I connect to an external OAuth 2.0 provider?
- How do I configure an OAuth.AuthorizationServer?
- How do I obtain an access token from an external service?
- How do I refresh or revoke tokens from an external provider?
- How do I use the authorization code flow with PKCE to connect to an external service?
- How do I use OAuth.Credentials and OAuth.Request.Token?

---

## Server Flow (C3 as Authorization Server)

Use the server flow when **external applications need to authenticate with C3** and obtain tokens that grant access to C3 APIs. In this flow, the C3 AI Platform is the authorization server.

### Quick Start — Server Flow

```javascript
var oAuthApp = OAuth.Application.make({
  name: 'my-oauth-client',
  redirectUri: 'https://myapp.example.com/oauth/callback',
  homePageUrl: 'https://myapp.example.com',
});

// Grant only the groups the app needs for its use case
var groups = ['C3.Developer'];
var credentials = oAuthApp.register(groups);

var clientId = credentials.clientId;
var clientSecret = credentials.clientSecret;

// Client credentials must be Base64-encoded in the Authorization header
var authHeader = Base64.encodeString(clientId + ':' + clientSecret, 'UTF-8');
var request = HttpRequest.make({ method: 'POST' })
  .withHeader('Authorization', 'Basic ' + authHeader)
  .withHeader('Content-Type', 'application/x-www-form-urlencoded')
  .withBodyString('grant_type=client_credentials');
var response = OAuth.token(request);
var token = JSON.parse(response.json()).access_token;
```

> **Client flow alternative:** The code above shows raw HTTP requests against C3's built-in OAuth server. If you are obtaining tokens from an _external_ OAuth 2.0 provider, use the [client flow API](#client-flow-c3-as-oauth-client) — `OAuth.AuthorizationServer` and `OAuth.Credentials` handle token requests, refresh, and revocation automatically without manual HTTP construction.

### Server Flow Common Tasks

#### 1. Configure Token Duration

Token durations control how long credentials remain valid. Adjust these based on your security requirements:

- **Short-lived access tokens** (e.g., 1-2h) reduce risk if tokens are leaked
- **Longer refresh tokens** (e.g., 30-90d) improve user experience for long-running apps

| Config Field                | Default | Description                             |
| --------------------------- | ------- | --------------------------------------- |
| `accessTokenDuration`       | 2h      | How long access tokens are valid        |
| `refreshTokenDuration`      | 365d    | How long refresh tokens are valid       |
| `authorizationCodeDuration` | 10m     | How long auth codes are valid           |
| `reissueRefreshToken`       | false   | Issue new refresh token on each refresh |

```javascript
var config = OAuth.Application.Config.inst().getConfig();
config.setConfigValue('accessTokenDuration', '24h');
config.setConfigValue('refreshTokenDuration', '30d');
config.setConfigValue('authorizationCodeDuration', '15m');
config.setConfigValue('reissueRefreshToken', true);
```

#### 2. Revoke Access Token

```javascript
var authHeader = Base64.encodeString(clientId + ':' + clientSecret, 'UTF-8');
var request = HttpRequest.make({ method: 'POST' })
  .withHeader('Authorization', 'Basic ' + authHeader)
  .withHeader('Content-Type', 'application/x-www-form-urlencoded')
  .withBodyString('token=' + accessToken + '&token_type_hint=access_token');
OAuth.revoke(request);
```

> **Client flow alternative:** To revoke a token from an external provider, use `credentials.revoke()` on an `OAuth.Credentials` instance.

#### 3. Refresh Access Token

```javascript
var authHeader = Base64.encodeString(clientId + ':' + clientSecret, 'UTF-8');
var request = HttpRequest.make({ method: 'POST' })
  .withHeader('Authorization', 'Basic ' + authHeader)
  .withHeader('Content-Type', 'application/x-www-form-urlencoded')
  .withBodyString('grant_type=refresh_token&refresh_token=' + refreshToken);
var response = OAuth.token(request);
var newAccessToken = JSON.parse(response.json()).access_token;
```

> **Client flow alternative:** To refresh a token from an external provider, use `credentials.refresh()` on an `OAuth.Credentials` instance.

#### 4. Use Token in API Request

```bash
curl -X GET "https://<cluster>/<env>/<app>/api/8/User/myUser" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json"
```

#### 5. List All OAuth Applications

```javascript
var allApps = OAuth.Application.fetch();
allApps.objs.map(function (a) {
  return { name: a.name, redirectUri: a.redirectUri };
});
```

#### 6. Regenerate Client Secret

```javascript
var app = OAuth.Application.forId('<app_id>');
app.revokeSecret();
var newCredentials = app.generateSecret();
```

> **Note:** `forId` expects the OAuth.Application id, not the name. To find an app by name, use `OAuth.Application.fetch({filter: "name == 'my-oauth-client'"})`.

#### 7. Deregister OAuth Application

```javascript
var app = OAuth.Application.forId('<app_id>');
app.deregister();
```

### Server Flow Troubleshooting

| Problem                     | Likely Cause                                           | Solution                                                   |
| --------------------------- | ------------------------------------------------------ | ---------------------------------------------------------- |
| `invalid_client` error      | Wrong client_id/secret or missing Authorization header | Verify credentials; ensure Base64-encoded in header        |
| `invalid_grant` error       | Auth code expired or already used                      | Auth codes are one-time use; default expires in 10 minutes |
| Token expires too quickly   | Default access token is 2 hours                        | Increase `accessTokenDuration` in config                   |
| `unauthorized_client` error | App missing required groups                            | Re-register app with correct permission groups             |

### Server Flow Diagnostic Commands

```javascript
// Check if app exists and its configuration
var apps = OAuth.Application.fetch({ filter: "name == 'my-app'" });
apps.count; // Should be 1 if app exists

// Check current token duration settings
var config = OAuth.Application.Config.inst().getConfig();
config.configValue('accessTokenDuration', false);
config.configValue('refreshTokenDuration', false);

// Test token request and inspect response
var authHeader = Base64.encodeString(clientId + ':' + clientSecret, 'UTF-8');
var request = HttpRequest.make({ method: 'POST' })
  .withHeader('Authorization', 'Basic ' + authHeader)
  .withHeader('Content-Type', 'application/x-www-form-urlencoded')
  .withBodyString('grant_type=client_credentials');
var response = OAuth.token(request);
response.statusCode; // 200 = success
response.json(); // Full response for debugging
```

### OAuth.Application Fields

| Field         | Type   | Description                   |
| ------------- | ------ | ----------------------------- |
| `name`        | String | Unique application identifier |
| `redirectUri` | String | OAuth callback URL            |
| `homePageUrl` | String | Application home page         |
| `description` | String | Application description       |

### Server Flow OAuth Endpoints

| Endpoint           | Method | Description                |
| ------------------ | ------ | -------------------------- |
| `/oauth/authorize` | GET    | Authorization code request |
| `/oauth/token`     | POST   | Token generation           |
| `/oauth/revoke`    | POST   | Token revocation           |

---

## Client Flow (C3 as OAuth Client)

Use the client flow when **C3 application code needs to call external services** that require OAuth 2.0 tokens (e.g., GitHub, Azure AD, Salesforce). In this flow, the C3 AI Platform is the OAuth client and the external service is the authorization server.

The client flow uses three key types:

- **`OAuth.AuthorizationServer`** — represents the external OAuth 2.0 provider and its endpoints.
- **`OAuth.Request.Token`** — the token request payload sent to the provider.
- **`OAuth.Credentials`** — holds the obtained access token and refresh token, and provides `refresh()` and `revoke()` methods.

### Quick Start — Client Flow (Client Credentials)

```javascript
// 1. Configure the external authorization server.
var server = OAuth.AuthorizationServer.importFromDiscoveryUrl(
  'My External Provider',
  'https://provider.example.com/.well-known/oauth-authorization-server'
);

// 2. Build the token request.
var tokenRequest = OAuth.Request.Token.make({
  clientId: '<client-id>',
  clientSecret: '<client-secret>',
  grantType: 'client_credentials',
  scope: '<provider-specific-scopes>',
});

// 3. Obtain credentials from the external provider.
var credentials = server.token('my-credential', tokenRequest);

// 4. Use the access token to call the external API.
var accessToken = credentials.accessToken();
```

### Configuring an OAuth.AuthorizationServer

#### From explicit endpoints

```javascript
var server = OAuth.AuthorizationServer.importFromEndpoints(
  'Example Provider',
  'https://example.com/oauth/access_token', // tokenEndpoint (required)
  'https://example.com/oauth/authorize', // authorizationEndpoint (for auth code flow)
  'https://example.com/oauth/revoke' // revocationEndpoint (optional)
);
```

#### From a discovery URL (RFC 8414)

```javascript
var server = OAuth.AuthorizationServer.importFromDiscoveryUrl(
  'Example Provider',
  'https://example.com/.well-known/oauth-authorization-server'
);
```

#### Retrieving a configured server

```javascript
var server = OAuth.AuthorizationServer.forName('Example Provider');

// Pass true to throw if not found instead of returning null.
var server = OAuth.AuthorizationServer.forName('Example Provider', true);
```

#### Editing a configured server

```javascript
OAuth.AuthorizationServer.forName('Example Provider')
  .withRevocationEndpoint('https://example.com/oauth/revoke')
  .setConfig(ConfigOverride.APP);
```

### OAuth.Request.Token Fields

| Field                         | Description                                                                                                            |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `clientId`                    | OAuth client identifier issued by the provider.                                                                        |
| `clientSecret`                | OAuth client secret (stored as a secret value).                                                                        |
| `grantType`                   | Grant type: `client_credentials`, `authorization_code`, or `refresh_token`.                                            |
| `scope`                       | Space-separated list of requested scopes.                                                                              |
| `code`                        | Authorization code (authorization code flow only).                                                                     |
| `redirectUri`                 | Redirect URI registered with the provider (authorization code flow only).                                              |
| `codeVerifier`                | PKCE code verifier (authorization code flow with PKCE only).                                                           |
| `doNotUseAuthorizationHeader` | When `false` (default), credentials are sent via HTTP Basic. Set `true` only if the provider cannot accept HTTP Basic. |

### Storing and Retrieving Credentials

Credentials returned by `server.token()` are **transient by default**. To persist them across requests, call `setConfig()`:

```javascript
var credentials = server.token('my-credential', tokenRequest);
credentials.setConfig();
```

Retrieve stored credentials later:

```javascript
var credentials = OAuth.Credentials.forName('my-credential');
```

### Client Flow: Authorization Code with PKCE

Use this flow when a user must interactively authorize your C3 application to access an external service.

**Step 1 — Generate PKCE values and redirect the user**

```javascript
var server = OAuth.AuthorizationServer.importFromEndpoints(
  'Example Authorization Server',
  'https://example.com/oauth/access_token',
  'https://example.com/oauth/authorize'
);

var codeVerifier = OAuth.AuthorizationServer.generateCodeVerifier();
var codeChallenge = OAuth.AuthorizationServer.computeCodeChallenge(codeVerifier);
var state = Str.compactUuid();

var authUrl = server.pkceAuthorizationUrl(
  '<client-id>',
  state,
  codeChallenge,
  'S256',
  '<redirect-uri>',
  'example:scope'
);

// Store codeVerifier and state, then redirect the user's browser to authUrl.
```

**Step 2 — Exchange the authorization code for a token**

```javascript
// Validate the returned state to prevent CSRF.

var tokenRequest = OAuth.Request.Token.make({
  clientId: '<client-id>',
  clientSecret: '<client-secret>',
  grantType: 'authorization_code',
  code: code, // from callback URL
  redirectUri: '<redirect-uri>',
  codeVerifier: codeVerifier, // from step 1
});

var credentials = server.token('my-credential', tokenRequest);
var accessToken = credentials.accessToken();
```

### Client Flow: Refreshing a Token

```javascript
// Check expiration and refresh if needed.
if (credentials.expiresAt() != null && credentials.expiresAt().isBeforeNow()) {
  credentials = credentials.refresh();
}

// Or refresh by credential name:
server.refresh('my-credential');
```

> **Note:** If the provider did not issue a refresh token, calling `refresh()` throws an error. Repeat the authorization flow to obtain a new token.

### Client Flow: Revoking a Token

If the external authorization server supports RFC 7009 token revocation:

```javascript
credentials.revoke();

// Or revoke by credential name:
server.revoke('my-credential');
```

> **Note:** If no revocation endpoint was configured, `revoke()` throws an error.

### Client Flow Troubleshooting

| Error                                                 | Scenario                                                   | Solution                                                                                                                                                                                          |
| ----------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Discovery URL fetch failed                            | `discoveryUrl` returns non-200                             | Verify the discovery URL is correct and reachable                                                                                                                                                 |
| Missing required endpoint fields                      | `tokenEndpoint` or `authorizationEndpoint` not set         | Set endpoints on the `OAuth.AuthorizationServer` instance                                                                                                                                         |
| Token request failed (HTTP status code)               | External token endpoint returns non-200                    | Debug using the status code or error message from the provider                                                                                                                                    |
| Missing refresh token                                 | `refresh()` called but no refresh token was issued         | Re-authorize to obtain a new token                                                                                                                                                                |
| No revocation endpoint                                | `revoke()` called without a configured revocation endpoint | Provide a revocation endpoint when configuring the server                                                                                                                                         |
| PKCE `plain` method not supported                     | `computeCodeChallenge` called with `plain`                 | Use the `S256` code challenge method                                                                                                                                                              |
| Missing required fields for authorization code        | `code` or `redirectUri` missing                            | Provide all required fields in the token request                                                                                                                                                  |
| Unexpected 400 Bad Request or provider-specific error | The external provider might have non-standard behavior     | Validate your inputs then consult the external provider's own OAuth documentation — providers may deviate from the spec in how they handle endpoints, scopes, PKCE parameters, or token responses |

---

## Reference Documentation

- **[Client Credentials Flow](references/oauth-client-credentials.md)** — Machine-to-machine authentication (C3 issues tokens)
- **[Authorization Code Flow](references/oauth-authorization-code.md)** — User-delegated access with PKCE (C3 issues tokens)
- **[Token Management](references/oauth-token-management.md)** — Duration, refresh, and revocation (C3-issued tokens)
- **[OAuth Troubleshooting](references/oauth-troubleshooting.md)** — Common issues and solutions
- Official docs: see C3 OAuth documentation in the platform manual for the latest API details.
