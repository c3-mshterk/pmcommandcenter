# C3 AI Configuration Framework

Configuration in the C3 AI Platform is defined and managed through types that mix in **Config**. The framework has rules around how instances are keyed (Singleton, Nameable, Identifiable, UserSingleton), separate handling for secrets vs non-secrets, a fixed override hierarchy, and different lookup patterns. This instruction explains in words how the config framework works, what is allowed, what is not allowed, and how to avoid common failures. For API reference, code examples, and quick lookup (lookup tables, path notation, JS/Python snippets), use the **c3-config-framework** skill (check `available_skills` or `discover_skills`).

## When to Use This Instruction

- Defining a new configuration type (`.c3typ` mixing `Config`) or choosing how it is keyed (Singleton, Nameable/Identifiable, UserSingleton)
- Reading or writing config or secret values in implementation code (`.py`, `.js`)
- Setting or clearing values at a specific override level (APP, ENV, CLUSTER, ROOT, USER)
- Using nested config (ConfigChild) or seeded config from package metadata
- Troubleshooting config value not reflected, unauthorized errors, or wrong instance

---

## Key Concepts

### Config and how instances are keyed

**Config** is the abstract base type for all configuration. Config types mix **Config**; many also mix one of **Singleton**, **UserSingleton**, or a type that provides keying by id or name. The config key is **id** when the type mixes **Identifiable**; it is **name** when the type mixes **Nameable**. Config types keyed by id typically mix **Identified** (which mixes Identifiable and declares **forId**); those keyed by name typically mix **Named** (which mixes Nameable and declares **forName**). Do not mix two keying mixins on the same type (e.g. both Named and Identified).

### Classification and lookup

For the classifications covered here, lookup works as follows:

- **Singleton** — One instance per context (e.g. per app or per environment). The config key is the type name. You typically obtain it by calling inst() on the config type.
- **UserSingleton** — One instance per user per context. The platform returns the config for the **current user** when you use the usual lookup. Only that user can see or edit that instance; others see the default.
- **Identifiable** — One instance per id. The config key is the id field value. You typically obtain it by calling **forId** with the id (forId is declared on **Identified**, which mixes Identifiable).
- **Nameable** — One instance per name. The config key is the name field value. You typically obtain it by calling **forName** with the name (forName is declared on **Named**, which mixes Nameable).

Use the lookup that matches how the config is keyed: inst() for Singleton and UserSingleton, forId(id) for Identifiable, forName(name) for Nameable. **Never** use the wrong lookup (e.g. inst() for an Identifiable or Nameable config, or forId/forName for a Singleton or UserSingleton)—it typically returns the wrong instance or fails.

### Override hierarchy

Configs are **merged** from least specific to most specific. The order is: ROOT, then CLUSTER, then ENV, then APP, then USER. A value set at a more specific level overrides the same path at any less specific level. So if a value is set at ENV, it applies to all apps in that environment unless a value is set at APP or USER for the same path, in which case the more specific one wins.

Many set and clear APIs take an **override** parameter to specify which level you are writing to. When the API accepts an override, pass the intended level (e.g. APP, ENV, CLUSTER) so the write goes where you expect. Who can set at each level is fixed: APP can be set by users with app-level write permission; ENV requires Env Admin; CLUSTER requires Cluster Admin. Reading non-secret values is generally allowed for anyone with access to the config; reading **secret** values at ENV or CLUSTER may require admin depending on c3typ annotations.

### Secrets vs non-secrets

The framework separates **non-secret** and **secret** values. They are stored differently (secrets may be encrypted, e.g. via Vault) and use different APIs. Secret fields must be marked on the type with the annotation @config(secret=true).

A critical rule: **APIs that set non-secret values do not write secret fields.** If you use a non-secret write API for a path that refers to a secret field, the write is ignored. You must use the APIs intended for secrets for any field marked as secret. Do not mix the two: use only secret read/write APIs for secret fields.

### Single-path updates vs whole-object replace

The framework offers different write behaviors. Some APIs update **one path** (or a set of paths) at an override level and leave other keys at that level unchanged. Other APIs **replace the entire** config or secret JSON at that override level, which can wipe other keys you did not intend to change. Prefer single-path (or bounded) updates when changing one or a few fields so you do not accidentally clear other fields. Use whole-object replace only when you deliberately want to replace the full blob (e.g. initial bootstrap).

---

## What Is Allowed

- Mixing **Config** with one of: Singleton, UserSingleton, or Identifiable/Nameable (e.g. via Identified or Named, depending on how you want instances keyed).
- **Nested config** when each child type mixes **ConfigChild** parameterized with the parent config type. The parent config type then has fields whose types are these child types; access is by path (e.g. childField.childProp).
- **Seeded config** in package metadata. The path is repo, package, then config, then a folder (default is the config type name, overridable via annotation), then a config key. For Singleton the config key is the type name; for Identifiable it is the id; for Nameable it is the name. A reserved key underscore is used as a base that is merged with the specific config key when both exist. File content is treated as a JSON template with variable binding.
- **Restricting override levels** with annotations: you can set a minimum and maximum override level (e.g. forbid USER, or cap at ENV) so that values cannot be set outside that range.
- When a set or clear API accepts an **override** parameter, passing it so the write or clear applies to the intended level. Use the APIs intended for secrets for any field marked as secret.

---

## What Is Not Allowed

- **Mixing two keying mixins** on the same Config type (e.g. both Named and Identified, or Singleton and Named). Use one of Singleton, UserSingleton, or Identifiable/Nameable (typically via Identified or Named) per type.
- Using **non-secret write APIs** to set a secret field. Secret fields must be written with the APIs intended for secrets; the framework ignores non-secret writes for secret paths.
- Using **inst()** for Identifiable or Nameable config — use **forId(id)** for Identifiable (forId is on Identified) and **forName(name)** for Nameable (forName is on Named). Using forId or forName for Singleton or UserSingleton is also wrong.

---

## Common Patterns (in words)

**Singleton config with defaults and a secret.** Define a type that mixes Config and Singleton. Give non-secret fields default values if you want seed-like behavior; mark secret fields with the secret annotation. There is one instance per context. Override values at APP, ENV, or CLUSTER at runtime. Always use the secret read/write APIs for the secret fields; never use non-secret write APIs for them.

**Nested config with ConfigChild.** Define a parent config type (e.g. Singleton) with fields whose types are other config types. Each of those child types must mix ConfigChild parameterized with the parent type. You then read and write nested values by path (e.g. the path for a child’s property is parentField.childProp). The framework only accepts as nested config types that mix ConfigChild with the correct parent.

**Reading and setting values.** Obtain the config instance using the appropriate lookup (inst(), forId(id), or forName(name) depending on how the config is keyed), then use the read, set, and clear APIs on that instance. When a set or clear API accepts an override parameter, pass the intended level. For secret fields use only the APIs intended for secrets.

---

## Best Practices Checklist

- [ ] One keying mixin per Config type when using Singleton, Nameable/Identifiable, or UserSingleton; do not mix two.
- [ ] Prefer single-path (or bounded) updates when changing one or a few fields; avoid whole-object replace unless you intend to replace the full blob.
- [ ] When a set or clear API accepts an override parameter, pass the intended level.
- [ ] Mark secrets with the secret annotation and use only the APIs intended for secrets for those fields.
- [ ] Use the lookup that matches how the config is keyed: inst() for Singleton and UserSingleton; forId(id) for Identifiable; forName(name) for Nameable.

---

## Common Pitfalls & Solutions

**Value not reflected after set.** A set succeeds but a read returns the old value (or another node sees the old value). Cause: a more specific override already has a value, or in multi-node the cache is stale. Fix: use loadConfigOverride for the level you set to inspect raw values; in multi-node enable cache broadcast and call App.emptyAllCaches() after the set.

**Seeded config not showing expected values.** Values from package metadata are missing or wrong at runtime. Overrides at any level take precedence over seeded/defaults, or the package/version or config path does not match the seed location. Fix: check each override level with loadConfigOverride; ensure package versions and the config path (repo/package/config/folder/key) match.

**Secret value not updating.** A write to a secret field has no effect. Non-secret write APIs do not write secret fields. Fix: use the APIs intended for secrets for any field marked as secret.

**Wrong or null config instance (Identifiable/Nameable).** forId(id) or forName(name) returns null or wrong data, or inst() is used when the config is keyed by id or name. Cause: wrong key or wrong lookup. Fix: use the exact id or name and the matching lookup — inst() for Singleton and UserSingleton, forId(id) for Identifiable, forName(name) for Nameable. Confirm the Config type’s mixins (Identifiable vs Nameable) to know how it is keyed.

**Cannot set at ENV or CLUSTER.** Set at ENV or CLUSTER returns a permission error. Cause: caller is not Env Admin or Cluster Admin. Fix: use a user with Env Admin (for ENV) or Cluster Admin (for CLUSTER), or set at APP if app-level write is enough.

---

## Related Concepts

- **c3-config-framework skill:** API reference, type examples, lookup table, read/write/clear APIs, console snippets, and pitfalls. Use when you need code patterns or quick lookup; check `available_skills` or `discover_skills` for **c3-config-framework**.
- **Backend types and patterns:** @backend-c3.md
- **CRUD and record patterns:** @crud-c3.md
- **C3 docs:** [Config Framework](https://docs.c3.ai/docs/platform/latest/topic/config-framework), [FAQ Config](https://docs.c3.ai/docs/platform/latest/topic/faq-config), [User Singleton](https://docs.c3.ai/docs/platform/latest/topic/security-user-singleton)
