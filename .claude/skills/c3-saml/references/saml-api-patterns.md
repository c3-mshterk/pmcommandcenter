# C3 SAML API Patterns

Detailed reference for SAML types and workflows on the C3 AI platform.

## Table of Contents

1. [Saml static API](#saml-static-api)
2. [SamlIdpConfig and settings](#samlidpconfig-and-settings)
3. [Attribute keys and assertion mapping](#attribute-keys-and-assertion-mapping)
4. [Encrypted assertions and keys](#encrypted-assertions-and-keys)
5. [Cleanup and troubleshooting](#cleanup-and-troubleshooting)

---

## Saml static API

### generateSpSsoDescriptor

Generates the SP SSO descriptor XML for the IdP administrator to register the C3 application.

| Parameter | Type                | Description        |
| --------- | ------------------- | ------------------ |
| `spec`    | SpSsoDescriptorSpec | e.g. `{ acsUrl }`  |

**Returns:** `string` (XML).

```javascript
var spec = SpSsoDescriptorSpec.make({ acsUrl: "https://<AppUrl>/c3/c3/saml/login" });
var xml = Saml.generateSpSsoDescriptor(spec);
```

### generateSpSsoArtifacts

Registers the IdP with C3 for **SP-initiated** SSO. Creates SAMLProfile, SAMLSettings, Idp, IdpCertificate, Sp (and AppUrl when applicable).

| Parameter        | Type    | Description                                  |
| ---------------- | ------- | -------------------------------------------- |
| descriptorFile   | File or string | IdP metadata (file or entire file contents) |
| acsUrl           | string  | ACS URL for your config level                |
| fqdn             | string  | Fully qualified domain name (app/cluster URL) |
| env              | string  | Environment (e.g. `"c3"`)                    |
| app              | string  | App (e.g. `"c3"`)                            |
| compressRequest  | boolean | Optional; e.g. `false` for Entra              |
| hasExternalDns   | boolean | Optional; e.g. `true`                        |
| override         | ConfigOverride | Optional; use `ConfigOverride.CLUSTER` for cluster-level |

**File input:** Use a file uploaded to the default mount, e.g. `FileSystem.listFiles(FileSystem.mountUrl('/')).files[0]`, or `File.make("file:///path")` / `File.make("s3://path")`.

```javascript
// Cluster-level
Saml.generateSpSsoArtifacts(samlFile, acsUrl, fqdn, env, app, compressRequest, hasExternalDns, ConfigOverride.CLUSTER);
```

### cleanUpArtifacts

Removes all SAML artifacts for a given FQDN: SAMLProfile, SAMLSettings, Idp, IdpCertificate, Sp, AutoCreateUser.

```javascript
Saml.cleanUpArtifacts(fqdn);
```

### updateSpKeyPair

Use a custom key pair for SP (e.g. decrypting encrypted assertions). Pass the key id to use; C3 will use that CryptoPrivateKey/CryptoPublicKey pair.

---

## SamlIdpConfig and settings

- **Id:** Same as the app/cluster URL (FQDN) used when generating artifacts.
- **Access:** `SamlIdpConfig.forId("<appUrl>")` or `SamlIdpConfig.make(fqdn).getConfig()`.
- **Config:** `config.getConfig()`, then `config.setConfigValue(key, value)` or `setConfigValue(key, value, configLevel)` for cluster/env/app override.
- **Settings:** `config.settings` is a SamlSettings instance; use `withField` to update and then `setConfigValue("settings", settings)`.

### Common settings fields

| Field                 | Description                                         | Example value    |
| --------------------- | --------------------------------------------------- | ---------------- |
| spPostBinding         | SAML messages in HTML form (base64)                 | `true` (Entra)   |
| forcePostBinding      | Use POST form for auth response                     | `true` (Entra)   |
| compressRequest       | Compress SAML request                               | `false` (Entra)  |
| compressLogoutRequest | Compress logout request                             | `true` (Entra)   |
| attributeKeys         | Map IdP attribute names to C3 (groups, email, etc.) | json object      |

After registration, configure default group and/or IdP group → UserGroup mappings (SamlIdpConfig + UserGroup.addIdpGroupForIdp).

---

## Attribute keys and assertion mapping

- C3 expects group membership in an attribute named **`groups`** (after mapping). Configure IdP to send group membership in that attribute (or map via `settings.attributeKeys`).
- To discover what the IdP sends: log in once and decode the SAMLResponse (e.g. with samltool.io) to see attribute names, then set `settings.attributeKeys` accordingly.

### SamlAssertionAttributeKeys

`SamlAssertionAttributeKeys` is the type for `SamlSettings.attributeKeys`. It maps IdP SAML attribute names/URIs (as sent in the assertion) to the C3 names used to build `SamlAssertionData` and populate User fields.

| Field        | Type              | Default      | Description |
| ------------ | ----------------- | ------------ | ----------- |
| `groups`     | string            | `"groups"`   | IdP attribute name for group membership (required for group mapping). |
| `email`      | string            | `"email"`    | IdP attribute name for user email. |
| `roles`      | string            | `"roles"`    | IdP attribute name for roles. |
| `firstName`  | string            | `"firstName"`| IdP attribute name for first name. |
| `lastName`   | string            | `"lastName"` | IdP attribute name for last name. |
| `customMappings` | map&lt;string, string&gt; | (empty) | Map additional SAML attribute names to platform **User** field names. See `SamlAssertionData.customMappings`. |

**Usage:** Set on `SamlIdpConfig` via `config.setConfigValue("settings.attributeKeys", keysObject, configLevel)`. Each field value is the **attribute name or URI as sent by the IdP** (e.g. Azure uses URIs like `http://schemas.microsoft.com/ws/2008/06/identity/claims/groups`). Example for Azure-style claims:

```javascript
var ak = {
  groups: "http://schemas.microsoft.com/ws/2008/06/identity/claims/groups",
  email: "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress",
  firstName: "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname",
  lastName: "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname"
};
SamlIdpConfig.forId("<appUrl>").setConfigValue("settings.attributeKeys", ak, "<configLevel>");
```

For custom User fields, populate `customMappings` with SAML attribute name → User field name pairs.

---

## Encrypted assertions and keys

- IdP encrypts the assertion with the **SP’s public key**; C3 decrypts with the **CryptoPrivateKey**.
- **Default:** The private key with id = **fully qualified domain name** is used. Provision it via Config (CryptoPrivateKey.setSecret; optionally set passphrase).
- **Custom key:** Call `Saml.updateSpKeyPair` with the desired key id. Ensure CryptoPrivateKey and CryptoPublicKey share the same id in config.
- If the assertion is not encrypted, no CryptoPrivateKey is needed.

---

## Cleanup and troubleshooting

1. **Wrong or duplicate IdP:** Use `Saml.cleanUpArtifacts(fqdn)` then re-run `generateSpSsoArtifacts` with correct parameters.
2. **Users not getting roles:** Verify IdP sends **groups** (or mapped attribute); add mappings with `UserGroup.forId("<C3UserGroupId>").addIdpGroupForIdp(SamlIdpConfig.forId("<appUrl>"), "<idpGroupName>")`.
3. **Attribute not recognized:** Set `settings.attributeKeys` so IdP attribute names/URIs map to `groups`, `email`, `firstName`, `lastName` as needed.
4. **Cluster vs app URL:** For cluster-wide SAML, use cluster ACS URL and `ConfigOverride.CLUSTER` where supported; then set config values with `ConfigOverride.CLUSTER` so they apply to all apps/envs.
