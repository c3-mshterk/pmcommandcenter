---
name: custom-c3-vault-encryption
description: Enables, disables, and rotates encryption for the C3 AI Vault (secrets store). Use when working with vault encryption, enabling or disabling encryption on a cluster, rotating the vault secret or MEK, generating a vault key, or troubleshooting vault migration or corrupt secrets.
metadata:
  group:
    - custom
---

# C3 Vault Encryption

Manage encryption of the **C3 AI Vault**—the platform's secure store for API tokens, credentials, certificates, and keys in the FileSystem. Vault encryption protects that data at rest using a master secret (MEK).

**Cluster Admin only.** All `VaultEncrypter` operations require Cluster Admin and run from the `c3/c3` console.

## Core concepts

- **C3 AI Vault**: FileSystem-backed store for sensitive config (secrets). Must be encrypted in production.
- **Vault encryption**: Encrypting vault contents with a **vault secret** (MEK). Controlled via `VaultEncrypter`.
- **MEK**: Master encryption key used to encrypt/decrypt vault values. Generate with `SecretKey.generateKey`, store securely; loss makes data unrecoverable.

Do not confuse with **application-level encryption** (e.g. `@PII(encrypt=true)`, TDE for DB columns) or **HashiCorp Vault** (external KMS). This skill is only for **C3 AI Vault** + **VaultEncrypter**.

## VaultEncrypter API

| Method                                                                         | Purpose                                                                                                          |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `VaultEncrypter.isEnabled()`                                                   | Returns whether vault encryption is currently enabled.                                                           |
| `VaultEncrypter.enableVault(secret, confirm)`                                  | Encrypt all existing vault values with `secret`. Returns number of configs migrated, or `-1` if already enabled. |
| `VaultEncrypter.disableVault(confirm, currentSecretOverride?)`                 | Decrypt all vault values. Optional `currentSecretOverride` if key differs or was lost.                           |
| `VaultEncrypter.rotateVaultSecret(newSecret, confirm, currentSecretOverride?)` | Re-encrypt all values with `newSecret`. Use for key rotation.                                                    |

All enable/disable/rotate operations migrate vault configs; on failure a `BatchError` is thrown and migration does not apply.

## Prerequisites before enable/disable/rotate

1. **Cluster Admin** rights.
2. **Hibernate** all environments and applications except `c3/c3` to avoid interference (or enable before any env/app deployment).
3. **Generate and store the key** securely (see below). Keep a backup; loss of key means data cannot be decrypted.

## Generate a vault secret (MEK)

In C3 AI Console:

```js
var generatedKey = SecretKey.generateKey();
var encodedKey = Base64.encode(generatedKey.key);
// Use encodedKey as the secret; store a copy in a secure location
```

Use a 256-bit key. Pass the encoded string to `enableVault` or `rotateVaultSecret`.

## Procedures (c3/c3 console)

**Enable vault encryption**

```js
VaultEncrypter.enableVault(encodedKey, true);
```

**Rotate the vault secret (key rotation)**

```js
VaultEncrypter.rotateVaultSecret(newEncodedKey, true);
// If current key differs or is lost:
VaultEncrypter.rotateVaultSecret(newEncodedKey, true, currentEncodedKeyOverride);
```

**Disable vault encryption**

```js
VaultEncrypter.disableVault(true);
// With override if needed:
VaultEncrypter.disableVault(true, currentEncodedKeyOverride);
```

**Check status**

```js
VaultEncrypter.isEnabled();
```

## Workflow checklist

- [ ] Confirm Cluster Admin and prerequisites (hibernation, key backup).
- [ ] Generate key with `SecretKey.generateKey()` and `Base64.encode(...)`.
- [ ] Run the appropriate `VaultEncrypter` call in `c3/c3` console.
- [ ] If migration fails: fix corrupt/reconfigure secrets, clear migration directory, retry.

## Troubleshooting

| Issue                                 | Action                                                                                                   |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Batch errors listing affected secrets | Reconfigure or purge bad/corrupt secrets, then retry.                                                    |
| Residual files in migration directory | Clear the VaultEncrypter migration directory (which is configured in VaultEncrypterConfig) before retry. |
| Operation aborts early                | Ensure all envs/apps (except `c3/c3`) are hibernated.                                                    |
| "confirm parameter required"          | Pass `true` as the `confirm` argument (e.g. `enableVault(secret, true)`).                                |

For detailed prerequisites, step-by-step procedures, and troubleshooting scenarios, see [C3 Documentation on vault encryption](https://docs.c3.ai/docs/platform/latest/topic/security-c3-vault).
