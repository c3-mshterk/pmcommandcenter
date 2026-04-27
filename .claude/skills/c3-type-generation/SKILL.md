---
name: c3-type-generation
description: Generate C3 types using the C3 AI MCP tools. Use this skill when the user asks you to create or modify C3 type definitions (.c3typ files). For documentation and comments on those types, follow the c3-type-documentation skill.
metadata:
  group:
    - common
  dependencies:
    - c3-type-documentation
---

# C3 Type Generation

This skill helps you generate C3 types using the C3 AI MCP tools. Use this skill when the user asks you to create or modify C3 type definitions (`.c3typ` files).

## Instructions

When the user requests creating or modifying C3 types:

1. **Always use MCP tools** - Never generate C3 types manually. Use the appropriate MCP tool:

   - `generate_new_c3_type_from_description` for new types
   - `edit_c3_type` for modifying existing types

2. **Provide sufficient context** - When calling MCP tools, include:

   - Clear description of the type and its purpose
   - Context about related types and the domain
   - Any specific requirements or constraints

3. **Review the generated type** - After the MCP tool generates the type definition:

   - Verify it matches the user's requirements
   - Check that field types and relationships are correct
   - Ensure required fields are marked with `!`

4. **Create the file** - Write the generated type definition to the appropriate location:

   - Entity types: `src/<TypeName>.c3typ`
   - Canonical types: `src/canonical/<TypeName>.c3typ`
   - Follow the project's directory structure conventions

5. **Handle relationships** - When types reference other types:

   - Use proper field types (e.g., `TypeName` for references, `[TypeName]` for collections)
   - Mark required reference fields with `!`
   - Consider inverse relationships when appropriate

6. **Document the `.c3typ` using `c3-type-documentation`** - Whenever you add or revise comments (type, fields, methods, annotations):

   - **Read and follow the `c3-type-documentation` skill** for tone, evidence-based claims, `{@link}` / `Type#field` syntax, platform standards (PS-series), and complete coverage of every field and method.
   - **If it is not installed**, discover it on the server and add it (`c3-mcp-cli add-skill c3-type-documentation`) before doing substantial documentation work.
   - MCP output may omit or only sketch comments; treat **`c3-type-documentation` as the source of truth** for documentation quality after generation.

## Best Practices

- Always use the MCP tools instead of manually writing C3 type definitions
- Include comprehensive context when calling MCP tools for better results
- Verify generated types before committing them
- Follow existing naming conventions in the codebase
- For any `.c3typ` documentation task, use **`c3-type-documentation`** (do not invent ad hoc doc rules)
