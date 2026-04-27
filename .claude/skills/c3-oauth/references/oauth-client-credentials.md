# OAuth Client Credentials Flow (Server Flow)

Configure machine-to-machine authentication using the OAuth 2.0 Client Credentials grant type where **C3 is the authorization server** issuing tokens.

> **Note:** This document covers the **server flow** — external applications obtaining tokens *from* C3. If you need C3 to obtain tokens *from an external provider*, see the Client Flow section in the main SKILL.md.

## Overview

The Client Credentials flow is designed for server-to-server communication where no user context is required. The client application authenticates directly with its credentials to obtain an access token from the C3 AI Platform.

## When to Use

- Backend services accessing C3 APIs
- Automated data pipelines
- Scheduled jobs and batch processes
- Service-to-service communication

## Complete Setup

### Step 1: Create and Register OAuth Application

```javascript
var oAuthApp = OAuth.Application.make({
    name: "data-pipeline-service",
    redirectUri: "https://pipeline.internal.com/callback",
    homePageUrl: "https://pipeline.internal.com",
    description: "Automated data pipeline service"
});

// Use the smallest set of groups needed for this client; these drive the token's privileges.
var groups = ["C3.Developer", "C3.DataSteward"];
var credentials = oAuthApp.register(groups);

var clientId = credentials.clientId;
var clientSecret = credentials.clientSecret;
```

### Step 2: Generate Access Token

```javascript
var urlParams = UrlQuery.make().withStringParameters({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret
});

var request = HttpRequest.make({method: "POST"}).withBodyString(urlParams.encode());
var response = OAuth.token(request);
var tokenData = JSON.parse(response.json());

var accessToken = tokenData.access_token;
var tokenType = tokenData.token_type;
```

> **Client flow alternative:** The code above shows the raw HTTP request against C3's built-in OAuth server. You may also use the client flow API — `OAuth.AuthorizationServer` and `OAuth.Credentials` handle token requests automatically. See the Client Flow section in the main SKILL.md.

### Step 3: Use Token in API Requests

```bash
curl -X GET "https://<cluster>/<env>/<app>/api/8/User/myUser" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json"
```

`User/myUser` returns the authenticated user's profile. It is a quick sanity check that the token works, not a way to fetch token metadata.

## Token Request Parameters

| Parameter | Required | Description |
|-----------|----------|-------------|
| `grant_type` | Yes | Must be `client_credentials` |
| `client_id` | Yes | Application client ID |
| `client_secret` | Yes | Application client secret |

## Token Response

```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzUxMiJ9...",
  "token_type": "bearer",
  "scope": "example"
}
```

## Using Base64 Authorization Header

```javascript
var authHeader = Base64.encodeString(clientId + ":" + clientSecret, "UTF-8");

var request = HttpRequest.make({method: "POST"})
    .withHeader("Authorization", "Basic " + authHeader)
    .withHeader("Content-Type", "application/x-www-form-urlencoded")
    .withBodyString("grant_type=client_credentials");

var response = OAuth.token(request);
```

### Curl with Basic Auth

```bash
curl -X POST "https://<app-url>/oauth/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -u "<CLIENT_ID>:<CLIENT_SECRET>" \
  -d "grant_type=client_credentials"
```

## JavaScript Implementation Example

```javascript
var OAuthHelper = {
    getToken: function(clientId, clientSecret) {
        var urlParams = UrlQuery.make().withStringParameters({
            grant_type: "client_credentials",
            client_id: clientId,
            client_secret: clientSecret
        });

        var request = HttpRequest.make({method: "POST"})
            .withBodyString(urlParams.encode());

        var response = OAuth.token(request);

        if (response.statusCode === 200) {
            return JSON.parse(response.json()).access_token;
        }
        throw new Error("Token request failed: " + response.json());
    }
};

var token = OAuthHelper.getToken("<client_id>", "<client_secret>");
```

## Token Expiration Handling

Client Credentials tokens cannot be refreshed. Generate a new token when the current one expires.

```javascript
function getValidToken(clientId, clientSecret) {
    var urlParams = UrlQuery.make().withStringParameters({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret
    });

    var request = HttpRequest.make({method: "POST"})
        .withBodyString(urlParams.encode());

    var response = OAuth.token(request);
    return JSON.parse(response.json()).access_token;
}
```

## Security Considerations

1. **Store credentials securely** - Never hardcode client secrets in source code
2. **Use appropriate groups** - Assign minimum required permissions
3. **Rotate secrets regularly** - Use `generateSecret()` to rotate credentials
4. **Monitor token usage** - Track OAuth token generation in audit logs

## Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `invalid_client` | Wrong client ID or secret | Verify credentials |
| `unauthorized_client` | Client not registered | Register application first |
| `invalid_grant` | Wrong grant type | Use `client_credentials` |

## Related Topics

- [Token Management](oauth-token-management.md) - Configure token durations
- [OAuth Troubleshooting](oauth-troubleshooting.md) - Debug common issues
