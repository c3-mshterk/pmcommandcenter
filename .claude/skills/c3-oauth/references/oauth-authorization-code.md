# OAuth Authorization Code Flow (Server Flow)

Configure user-delegated authentication using the OAuth 2.0 Authorization Code grant type with PKCE support where **C3 is the authorization server** issuing tokens. The user authenticates and the app receives a short-lived authorization code that must be exchanged (server-side) for tokens using the client secret or PKCE proof.

> **Note:** This document covers the **server flow** — external applications obtaining tokens *from* C3 on behalf of a user. If you need C3 to obtain tokens *from an external provider* using the authorization code flow, see the Client Flow section in the main SKILL.md.

## Overview

The Authorization Code flow is used when an application requests access to C3 resources on behalf of a user. In this flow, the user is redirected to authenticate with the C3 authorization server, authorizes the client application, and is then redirected back to the application with an authorization code. The application exchanges this code for an access token server-side.

## When to Use

- Web applications requiring user login
- Mobile applications accessing user data
- Third-party integrations needing user consent
- Single sign-on implementations

## Authorization Flow Steps

### Step 1: Register OAuth Application

```javascript
var oAuthApp = OAuth.Application.make({
    name: "web-dashboard",
    redirectUri: "https://dashboard.example.com/oauth/callback",
    homePageUrl: "https://dashboard.example.com",
    description: "Web dashboard for data visualization"
});

// Grant only the groups this app needs; `C3.Developer` here is an example to enable access to app APIs.
var credentials = oAuthApp.register(["C3.Developer"]);
```

### Step 2: Request Authorization Code

Redirect users to the authorization endpoint:

```
GET /oauth/authorize?
  response_type=code
  &client_id=<CLIENT_ID>
  &redirect_uri=https://dashboard.example.com/oauth/callback
  &scope=read
  &state=<RANDOM_STATE>
  &code_challenge=<CODE_CHALLENGE>
  &code_challenge_method=S256
```

### Step 3: Handle Authorization Callback

After user authorization, the server redirects to your callback URL:

```
https://dashboard.example.com/oauth/callback?code=<AUTHORIZATION_CODE>&state=<STATE>
```

### Step 4: Exchange Code for Token

For **confidential clients** (server-side apps with client_secret):

```javascript
var urlParams = UrlQuery.make().withStringParameters({
    grant_type: "authorization_code",
    client_id: "<client_id>",
    redirect_uri: "https://dashboard.example.com/oauth/callback",
    code: "<authorization_code>"
});

var request = HttpRequest.make({method: "POST"})
    .withHeader("Authorization", "Basic " + Base64.encodeString("<client_id>" + ":" + "<client_secret>", "UTF-8"))
    .withBodyString(urlParams.encode());

var response = OAuth.token(request);
var tokenData = JSON.parse(response.json());

var accessToken = tokenData.access_token;
var refreshToken = tokenData.refresh_token;
```

For **public clients** using PKCE (mobile/SPA apps without client_secret):

```javascript
var urlParams = UrlQuery.make().withStringParameters({
    grant_type: "authorization_code",
    client_id: "<client_id>",
    redirect_uri: "https://dashboard.example.com/oauth/callback",
    code: "<authorization_code>",
    code_verifier: "<code_verifier>"
});

var request = HttpRequest.make({method: "POST"})
    .withBodyString(urlParams.encode());

var response = OAuth.token(request);
```

> **Client flow alternative:** The raw HTTP requests above are for exchanging codes against C3's built-in OAuth server. If you are exchanging an authorization code with an *external* provider, use the client flow API — `OAuth.AuthorizationServer` and `OAuth.Credentials` handle PKCE, token exchange, and credential management automatically. See the Client Flow section in the main SKILL.md.

## PKCE (Proof Key for Code Exchange)

PKCE adds security for public clients that cannot securely store a client secret.

### Generate Code Verifier and Challenge

Use a C3 server-side helper that returns random bytes (for example, a small c3typ action that emits a `Binary` of length 32). Avoid relying on the browser `crypto` global. On the server side:

```javascript
// Generate a random 32-byte code verifier as base64url
var codeVerifierBytes = MyPkceHelper.generateRandomBytes(32); // returns Binary
var codeVerifier = Base64.encode(codeVerifierBytes).split("=")[0]
  .replace(/\+/g, "-").replace(/\//g, "_");

// SHA256 hash with base64url encoding (unpadded) for code_challenge
var codeChallenge = SHA256.inst().hashString(codeVerifier, true).split("=")[0]
  .replace(/\+/g, "-").replace(/\//g, "_");
```

### Authorization Request with PKCE

```
GET /oauth/authorize?
  response_type=code
  &client_id=<CLIENT_ID>
  &redirect_uri=<REDIRECT_URI>
  &code_challenge=<CODE_CHALLENGE>
  &code_challenge_method=S256
  &state=<STATE>
```

### Token Request with Code Verifier

```javascript
var urlParams = UrlQuery.make().withStringParameters({
    grant_type: "authorization_code",
    client_id: "<client_id>",
    redirect_uri: "<redirect_uri>",
    code: "<authorization_code>",
    code_verifier: "<code_verifier>"
});

var request = HttpRequest.make({method: "POST"})
    .withBodyString(urlParams.encode());

var response = OAuth.token(request);
```

## Authorization Request Parameters

| Parameter | Required | Description |
|-----------|----------|-------------|
| `response_type` | Yes | Must be `code` |
| `client_id` | Yes | Registered application client ID |
| `redirect_uri` | Yes | Must match registered redirect URI |
| `scope` | No | Requested permissions |
| `state` | Recommended | Opaque value for CSRF protection |
| `code_challenge` | PKCE | Base64url-encoded challenge |
| `code_challenge_method` | PKCE | Must be `S256` |

## Token Request Parameters

| Parameter | Required | Description |
|-----------|----------|-------------|
| `grant_type` | Yes | Must be `authorization_code` |
| `client_id` | Yes | Application client ID |
| `redirect_uri` | Yes | Same as authorization request |
| `code` | Yes | Authorization code received |
| `code_verifier` | PKCE | Original code verifier |

## Token Response

```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzUxMiJ9...",
  "token_type": "bearer",
  "refresh_token": "sfdadfafvi99us89etrVDSfg8d0"
}
```

## Refresh Token Flow

```javascript
var urlParams = UrlQuery.make().withStringParameters({
    grant_type: "refresh_token",
    client_id: "<client_id>",
    refresh_token: "<refresh_token>"
});

var request = HttpRequest.make({method: "POST"})
    .withBodyString(urlParams.encode());

var response = OAuth.token(request);
var newTokenData = JSON.parse(response.json());
```

> **Client flow alternative:** When refreshing tokens from an OAuth provider, you may also use `credentials.refresh()` on an `OAuth.Credentials` instance instead of constructing HTTP requests manually.

## State Parameter for Security

Always use the `state` parameter to prevent CSRF attacks:

```javascript
function generateState() {
    var array = new Uint8Array(16);
    crypto.getRandomValues(array);
    return Base64.encodeUrlSafe(array);
}

var state = generateState();

var authUrl = "/oauth/authorize?" +
    "response_type=code" +
    "&client_id=" + clientId +
    "&redirect_uri=" + encodeURIComponent(redirectUri) +
    "&state=" + state;
```

Verify the state matches on callback:

```javascript
function handleCallback(callbackUrl) {
    var params = parseQueryParams(callbackUrl);
    
    if (params.state !== savedState) {
        throw new Error("State mismatch - possible CSRF attack");
    }
    
    return params.code;
}
```

## Authorization Code Expiration

Authorization codes expire after 10 minutes by default. Configure via:

```javascript
var config = OAuth.Application.Config.inst().getConfig();
config.setConfigValue("authorizationCodeDuration", "15m");
```

## Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `invalid_request` | Missing required parameter | Check all required parameters |
| `invalid_grant` | Code expired or already used | Request new authorization code |
| `access_denied` | User denied authorization | Handle gracefully in UI |
| `redirect_uri_mismatch` | URI doesn't match registered | Use exact registered URI |

## Related Topics

- [Token Management](oauth-token-management.md) - Refresh tokens and duration
- [OAuth Troubleshooting](oauth-troubleshooting.md) - Debug authorization issues
