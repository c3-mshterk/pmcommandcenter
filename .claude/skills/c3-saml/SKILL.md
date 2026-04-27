---
name: c3-saml
description: |
  Work with C3 AI SAML 2.0 SSO, IdP configuration, and assertion mapping. Use when the agent needs to: (1) Set up SP-initiated SAML SSO and generate SP metadata (Saml.generateSpSsoDescriptor, Saml.generateSpSsoArtifacts), (2) Configure ACS URLs, attribute keys (SamlAssertionAttributeKeys), or custom IdP to User field mappings, (3) Register an IdP with C3 and configure IdP-specific settings (Entra ID, GCP), (4) Map IdP groups to C3 UserGroups (UserGroup.addIdpGroupForIdp with SamlIdpConfig), (5) Handle encrypted SAML assertions (CryptoPrivateKey, Saml.updateSpKeyPair), (6) Troubleshoot SAML login, group mapping, or attribute recognition.
metadata:
  group:
    - custom
---

# C3 SAML SSO

Configure Security Assertion Markup Language (SAML) 2.0 single sign-on with the C3 AI platform. The platform supports **Service Provider–initiated** SAML SSO.

## Core Concepts

- **SP-initiated**: C3 creates a SAML request and redirects the user to the IdP; after authentication the IdP sends a SAML response to the C3 ACS URL.
- **ACS URL**: Assertion Consumer Service URL—where the IdP sends the SAML response. Must match the level of configuration (cluster / env / app).
- **SamlIdpConfig**: Config entity keyed by app URL (FQDN); holds SAML settings, attribute keys, and is used for IdP group mapping.

### ACS URL by configuration level

| Level       | ACS URL pattern                     |
| ----------- | ----------------------------------- |
| Cluster     | `https://<AppUrl>/c3/c3/saml/login` |
| Environment | `https://<AppUrl>/c3/saml/login`    |
| Application | `https://<AppUrl>/saml/login`       |

## Quick Reference

### Generate SP SSO descriptor (give to IdP admin)

```javascript
var spec = SpSsoDescriptorSpec.make({ acsUrl: 'https://<AppUrl>/c3/c3/saml/login' });
var resp = Saml.generateSpSsoDescriptor(spec);
// resp is XML to provide to IdP for app registration
```

### Register IdP with C3 (SP-initiated)

1. Upload IdP SAML metadata XML via Console: **Tools > Load File**, destination **File System**, mount `/`.
   Ensure to track which file was uploaded and save to variable `samlFile` to be used when generating the artifacts

2. Run (cluster-level example):

```javascript
var acsUrl = 'https://<AppUrl>/c3/c3/saml/login';
var fqdn = '<AppUrl>';
var env = '<c3env>';
var app = '<c3app>';
var compressRequest = false;
var hasExternalDns = true;
Saml.generateSpSsoArtifacts(samlFile, acsUrl, fqdn, env, app, compressRequest, hasExternalDns, '<OVERRIDE>');
// With cluster override: append ConfigOverride.CLUSTER as last argument and replace "<OVERRIDE>"
```

### Set default access group

```javascript
var config = SamlIdpConfig.make(fqdn).getConfig();
config.setConfigValue('defaultGroupId', '<id of user group>');
```

### Map IdP groups to C3 UserGroups

```javascript
var samlConfig = SamlIdpConfig.forId('<appUrl>');
var idpGroup = '<idp group name>';
UserGroup.forId('<C3UserGroupId>').addIdpGroupForIdp(samlConfig, idpGroup);

// Remove mapping (idpGroup optional; omit to remove all for that Idp)
UserGroup.forId('<C3UserGroupId>').removeIdpGroupForIdp(samlConfig, idpGroup);
```

### Custom attribute keys (IdP → C3)

IdP attribute names often differ; map them via `SamlAssertionAttributeKeys` on `SamlSettings` (e.g. `settings.attributeKeys`). Example for Azure-style claims:

```javascript
var samlConfig = SamlIdpConfig.forId('<appUrl>');
var ak = {
  groups: 'http://schemas.microsoft.com/ws/2008/06/identity/claims/groups',
  email: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
  firstName: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname',
  lastName: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname',
};
samlConfig.setConfigValue('settings.attributeKeys', ak, '<configLevel>');
```

The platform expects IdP group membership in the **`groups`** attribute (SAML attribute name configurable via attribute keys).

## IdP-specific settings

### Microsoft Entra ID

```javascript
var config = SamlIdpConfig.forId('<AppUrl>');
var settings = config.settings;
settings = settings.withField('spPostBinding', true);
settings = settings.withField('forcePostBinding', true);
settings = settings.withField('compressRequest', false);
settings = settings.withField('compressLogoutRequest', true);
config.setConfigValue('settings', settings);
```

### GCP SAML (cluster-level)

After `Saml.generateSpSsoArtifacts(..., ConfigOverride.CLUSTER)`:

```javascript
SamlIdpConfig.make(fqdn).setConfigValue('settings.compressRequest', false, ConfigOverride.CLUSTER);
SamlIdpConfig.make(fqdn).setConfigValue('settings.forcePostBinding', true, ConfigOverride.CLUSTER);
SamlIdpConfig.make(fqdn).setConfigValue('settings.spPostBinding', true, ConfigOverride.CLUSTER);
```

GCP: set ACS URL to `https://<CLUSTERURL>/c3/c3/saml/login`, Entity ID = cluster URL. Map Google Directory `Primary email` → `email` and group membership → attribute **`groups`** (lowercase).

## Encrypted SAML assertions

- IdP encrypts the assertion with the SP’s **public** key; C3 decrypts with the corresponding **private** key.
- By default, the key used is the `CryptoPrivateKey` whose id is the **fully qualified domain name**. Provision it via `CryptoPrivateKey.setSecret` (and optional `CryptoPrivateKey.passphrase`).
- To use a different key: call `Saml.updateSpKeyPair` with the desired key id; then C3 will use that key to decrypt.

## SAML assertion group format (IdP requirement)

IdP must send group membership in an attribute named `groups` (after attribute key mapping). Example SAML attribute statement:

```xml
<saml2:Attribute Name="groups" NameFormat="urn:oasis:names:tc:SAML:2.0:attrname-format:unspecified">
    <saml2:AttributeValue>ReliabilityEngineer</saml2:AttributeValue>
    <saml2:AttributeValue>AdministerModelOperations</saml2:AttributeValue>
</saml2:Attribute>
```

## Related types

- **Saml** – static helpers: `generateSpSsoDescriptor`, `generateSpSsoArtifacts`, `updateSpKeyPair`, `cleanUpArtifacts`
- **SamlIdpConfig** – config by app URL; `getConfig()`, `setConfigValue()`, `settings` (SamlSettings)
- **SpSsoDescriptorSpec** – spec for `generateSpSsoDescriptor` (e.g. `acsUrl`)
- **SamlSettings** / **SamlAssertionAttributeKeys** – attribute key mapping, binding, compression options
- **UserGroup** – `addIdpGroupForIdp(idpConfig, idpGroupName)`, `removeIdpGroupForIdp(idpConfig, idpGroupName)`
- **CryptoPrivateKey** / **CryptoPublicKey** – for decrypting encrypted assertions

## SamlAssertionAttributeKeys

Maps IdP SAML attribute names/URIs to C3 names. Set via `SamlIdpConfig` → `settings.attributeKeys`. Fields: **groups** (default `"groups"`), **email**, **roles**, **firstName**, **lastName**, and **customMappings** (map of SAML attribute name → User field name for extra User fields). Values are the attribute names or URIs the IdP sends (e.g. Azure claim URIs). See [references/saml-api-patterns.md](references/saml-api-patterns.md#samlassertionattributekeys) for the full table and examples.

## Detailed reference

For full API patterns, parameter details, SamlAssertionAttributeKeys, and cleanup, see [references/saml-api-patterns.md](references/saml-api-patterns.md).
