---
name: custom-c3-app-keys-tokens
description: |
  C3 app keys, secret keys, session tokens, and app tokens. Use when creating or managing App.SecretKey / App.AsymmetricKeys, signing (HMAC256/RSA512), AppToken/SessionToken, secrets storage, or troubleshooting auth/key mismatch.
metadata:
  group:
    - custom
---

# C3 App Keys, Secret Keys, Session Tokens & App Tokens

Manage authentication and secrets in the C3 AI platform: **App.SecretKey**, **App.AsymmetricKeys**, app key pairs, how tokens are signed, app tokens, and session tokens.

**For current type definitions and methods:** use the C3 documentation skill (`search_c3_documentation`, `expand_c3_document`) (e.g. "App.SecretKey", "App.AsymmetricKeys", "SessionToken", "AppToken"). Do not assume type fields or method signatures without checking C3 documentation.

## Core concepts

| Concept                            | Purpose                                                                                                                                                                                                                       |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **App.SecretKey**                  | App-level symmetric key used to **generate and validate authentication tokens** (HMAC256). Which tokens use it is platform-specific — use the C3 documentation skill for details. Efficient (e.g. k bits from secure random). |
| **App.AsymmetricKeys**             | App-level **pair of public/private keys** (RSA). Used to create and manage the key pair; `ensure(true)` creates new keys.                                                                                                     |
| **App.PublicKey / App.PrivateKey** | RSA key pair (RS512) for **signing/verifying app-to-app tokens**. Private key signs; public key is exchanged so other apps can verify.                                                                                        |
| **AppToken**                       | JWT for **app-to-app** HTTP requests during `App#call`. **Signed by the calling app's private key** (RSA512). Prefixed `c3app`.                                                                                               |
| **SessionToken**                   | User-session JWT. `.signedToken` is the signed, serialized string. Signing key is platform-managed; use the C3 documentation skill for details.                                                                               |

## How tokens are signed

- **AppToken (app-to-app):** Signed with the **calling app's private key** (**App.PrivateKey**). Algorithm is **RSA512** (`jwtAlgorithm` on App.PrivateKey/App.PublicKey). The destination app verifies using the caller's **App.PublicKey**.
- **SessionToken:** The platform produces a signed, serialized string in **`signedToken`**. Signing is platform-managed; use the C3 documentation skill (e.g. "SessionToken", "token signing") for authoritative details on which key or algorithm is used.
- **App.SecretKey:** Used to generate and validate some authentication tokens (HMAC256) per platform. For which tokens use it, use C3 MCP.
- **OAuth / client credentials tokens:** May use RS512 or other algorithms per provider; see the C3 documentation skill for OAuth and CryptoPrivateKey docs.

## App.SecretKey (symmetric, in-app token signing)

- **Purpose:** Generate and validate authentication tokens within the app. Which tokens use it is platform-specific; use the C3 documentation skill for details. More efficient than asymmetric; key is drawn from secure random (e.g. k bits).
- **Config type:** `App.SecretKey.Config` (app-scoped, app-admin). Fields: `daysValid` (default 180), `expiration`, `secretKey` (@config(secret=true)), `keyLength` (default 256), `jwtAlgorithm` (default **HMAC256**).
- **Who:** App-admin can create, rotate, and manage the key. Who is allowed to generate or validate tokens that use this key is platform-specific — use the **c3-roles-permissions** skill for details.

**Ensure a secret key exists or create a new one:** Prefer **checking that a key already exists** (e.g. `App.SecretKey.inst()` and inspect or use type APIs) before calling `ensure(true)`. Use `ensure(true)` only when you intentionally need to **create or rotate** a key.

```javascript
// Use existing key if valid; otherwise create new one
App.SecretKey.inst().ensure(false);

// Force create new secret key (e.g. rotation) — only when key must be (re)created
App.SecretKey.inst().ensure(true);
```

## App.AsymmetricKeys (create and manage app key pair)

- **Purpose:** Represent the app's **private/public key pair** (RSA). Used to **create new key pairs** and to read public/private key for signing and verification.
- **Who:** App-admin for `ensure()` and `privateKey()`; `publicKey()` is readable as needed for verification.
- **API:** Use **`App.AsymmetricKeys.make(appId)`** to get the instance for a given app (e.g. current app's id or target app id). Do not use `.inst()`.

**Create new key pair or ensure one exists:** **Check whether keys already exist** (e.g. via `App.AsymmetricKeys.make(appId)` and type APIs) before calling `ensure(true)`. Use `ensure(true)` only when you need to **create or rotate** the key pair.

```javascript
// appId: serialized AppId (e.g. App.id() for current app)
var asymmetricKeys = App.AsymmetricKeys.make(appId);

// Use existing keys if valid; otherwise generate new public/private keys
asymmetricKeys.ensure(false);

// Force generate new key pair (e.g. rotation) — only when key pair must be (re)created
asymmetricKeys.ensure(true);
```

**Access the keys (for signing/verification):**

```javascript
var asymmetricKeys = App.AsymmetricKeys.make(appId);
var pubKey = asymmetricKeys.publicKey();
var privKey = asymmetricKeys.privateKey(); // app-admin
```

After rotating asymmetric keys, clear caches: `App.PublicKey.clearCacheLocalOnlyAllApps()` and `App.PrivateKey.clearCacheLocalOnlyAllApps()` (or cluster-wide script). Misalignment causes repeated IDP redirects or auth failures.

## App.PublicKey / App.PrivateKey (manual / cluster-admin setup)

When not using App.AsymmetricKeys to generate keys, cluster admins can set keys manually:

- **Public key:** `CryptoPublicKey.make({ id: "<key_id>", content: "<PEM>" }).setConfig();`
- **Private key:** `CryptoPrivateKey.make({ id: "<key_id>", content: "<PEM>" }).setSecret();`
- PEM: `-----BEGIN PUBLIC KEY-----\n` / `\n-----END PUBLIC KEY-----` (and private key equivalents). Use RS512 and 2048-bit for JWT.

## AppToken (app-to-app)

- Used when one app calls another via `App#call`. The calling app **signs** an AppToken with its **App.PrivateKey** (RSA512); the called app **verifies** with the caller's **App.PublicKey**.
- The **called app** must allow the caller first: **`C3.app().allowAccess(callerAppId, roles, overwrite)`** (same cluster) or with **callerAppPublicKey** for cross-cluster; this sets up **AppIdentity** so the AppToken is accepted. **`revokeAccess(callerAppId)`** removes access. See c3server `App.c3typ` or the C3 documentation skill ("allowAccess", "AppIdentity").
- AppTokens can only be **generated** for the current app (signed by that app's private key). Any app that has the caller's public key can verify.
- Token carries: source app, destination app, user roles, expiry. Use the C3 documentation skill ("AppToken", "app-to-app authentication") for full field list.

## SessionToken (user session)

- The **signed, serialized token string** is in **`.signedToken`**. Signing is handled by the platform; for which key or algorithm is used, use the C3 documentation skill.
- **Current user:** `User.mySessionToken().signedToken`
- **Generate for another user (ClusterAdmin only):** `SessionToken.generate(User.forId(username)).signedToken`
- **Parse:** `SessionToken.fromString(token).user` (id, c3Groups, idpGroups, groups)
- **User self-generated with expiry:** `user.generateSessionToken(expiry)` (default 24h). **When to invalidate:** Call `user.invalidateSessions()` when the user's credentials or roles change, on suspected compromise, or to force logout from all devices (e.g. password change, role/group update, security incident).

```javascript
var token = User.mySessionToken().signedToken;
var parsed = SessionToken.fromString(token);
var user = parsed.user;
```

## Platform SecretKey (vault / key material)

- **SecretKey** (platform type): Generate key material with validity and size for vault encryption or symmetric keys: `SecretKey.generateKey(1, 256)` then `Base64.encode(generatedKey.key)`. Store a secure backup. For vault at rest: `VaultEncrypter.enableVault(<secret>, true)` in `c3/c3` (ClusterAdmin). Use the C3 documentation skill ("VaultEncrypter") for procedure.

## Storing and retrieving secrets

- **Type-level:** `@config(secret=true)`; use `setConfig()` / `setSecret()` as appropriate (e.g. CryptoPrivateKey with `setSecret()`).
- **OAuth / external auth:** Use the C3 documentation skill for "OAuth", "client credentials", "KeyAuthIdpConfig", "CryptoPrivateKey".

## Common issues

- **Repeated redirects to IDP:** Public/private key mismatch. Clear key caches; verify both keys match (e.g. JWT.IO, RS512); regenerate if needed.
- **App action unauthorized:** Check caller app's key and role; ensure permissions for the action.
- **Token expired or invalid:** Check expiry and the correct key for verification (for AppToken, caller's App.PrivateKey/App.PublicKey). For SessionToken, use `user.invalidateSessions()` and re-issue if compromised.

## Resources

- **Detailed type and API info:** Use the C3 documentation skill (e.g. `search_c3_documentation`, `expand_c3_document`) for "App.SecretKey", "App.AsymmetricKeys", "App.PublicKey", "SessionToken", "AppToken", "app-to-app", "VaultEncrypter", and follow returned docs.c3.ai URLs. For who can generate tokens and manage keys, use the **c3-roles-permissions** skill (or search for the current roles/permissions skill name).
