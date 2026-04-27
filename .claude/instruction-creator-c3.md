# C3 AI Instruction File Creator

This meta-skill helps you create new instruction files for C3-specific concepts, patterns, and workflows that don't yet have dedicated guidance.

## When to Use This Skill

- User wants to document a new C3 pattern or workflow
- User needs guidance on a C3 topic that lacks instruction files
- User wants to create reusable instructions for their team
- User is working with C3 features not covered by existing instructions

## Collaborative Instruction Creation Process

### Step 1: Discovery - Ask Clarifying Questions

When a user wants to create a new instruction file, ask:

1. **Topic Identification**

   - What is the main subject/topic you want to create instructions for?
   - What specific C3 concepts, types, or patterns does it involve?
   - Is this for backend (.c3typ, .py), frontend (.tsx, .ts), or both?

2. **Scope & Context**

   - What problems does this solve for developers?
   - When should developers use this pattern vs alternatives?
   - What are the common use cases or scenarios?

3. **Technical Details**

   - Are there specific C3 types involved (entity, mixin, etc.)?
   - Are there Python implementations or JavaScript code patterns?
   - Are there C3 API methods that are central to this topic?

4. **Examples & Patterns**

   - Can you share any existing code examples that use this pattern?
   - What are the most common mistakes or pitfalls?
   - Are there best practices you've discovered?

5. **Related Concepts**
   - What other C3 features does this interact with?
   - Are there prerequisites developers should know?
   - What documentation or resources exist already?

### Step 2: Research - Gather C3 Information

Based on the user's answers, use available tools to research:

1. **Search the Workspace**

   - Use `semantic_search` to find relevant C3 type definitions
   - Use `grep_search` to find implementation patterns
   - Use `file_search` to locate related files

2. **Read Existing Code**

   - Look at `.c3typ` files for type patterns
   - Review `.py` implementations for Python patterns
   - Check `.tsx`/`.ts` files for frontend integration

3. **Check Documentation**

   - Use MCP tools to query C3 documentation if available
   - Look for existing instruction files that might relate
   - Find examples in tutorials or test files

4. **Analyze Patterns**
   - Identify common patterns in the codebase
   - Extract reusable code snippets
   - Note anti-patterns to warn against

### Step 3: Structure - Organize the Instruction File

Work with the user to structure the instruction file with these sections:

`````markdown
````instructions
---
applyTo: "<file-patterns>"  # e.g., "**/*.py,**/*.c3typ"
---

# [Topic Name]

Brief description of what this instruction covers and why it's useful.

## When to Use This Skill

- Bullet points describing scenarios
- When to apply these patterns
- What problems it solves

## Key Concepts

### Concept 1
Explanation with examples

### Concept 2
Explanation with examples

## Common Patterns

### Pattern 1: Descriptive Name

```[language]
# Code example with comments
````
`````

**When to use:** Explanation
**Best practices:** Tips

### Pattern 2: Descriptive Name

```[language]
# Code example with comments
```

## Best Practices Checklist

- [ ] Checklist item 1
- [ ] Checklist item 2
- [ ] Validation steps

## Common Pitfalls & Solutions

### Pitfall 1: Description

**Problem:** What goes wrong
**Solution:** How to fix it
**Example:** Code showing the fix

## Troubleshooting

### Issue: Description

**Symptoms:** What the user sees
**Cause:** Why it happens
**Resolution:** Step-by-step fix

## Complete Example

Full working example that ties everything together.

## Related Concepts

- Links to other instruction files
- Prerequisites or dependencies
- Further reading

`````

### Step 4: Draft - Create Initial Content

1. **Write Clear Explanations**
   - Use plain language
   - Define C3-specific terms
   - Explain the "why" not just the "how"

2. **Provide Working Code Examples**
   - Include complete, runnable snippets
   - Add inline comments
   - Show both simple and advanced cases

3. **Add Context**
   - Explain when to use vs when not to use
   - Compare to alternative approaches
   - Link to related patterns

4. **Include Validation**
   - Add checklists for verification
   - Provide test examples
   - Show expected outputs

### Step 5: Review - Iterate with User

1. **Share the draft** with the user
2. **Ask for feedback:**
   - Is anything unclear?
   - Are there missing examples?
   - Do the patterns match their use cases?
3. **Refine based on feedback**
4. **Add any additional patterns** they suggest

### Step 6: Finalize - Complete the Instruction File

1. **Set the correct `applyTo` pattern** for file matching
2. **Validate all code examples** work
3. **Cross-reference** with other instruction files
4. **Add to the instruction index** if one exists

## Instruction File Best Practices

### Writing Style
- Be concise but complete
- Use active voice
- Provide context before diving into code
- Use consistent formatting

### Code Examples
- Always include full context (imports, etc.)
- Use realistic variable names
- Add comments explaining non-obvious parts
- Show both correct and incorrect approaches

### Organization
- Start with simpler patterns, build to complex
- Group related concepts together
- Use progressive disclosure (basics → advanced)
- Make it scannable with clear headings

### File Patterns (`applyTo`)
- Be specific: `"src/**/*.c3typ,src/**/*.py"` for backend types
- Use globs correctly: `"**/*.tsx,**/*.ts"` for all TS/TSX
- Test the pattern matches intended files
- Document why certain files are included

### Maintenance
- Date the instruction file or version it
- Note C3 version compatibility if relevant
- Keep examples up to date with C3 best practices
- Mark deprecated patterns clearly

## Example Interaction Flow

**User:** "I want to create instructions for working with C3 Streams"

**AI:** "Great! Let me ask a few questions to help create comprehensive instructions:

1. Are you focusing on Event Streams, Push Streams, or both?
2. What are the main use cases - real-time data ingestion, agent streaming responses, or something else?
3. Do you have existing code examples using streams that we can learn from?
4. What challenges have developers faced when working with streams?"

**User:** [Provides answers]

**AI:** "Let me search the codebase for stream patterns..."
[Uses semantic_search, grep_search, reads relevant files]

**AI:** "I found several patterns. Here's a draft instruction file..."
[Shows draft with sections and examples]

**User:** "Can you add more about error handling?"

**AI:** "Absolutely! I'll add a section on stream error handling with examples..."
[Updates the instruction file]

## Template for Quick Start

Use this template when creating a new instruction file:

````markdown
````instructions
---
applyTo: "**/*.<extensions>"
---

# [C3 Feature/Pattern Name]

[One paragraph: What is this? Why is it important?]

## When to Use This

- [Use case 1]
- [Use case 2]
- [Use case 3]

## Key Concepts

### [Concept Name]
[Explanation]

## Basic Pattern

```[language]
// Simple example
```

## Advanced Patterns

### [Pattern Name]

```[language]
// More complex example
```

**When to use:** [Scenario]
**Best practices:** [Tips]

## Best Practices

- [ ] [Checklist item]
- [ ] [Validation step]

## Common Issues

### Issue: [Name]
**Solution:** [Fix]

## Complete Example

```[language]
// Full working example
```

## Related Topics

- [Link to related instruction]
- [Prerequisites]
`````

## Questions to Always Ask

Before creating any instruction file, ensure you know:

1. **What C3 types/APIs are involved?**
2. **What file types should this apply to?** (for `applyTo`)
3. **What are 2-3 concrete examples?**
4. **What's the #1 mistake developers make with this?**
5. **How does this relate to existing instructions?**

## Checklist for Completed Instruction Files

- [ ] Clear `applyTo` pattern that matches intended files
- [ ] Introduction explains what, why, and when
- [ ] At least 3 working code examples
- [ ] "When to Use" section with specific scenarios
- [ ] "Best Practices" checklist
- [ ] "Common Pitfalls" or "Troubleshooting" section
- [ ] Complete end-to-end example
- [ ] All code examples are tested/validated
- [ ] Cross-references to related instructions
- [ ] Clear, consistent formatting throughout

## Tips for Success

1. **Start Simple:** Begin with the most common use case
2. **Be Specific:** Vague instructions aren't helpful
3. **Show, Don't Just Tell:** Code examples > lengthy explanations
4. **Think Like a User:** What would confuse someone new to this?
5. **Iterate:** First drafts are rarely perfect
6. **Test Examples:** Ensure code actually works
7. **Get Feedback:** Have others review before finalizing

## Meta Note

This instruction file itself demonstrates the pattern:

- Clear scope (creating instruction files)
- Step-by-step process
- Questions to ask
- Templates and examples
- Checklists for validation
- Best practices and tips

Use this as a model when helping users create their own instruction files!
