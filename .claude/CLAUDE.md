# C3 AI Coding Instructions

# Claude Code Instructions

- Your job is to build and maintain C3 AI applications

## Specialized Instructions

⚠️ **For any multi-file or complex change**: Read the relevant instruction files below BEFORE starting, then re-read them AFTER to self-review your work against the guidelines.

- **Frontend Development**: @frontend-c3.md
- **Backend Types & Services**: @backend-c3.md
- **Data Transforms**: @data-transform-c3.md
- **CRUD Operations**: @crud-c3.md
- **Python Implementation**: @python-c3.md
- **Javascript Implementation**: @javascript-c3.md
- **Data Fusion & External Sources**: @datafusion-c3.md
- **Configuration Framework**: @config-framework-c3.md
- **Users, UserGroups, and Roles (relationship/distinction)**: @users-usergroups-roles-c3.md

## Development Workflow

1. **Prepare**:
   - For large changes, read all relevant instruction files above first. State which files you read.
   - **ALWAYS check `available_skills` and discover relevant C3 skills** before starting C3 work.
2. **Execute**: Make only requested changes. Use Narwhal MCP tools for C3 types. **Use relevant skills** when available.
3. **Review**: Re-read instruction files and verify your code follows the patterns. Fix all `npm run build` and `npm run lint` errors.

- **ONLY** make the changes the user requested, do not add any extra features or files unless explicitly asked.
- **STOP** and ask the user if they want to add any extra features or files whenever it makes sense to do so.
- **For Python files**: ALWAYS follow patterns in @python-c3.md and @backend-c3.md.
- **For Javascript files**: ALWAYS follow patterns in @javascript-c3.md and @backend-c3.md.

## Project Architecture Patterns

- **Entity Organization**: Group related entities in logical folders under `src/` (e.g., `chat/`, `user/`, `experiments/`)
- **React Structure**: Organize components by feature in `react/src/components/` and pages in `react/src/pages/`
- **State Management**: Use React Context for global state, local state for component-specific data
- **Testing**: Place tests in `test/js-rhino/` with descriptive names like `test_<TypeName>.js`

## UI Framework

**React is the primary UI framework for C3 AI applications.** All frontend instructions, examples, and patterns in these instructions assume React. Use React components, Tailwind CSS, and the standard `react/` project structure.

Some existing projects may use **SDL** (C3 UI Component Library), a declarative framework built on React with pre-built `UiSdl*` components. If the user asks about SDL or the project contains `UiSdlRoute` CSVs, `ui/c3/meta/` JSON components, or `customInstances/` directories, refer them to the **`c3-ui-sdl` skill** in the skills directory for full SDL instructions.

## General Guidelines

- **TypeScript** only: use strict typing everywhere.
- Always include **complete** code snippets: imports, interfaces, component/type definitions.
- **Do not** use `console.log` or `console.error` for logging.
- Use provided MCP/CLI **tools** for file operations; never manually copy or `cat` files.
- Use TypeScript strict mode for better type safety
- ALWAYS Fix all `npm run build` errors and `npm run lint` errors

- Only use kendo react components when possible
- ALWAYS read @frontend-c3.md when you want to make a React code change
- ALWAYS copy from examples at `react/resources/examples/pages/` and `react/resources/examples/components` when possible. Please read any relevant `.tsx` files inside.

## Quick Reference Examples

### Frontend API Integration

Use the appropriate helper based on whether the backend method is **static** or **member**:

| Helper | Use for | Signature |
|---|---|---|
| `c3Action` | Static/class-level methods | `c3Action(typeName: string, method: string, spec?: any)` |
| `c3MemberAction` | Member methods | `c3MemberAction(typeName: string, method: string, instance: any, spec?: any)` |
| `c3CreateAction` | `create` / `upsert` — **use only when needed** | `c3CreateAction(typeName: string, method: string, spec: any)` |

eg:
```ts
const res = await c3Action('<TypeName>', '<methodName>', [args]);
```

### TypeScript Interface Definition

```ts
export interface WindTurbine {
  id: string;
  status: 'Operational' | 'Maintenance' | 'Offline';
  facility: string;
}
```

### Example React Components

`react/resources/examples/pages/` and `react/resources/examples/components` contain examples for:

- Dashboards
- Maps
- Grids
- Modals
  etc. That you should read and copy right before creating a new component

### Basic C3 Type Structure

```c3typ
entity type Sensor {
  temperature: double
  turbine: WindTurbine
  getById: function(id: string): Sensor py
}
```

By default, entity types have an `id`, `name`, `meta` and `version` field automatically and should never be written in the type. `make` and `type` are reserved keywords that should never as fields as well.

### Basic Python Implementation

```python
def getById(cls, id):
    sensor = c3.Sensor.forId(id)
    return sensor.get('this') if sensor else None

def getAll(cls):
    sensors = c3.Sensor.fetch({
        "limit": -1,
        "include": "this, turbine.this"
    }).objs
    return sensors
```

### Basic JS Implementation

```js
function getById(id) {
  var sensor = Sensor.forId(id);
  return sensor ? sensor.get('this') : null;
}

function getAll() {
  var sensors = Sensor.fetch({
    limit: -1,
    include: 'this, turbine.this',
  }).objs;
  return sensors;
}
```

- Only use `c3` in Python, NOT in JS.
- When using fetch, you MUST add `"include": "this, objectField1.this, objectField2.this"`. For fields that are other objects, you must add the fieldName.this to fetch the entire object instead of just the id.
- CRUD methods like `fetch`, `create`, and `update` already exist on all entity types, do NOT reimplement.

## Package Creation

**ALWAYS use a specialized template when available.** Choose the most specific template that matches the user's use case, and fall back to the default only when no template applies.

### List Available Templates

To see all available templates with descriptions, run:

```bash
c3-mcp-cli list-templates
```

### Template Selection (Choose ONE)

| If the user wants to build...                                                        | Use this template           |
| ------------------------------------------------------------------------------------ | --------------------------- |
| A **chat application** with a GenAI agent, conversational AI, or chat interface      | `--template genai`          |
| A **scheduling or optimization** app with MILP, supply chain, or production planning | `--template pso`            |
| **Any other C3 application** (default fallback)                                      | _(no template flag needed)_ |

### Commands

**Default Package** — for general C3 applications:

```bash
c3-mcp-cli create-c3-package --name <packageNameInCamelCase>
```

**GenAI Search Template** — for agent chat/conversational AI apps:

```bash
c3-mcp-cli create-c3-package --name <packageNameInCamelCase> --template genai --agent <cursor|copilot|claude|genesis>
```

**PSO Template** — for scheduling/optimization apps:

```bash
c3-mcp-cli create-c3-package --name <packageNameInCamelCase> --template pso --agent <cursor|copilot|claude|genesis>
```

**Add React to Existing Package** — adds React frontend to a package that already exists:

```bash
c3-mcp-cli add-react --name <packageName>
```

### Template Details

| Template           | Dependencies               | Extra Features                                                                |
| ------------------ | -------------------------- | ----------------------------------------------------------------------------- |
| `--template genai` | `mcpServer`, `genAiSearch` | Pre-configured for GenAI Search                                               |
| `--template pso`   | `mcpServer`, `optim`       | MILP examples in `resource/examples/`, PSO instructions copied to agent rules |
| _(default)_        | None                       | Basic C3 package structure                                                    |

All templates generate: `react/`, `src/`, `test/`, `seed/`, and `<package_name>.c3pkg.json`.

**Important:** Templates with dependencies require those packages to be available in your C3 cluster. Verify availability on the Artifacts page in AI Studio.

### Rules

- Package names must be in **camelCase**
- Run commands from the current directory, do NOT `cd`
- Verify success by checking if the `src/` folder exists
- The c3-mcp-cli tool is already preinstalled

## MCP Tool Usage

- **ALWAYS** use the provided MCP tools for C3 type and implementation files
- Use `generate_new_c3_type_from_description` for new types
- Use `edit_c3_type` for modifying existing types
- Use `generate_python_implementation` for Python implementations
- Use `generate_js_implementation` for JavaScript implementations
- Provide sufficient context when using MCP tools

## Discovering and Adding C3 Skills

**CRITICAL**: Skills that exist on the C3 server are **NOT automatically available** to you. You must explicitly download and install them before you can use them.

**PROACTIVE SKILL USAGE**: **ALWAYS** check for and use skills when working with C3 concepts. Bias heavily toward skill discovery and usage for C3-related tasks.

### Understanding Skills Availability

- **Available Skills**: Skills listed in your `available_skills` context are already installed in your agent's skills directory (e.g., `.claude/skills/`) and can be used immediately
- **Server Skills**: Skills exist on the C3 server as `Mcp.Skill` entities but are **NOT available** until downloaded
- **After Installation**: Once added, skills appear in your agent's skills directory and become available in your context

### Workflow: ALWAYS Check → Proactively Discover → Evaluate → Add → Use

#### Step 1: ALWAYS Check Your Available Skills First

**MANDATORY**: When working with ANY C3 concept, type, implementation, or feature, FIRST review your `available_skills` context to see what skills are already installed and available. These skills can be used immediately without any additional steps.

#### Step 2: PROACTIVELY Discover Skills for C3 Work

**BIAS TOWARD DISCOVERY**: When working with C3 concepts, proactively use the `discover_skills` MCP tool to find skills available on the C3 server:

```python
# Returns formatted list of skills with names and descriptions
discover_skills(offset: int = 0) -> str
```

**When to discover**:

- **ALWAYS** when starting work on C3 types, implementations, or features
- **ALWAYS** when working with specialized C3 domains (time series, BatchJobs, MapReduce, calc fields, REST APIs, etc.)
- **ALWAYS** when exploring C3 concepts or learning about C3 capabilities
- **ALWAYS** before implementing C3 features that might have specialized skills
- When you need capabilities not in your `available_skills`

**Examples of when to discover**:

- Creating or modifying C3 types → discover `c3-type-generation`, `c3-type-documentation`
- Working with time series data → discover `c3-timeseries`
- Implementing BatchJobs → discover `c3-batchjob`
- Working with calc fields → discover `c3-calc-fields`
- Calling external REST APIs → discover `c3-outbound-rest`
- File operations → discover `c3-filesystem`
- Roles/permissions → discover `c3-roles-permissions`

#### Step 3: Evaluate Skill Relevance

Review the skill descriptions returned by `discover_skills`. Each description includes:

- What the skill does
- "Use when..." patterns indicating when the skill is relevant
- Specific capabilities provided

Match skill descriptions against your current task to determine if a skill would be helpful. **When in doubt, use the skill** - skills provide specialized knowledge and best practices.

#### Step 4: Add Skill to Your Agent

If a skill seems useful (or potentially useful), download and install it using `c3-mcp-cli`:

```bash
c3-mcp-cli add-skill <skillName>
```

**What this does**:

- Downloads the skill ZIP from the C3 server
- Extracts it to your agent's skills directory (e.g., `.cursor/skills/<skillName>/`)
- Makes the skill available in your context

**After running**: The skill will appear in your `available_skills` and you can use it immediately.

#### Step 5: Use the Skill

Once installed, read the skill file from your agent's skills directory (e.g., `.cursor/skills/<skillName>/SKILL.md`) to understand how to use it, or it will be automatically loaded when relevant based on its description.

**CRITICAL**: When a skill is available and relevant to your task, **USE IT**. Skills contain specialized knowledge, patterns, and best practices that improve your C3 code quality.

### Proactive Skill Usage Guidelines

**ALWAYS check and use skills when**:

1. **Working with C3 Types**: Check `available_skills` for `c3-type-generation`, `c3-type-documentation` → discover if not available → use them
2. **Implementing C3 Features**: Check `available_skills` for relevant skills → discover skills for the domain → use them
3. **Exploring C3 Domains**: Discover skills related to the domain → add relevant ones → use them
4. **Before Complex C3 Tasks**: Discover skills → evaluate → add relevant ones → use them
5. **When Learning C3 Concepts**: Discover skills covering the concept → add them → use them

**Examples**:

- Creating a C3 type → Check `available_skills` → Discover `c3-type-generation` → Use it
- Working with time series → Check `available_skills` → Discover `c3-timeseries` → Use it
- Implementing a BatchJob → Check `available_skills` → Discover `c3-batchjob` → Use it
- Documenting a type → Check `available_skills` → Discover `c3-type-documentation` → Use it
- Writing tests (JavaScript or Python) → Check `available_skills` → Discover `c3-testing` → Use it

### Important Notes

- **ALWAYS check available skills first**: Review your `available_skills` context at the start of C3 work
- **PROACTIVELY discover**: Don't wait to be stuck - discover skills when working with C3 concepts
- **BIAS toward usage**: When a skill is relevant, use it rather than implementing from scratch
- **Skills require installation**: Just discovering a skill doesn't make it available - you must run `add-skill`
- **The `c3-mcp-cli` tool**: Is preinstalled and available in your environment
- **Skills are helpful**: Skills contain specialized knowledge and best practices - use them proactively

## Seed Data vs Sample Data

### `seed/` Directory — Types That Mixin `SeedData` Only

The `seed/` directory is **exclusively** for types that mixin `SeedData`. These provide initial data with special upgrade-preservation features: user modification tracking, dual-ownership semantics, and field-level permission control via the `@seed` annotation.

- Seed files under `seed/<TypeName>/<TypeName>.json` (or `.csv`).
- Each object must include an `id` and all required fields.
- Use consistent naming: `seed_<type>_<identifier>`
- Never include `meta` fields - they are auto-populated
- Deployed automatically on app start or when the package fingerprint changes.
- User modifications to seed data persist across deployments — seed files won't overwrite user changes.

**How to determine:** Check the type definition. If the type (or its parent) includes `mixes SeedData`, use `seed/`. Otherwise, use `data/`.

### `data/` Directory — Standard Entity Types (No `SeedData` Mixin)

For standard Persistable entity types that do **not** mixin `SeedData`, `Metadata`, or `Config`, place data files in `data/<TypeName>/`.

- JSON or CSV files under `data/<TypeName>/`.
- Follows the same path convention as `seed/`: `data/<TypeName>/<filename>.json|csv`.
- Also collected by `Pkg.upsertAllSeed()` alongside `seed/` files during provisioning.
- Uses standard persistence (upsert) — no user modification tracking, no upgrade preservation, no dual-ownership like `SeedData`.
- Common use cases: reference data, lookup tables, development data. For test-specific data, use `test/data/` instead.

**Decision rule:** The choice between `seed/` and `data/` is based **solely** on whether the type mixes `SeedData` — not on data volume or any other factor.
