---
name: c3-oidc
description: Set up single sign-on (SSO) for C3 applications using identity providers like Okta or Azure AD.
keywords:
  - single sign-on
  - sso
  - login
  - configure login
  - set up login
  - authentication
  - configure authentication
  - okta
  - azure ad
  - entra id
  - identity provider
  - oidc
  - group mapping
  - user login not working
  - redirect loop
  - access denied after login
  - let users log in
  - user authentication
metadata:
  group:
    - custom
---

# C3 Single Sign-On (SSO) Setup

This skill helps you configure single sign-on so users can log into C3 applications using their company credentials (Okta, Azure AD, etc.) instead of separate C3 passwords.

## When to Use This Skill

- Setting up SSO for a new C3 application
- Connecting Okta, Azure AD, or another identity provider to C3
- Mapping identity provider groups to C3 roles
- Troubleshooting login issues (redirect loops, access denied, groups not syncing)

## Prerequisites (What You Need Before Starting)

1. **ClusterAdmin access** - You need the `C3.ClusterAdmin` role to configure SSO
2. **Registered domain** - Your app URL domain (e.g., `myapp.c3.ai`) must already be registered with C3 Operations. You cannot use a made-up domain.
3. **Identity provider access** - Admin access to your Okta/Azure AD portal to create an application
4. **Whitelisted URL** - Your app URL must be whitelisted by Operations before configuring SSO

## How SSO Works (The Big Picture)

1. User visits your C3 application URL
2. C3 redirects them to your identity provider (Okta/Azure AD)
3. User logs in with their company credentials
4. Identity provider redirects back to C3 with user info
5. C3 creates/updates the user and assigns roles based on their groups

## Quick Start

Once you have your identity provider application created (Client ID, Client Secret, Discovery URL), here's the code to configure C3:

### 1. Import OIDC Configuration

```javascript
var hostname = 'myapp.c3.ai'; // Your registered domain
var discoveryUrl = 'https://login.microsoftonline.com/<tenant-id>/v2.0/.well-known/openid-configuration';

var client = OidcIdpClient.make({
  clientId: '<your-client-id>',
  redirectUri: 'https://' + hostname + '/oidc/login',
});

var config = OidcIdpConfig.importFromDiscoveryUrl(hostname, discoveryUrl, client, 'form_post');
```

### 2. Set Required Configuration

```javascript
// Trust your domain
config.setConfigValue('trustedApplicationHosts', Array.of(hostname), ConfigOverride.APP);

// Auto-create users on first login
config.setConfigValue('jitUserCreation', true, ConfigOverride.APP);

// Request these scopes
config.setConfigValue('scopes', Array.of('openid', 'email', 'profile', 'groups'), ConfigOverride.APP);

// Use Authorization Code flow (recommended)
config.setConfigValue('flowKind', OidcAuthFlowKind.AUTHORIZATION_CODE, ConfigOverride.APP);

// Set your client secret
config.setSecretValue('clientSecret', '<your-client-secret>', ConfigOverride.APP);
```

### 3. Map IdP Groups to C3 Roles

```javascript
// Map "Engineering-Team" group from IdP to C3.Developer role
UserGroup.forId('C3.Developer').addIdpGroupForIdp(OidcIdpConfig.forId('myapp.c3.ai'), 'Engineering-Team');
```

### 4. Verify Your Setup

```javascript
// After logging in, check your user info
User.myUser(); // Your user record
User.myUser().groups; // C3 roles assigned
User.myUser().idpGroups; // Groups received from IdP
```

## Setup Steps (High-Level)

### Step 1: Get Your Domain Ready

- Request a domain from C3 Operations (e.g., `myapp.c3.ai`)
- Wait for the domain to be registered and whitelisted
- You cannot proceed until this is done

### Step 2: Create Application in Identity Provider

- **For Okta**: Create an OIDC Web Application → [See Okta Setup Guide](references/okta-oidc.md)
- **For Azure AD**: Register an App in Microsoft Entra ID → [See Azure Setup Guide](references/azure-oidc.md)
- Copy the Client ID, Client Secret, and Discovery URL

### Step 3: Configure C3

- Create an AppUrl in C3 for your domain
- Import the OIDC configuration from your identity provider
- Set required config values (scopes, trusted hosts, etc.)
- See [Configuration Reference](references/oidc-authentication.md) for code examples

### Step 4: Map Groups to Roles

- Decide which identity provider groups should get which C3 roles
- Map each group using `UserGroup.forId(...).addIdpGroupForIdp(...)`
- Example: "Okta-Developers" group → "C3.Developer" role

### Step 5: Test the Login

- Open an incognito browser window
- Navigate to your app URL
- Verify you're redirected to your identity provider
- Log in and verify you're redirected back to C3
- Check `User.myUser()` to verify your roles

## Common Issues and Solutions

### "I get a redirect loop"

- Check that `trustedApplicationHosts` includes your domain
- Verify the redirect URI in your identity provider matches exactly

### "I can log in but have no permissions"

- Check if your identity provider groups are mapped to C3 roles
- Run `User.myUser().idpGroups` to see what groups C3 received
- Run `User.myUser().groups` to see your actual C3 roles

### "Groups aren't syncing from identity provider"

- Ensure your IdP is configured to send groups in the token
- Check if you need the `groups` scope in your configuration
- For Azure AD, verify `groupMembershipClaims` is set in the manifest

### "I need to use a custom claim name for groups"

- Some identity providers use non-standard claim names (e.g., `roles` instead of `groups`)
- You can configure C3 to read from a different claim name
- See [Custom Claims Configuration](references/oidc-authentication.md#custom-fields-on-oidcidtoken)

## Key Concepts

- **Identity Provider (IdP)**: The system that verifies user identity (Okta, Azure AD, etc.)
- **OIDC**: OpenID Connect - the protocol used for SSO
- **Groups → Roles**: IdP groups are mapped to C3 UserGroups (roles)
- **Source of Truth**: Either C3 or the IdP manages user roles (usually the IdP)

## Reference Documentation

- [Okta Integration Guide](references/okta-oidc.md) - Step-by-step Okta setup with code
- [Azure AD Integration Guide](references/azure-oidc.md) - Step-by-step Azure setup with code
- [OIDC Configuration Reference](references/oidc-authentication.md) - All configuration options
- [UserInfo Endpoint](references/userinfo-endpoint.md) - Fetching additional user claims
