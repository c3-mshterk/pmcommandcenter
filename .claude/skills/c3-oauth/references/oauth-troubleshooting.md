# OAuth Troubleshooting Guide

Common issues and solutions when configuring OAuth in C3 AI Platform.

---

## Server Flow Issues (C3 Issuing Tokens)

These issues arise when applications request tokens *from* the C3 AI Platform.

### Token Generation Issues

#### Invalid Client Credentials

**Symptoms:**
- `invalid_client` error
- 401 Unauthorized response
- "Client authentication failed" message

**Diagnostic Steps:**

```javascript
var result = OAuth.Application.fetch({filter: Filter.eq('name', 'my-app')});
if (result.count > 0) {
    var app = result.objs[0];
    app.name;
}

var allApps = OAuth.Application.fetch();
allApps.objs.map(function(a) { return a.name; });
```

**Solutions:**

1. **Verify application exists:**
   ```javascript
   var result = OAuth.Application.fetch({filter: Filter.eq('name', 'my-app')});
   var exists = result.count > 0;
   ```

2. **Regenerate credentials:**
   ```javascript
   var result = OAuth.Application.fetch({filter: Filter.eq('name', 'my-app')});
   var app = result.objs[0];
   app.revokeSecret();
   var newCreds = app.generateSecret();
   ```

3. **Check client ID format:**
   ```javascript
   var request = HttpRequest.make({method: "POST"})
       .withBodyString("grant_type=client_credentials&client_id=" + 
           encodeURIComponent(clientId) + 
           "&client_secret=" + encodeURIComponent(clientSecret));
   ```

#### Invalid Grant Type

**Symptoms:**
- `unsupported_grant_type` error
- 400 Bad Request response

**Solutions:**

```javascript
var validGrantTypes = ["client_credentials", "authorization_code", "refresh_token"];

var urlParams = UrlQuery.make().withStringParameters({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret
});
```

#### Token Request Timeout

**Symptoms:**
- Request hangs
- Connection timeout errors

**Solutions:**

```javascript
var request = HttpRequest.make({method: "POST"})
    .withTimeout(30000)
    .withBodyString(urlParams.encode());

var response = OAuth.token(request);
```

### Authorization Code Flow Issues

#### Authorization Code Expired

**Symptoms:**
- `invalid_grant` error
- "Authorization code expired" message

**Check Code Duration:**

```javascript
var config = OAuth.Application.Config.inst().getConfig();
var duration = config.configValue("authorizationCodeDuration", false);
```

**Increase Duration:**

```javascript
config.setConfigValue("authorizationCodeDuration", "15m");
```

#### Redirect URI Mismatch

**Symptoms:**
- `redirect_uri_mismatch` error
- Authorization fails immediately

**Verify Registered URI:**

```javascript
var result = OAuth.Application.fetch({filter: Filter.eq('name', 'my-app')});
var app = result.objs[0];
app.redirectUri;
```

**Update URI:**

```javascript
var result = OAuth.Application.fetch({filter: Filter.eq('name', 'my-app')});
var app = result.objs[0];
app.redirectUri = "https://correct.url.com/callback";
app.upsert();
```

#### State Parameter Mismatch

**Symptoms:**
- CSRF protection triggers
- State validation fails

**Solution:**

```javascript
function validateCallback(savedState, returnedState) {
    if (savedState !== returnedState) {
        throw new Error("State mismatch - possible CSRF attack");
    }
}
```

### Token Validation Issues

#### Token Expired

**Symptoms:**
- 401 Unauthorized on API calls
- `token_expired` error

**Check Expiration:**

```javascript
function checkTokenExpiration(token) {
    var parts = token.split('.');
    var payload = JSON.parse(Base64.decodeString(parts[1], "UTF-8", false, "jwt"));
    var exp = payload.exp;
    var now = Date.now();
    
    if (now >= exp) {
        return {
            expired: true,
            expiredAt: new Date(exp),
            expiredAgo: (now - exp) / 1000 + " seconds"
        };
    }
    return { expired: false, expiresIn: (exp - now) / 1000 + " seconds" };
}
```

**Refresh Token:**

```javascript
var urlParams = UrlQuery.make().withStringParameters({
    grant_type: "refresh_token",
    client_id: clientId,
    refresh_token: refreshToken
});

var request = HttpRequest.make({method: "POST"})
    .withBodyString(urlParams.encode());

var response = OAuth.token(request);
```

#### Invalid Token Format

**Symptoms:**
- JSON parse errors
- "Invalid token" message

**Validate Format:**

```javascript
function validateTokenFormat(token) {
    var parts = token.split('.');
    if (parts.length !== 3) {
        return { valid: false, error: "Token must have 3 parts" };
    }
    
    try {
        var header = JSON.parse(Base64.decodeString(parts[0], "UTF-8", false, "jwt"));
        var payload = JSON.parse(Base64.decodeString(parts[1], "UTF-8", false, "jwt"));
        return { valid: true, header: header, payload: payload };
    } catch (e) {
        return { valid: false, error: e.message };
    }
}
```

### Configuration Issues

#### Get All Configuration Values

```javascript
var config = OAuth.Application.Config.inst().getConfig();

var diagnostics = {
    accessTokenDuration: config.configValue("accessTokenDuration", false),
    refreshTokenDuration: config.configValue("refreshTokenDuration", false),
    authorizationCodeDuration: config.configValue("authorizationCodeDuration", false),
    reissueRefreshToken: config.configValue("reissueRefreshToken", false)
};
```

#### Reset Configuration

```javascript
var config = OAuth.Application.Config.inst().getConfig();
config.clearConfigValue("accessTokenDuration", ConfigOverride.APP);
config.clearConfigValue("refreshTokenDuration", ConfigOverride.APP);
config.clearConfigValue("authorizationCodeDuration", ConfigOverride.APP);
```

### Application Registration Issues

#### Duplicate Application Name

**Symptoms:**
- Registration fails
- Unique constraint violation

**Solutions:**

```javascript
var result = OAuth.Application.fetch({filter: Filter.eq('name', 'my-app')});
var exists = result.count > 0;

if (exists) {
    var app = result.objs[0];
} else {
    var app = OAuth.Application.make({
        name: "my-app",
        redirectUri: "https://app.example.com/callback"
    });
    app.register(["C3.Developer"]);
}
```

#### Deregister and Re-register

```javascript
var result = OAuth.Application.fetch({filter: Filter.eq('name', 'my-app')});
var app = result.objs[0];
app.deregister();

var newApp = OAuth.Application.make({
    name: "my-app",
    redirectUri: "https://app.example.com/callback"
});
var credentials = newApp.register(["C3.Developer"]);
```

### Debug HTTP Responses

```javascript
var request = HttpRequest.make({method: "POST"})
    .withBodyString(urlParams.encode());

var response = OAuth.token(request);

var debug = {
    statusCode: response.statusCode,
    headers: response.headers,
    body: response.json()
};
```

### Server Flow Error Codes

| Error Code | Description | Solution |
|------------|-------------|----------|
| `invalid_client` | Client credentials invalid | Verify client ID/secret |
| `invalid_grant` | Grant type invalid or code expired | Check grant type, refresh code |
| `invalid_request` | Missing required parameter | Check all required params |
| `invalid_scope` | Requested scope invalid | Use valid scopes |
| `unauthorized_client` | Client not authorized | Register application |
| `unsupported_grant_type` | Grant type not supported | Use supported grant type |
| `access_denied` | User denied authorization | Handle in application UI |

## Related Topics

- [Client Credentials Flow](oauth-client-credentials.md) - Token generation issues (server flow)
- [Authorization Code Flow](oauth-authorization-code.md) - Auth flow issues (server flow)
- [Token Management](oauth-token-management.md) - Token lifecycle issues (server flow)
