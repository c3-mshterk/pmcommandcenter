---
name: custom-c3-marp-slides
description: Create Marp slide decks using C3 AI branding style. Use when the user wants to create presentations, slide decks, or Marp slides. Ensures decks have at least 3 pages including title and logo pages with proper C3 AI branding, colors, and styling.
metadata:
  group:
    - custom
---

# C3 AI Marp Slide Deck Creation

Create professional Marp slide decks using the C3 AI branding style. All decks must include at least 3 pages: a title page, content slides, and a logo page.

## Skill Assets

This skill includes:

- **Template**: `.cursor/skills/custom-c3-marp-slides/assets/template.md` - Complete template with CSS styling
- **Logo**: `.cursor/skills/custom-c3-marp-slides/assets/c3Logo.png` - C3 AI logo for use in slide decks

When creating a new slide deck, copy the logo from the skill's assets to the appropriate location relative to where the deck will be saved.

## Prerequisites

To preview and export Marp slide decks:

1. **IDE Preview (Recommended)**: Install the [Marp for VS Code](https://marketplace.visualstudio.com/items?itemName=marp-team.marp-vscode) extension in Cursor or VS Code. This enables live preview directly in your editor.
2. **Export to PDF/PPTX**: Use the Marp extension's export feature (right-click → "Export Slide Deck") or install Marp CLI:
   ```bash
   npm install -g @marp-team/marp-cli
   marp deck.md -o deck.pdf
   ```

## Slide Deck Structure

Every slide deck must have:

1. **Title Page** - First slide with presentation title, author, and date
2. **Content Slides** - One or more slides with the main content
3. **Logo Page** - Final slide with centered C3 logo

**Minimum requirement**: 3 pages total (title + at least 1 content slide + logo)

## Template Structure

Use this base template structure for all slide decks:

```markdown
---
marp: true
theme: default
paginate: true
size: 16:9
backgroundColor: #ffffff
style: |
  /* ============================================
     CSS Variables
     ============================================ */

  /* C3 AI Brand Colors - Available for use throughout the presentation */
  :root {
    --c3-blue: #06a7e0;
    --c3-orange: #f79430;
    --c3-white: #ffffff;
    --c3-light-gray: #cbc8c7;
    --c3-green: #9ccd6c;
    --c3-gray: #8c8c8c;
    --c3-black: #1a1a1a;
  }

  /* ============================================
     Base Slide Styling
     ============================================ */

  /* Base slide styling - applies to all slides */
  section {
    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
    font-size: 24px;
    color: var(--c3-black);
    padding: 40px 60px;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
  }

  /* ============================================
     Typography
     ============================================ */

  /* Regular slide headers - applies to content slides */
  h1, h2 {
    font-weight: 600;
    color: var(--c3-black);
    margin-top: 0;
    margin-bottom: 20px;
  }

  h1 {
    font-size: 1.6em;
  }

  h2 {
    font-size: 1.5em;
  }

  h3 {
    font-size: 1.2em;
    font-weight: 600;
    color: var(--c3-black);
    margin-top: 0;
    margin-bottom: 10px;
  }

  /* Title slide main heading */
  section.title h1 {
    font-size: 2.4em;
    font-weight: 600;
    color: var(--c3-black);
    margin-top: 0em;
    margin-bottom: 0em;
  }

  /* Title slide subtitle */
  section.title h2 {
    font-size: 1.4em;
    font-weight: 600;
    color: var(--c3-black);
    margin-top: -0.5em;
    margin-bottom: 1.5em;
  }

  /* ============================================
     Layout Utilities
     ============================================ */

  /* Columns layout - creates a two-column grid layout */
  .columns {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2rem;
    align-items: start;
    flex: 1;
  }

  /* ============================================
     Content Elements
     ============================================ */

  /* List styling - unordered and ordered lists */
  ul, ol {
    margin: 10px 0;
    padding-left: 25px;
  }

  /* List item spacing */
  li {
    margin: 6px 0;
    line-height: 1.4;
  }

  /* Images - centers images and ensures responsive sizing */
  img {
    max-width: 100%;
    height: auto;
    display: block;
    margin-left: auto;
    margin-right: auto;
  }

  /* ============================================
     Slide-Specific Styling
     ============================================ */

  /* Title slide - centers content vertically and positions lower */
  section.title {
    justify-content: center;
    align-items: flex-start;
    padding-top: 180px;
  }

  /* Logo slide - centers content and hides footer elements */
  section.logo-slide {
    justify-content: center;
    align-items: center;
  }

  /* ============================================
     Footer Elements
     ============================================ */

  /* Page number and copyright - positioned at bottom left of each slide */
  section::after {
    content: attr(data-marpit-pagination) '\00a0\00a0|\00a0\00a0© 2026 C3.ai Inc. All Rights Reserved.';
    position: absolute;
    left: 40px;
    bottom: 15px;
    font-size: 0.4em;
    color: var(--c3-gray);
  }

  /* Footer logo - positioned at bottom right of regular slides */
  section::before {
    content: '';
    position: absolute;
    bottom: 15px;
    right: 40px;
    width: 50px;
    height: 20px;
    background-image: url('assets/c3Logo.png');
    background-size: contain;
    background-repeat: no-repeat;
    background-position: right center;
  }

  /* Title slide logo - larger logo positioned at top left */
  section.title::before {
    top: 160px;
    bottom: auto;
    left: 60px;
    right: auto;
    width: 150px;
    height: 55px;
    background-position: left center;
  }

  /* Hide footer logo on logo slide */
  section.logo-slide::before {
    display: none;
  }

  /* Hide page number on logo slide */
  section.logo-slide::after {
    display: none;
  }
---

<!-- _class: title -->
<!-- _paginate: false -->

# [Presentation Title]

**[Author Name]**
[Title/Role]
_[Date]_

---

## [Content Slide Title]

[Content here]

---

<!-- _class: logo-slide -->
<!-- _paginate: false -->

![w:400 center](assets/c3Logo.png)
```

## Creating a New Slide Deck

### Step 1: Determine File Location

Ask the user where they want to save the slide deck, or use a sensible default:

- If in a `slides/` directory, save there
- If no slides directory exists, create one or save in project root
- Use descriptive filenames with date prefix: `YYYY-MM-DD-Topic-Name.md`

### Step 2: Copy Logo Asset

The C3 logo is available in the skill's assets directory. When creating a slide deck:

1. **Determine the assets path** relative to where the deck will be saved:

   - If creating in `slides/` directory: `slides/assets/c3Logo.png`
   - If creating in project root: `assets/c3Logo.png`

2. **Copy the logo** from the skill's assets to the target location:

   ```bash
   # Example: If creating deck in slides/ directory
   mkdir -p slides/assets
   cp .cursor/skills/custom-c3-marp-slides/assets/c3Logo.png slides/assets/c3Logo.png
   ```

3. **Verify the logo path** in the CSS matches the relative path from the deck file location

### Step 3: Create the Slide Deck

1. **Start with the frontmatter** - Copy the complete CSS style block from the template
2. **Add title slide** with:
   - `<!-- _class: title -->`
   - `<!-- _paginate: false -->`
   - Main title as `# [Title]`
   - Author, role, and date below
3. **Add content slides** - At least one content slide with:
   - Slide title as `## [Title]`
   - Content (lists, paragraphs, images, etc.)
4. **Add logo slide** as the final slide with:
   - `<!-- _class: logo-slide -->`
   - `<!-- _paginate: false -->`
   - Centered logo image: `![w:400 center](assets/c3Logo.png)`

### Step 4: Validate Structure

Before completing, verify:

- ✅ At least 3 slides total (title + content + logo)
- ✅ Title slide has `class: title` and `paginate: false`
- ✅ Logo slide has `class: logo-slide` and `paginate: false`
- ✅ Logo path is correct relative to slide file location
- ✅ All CSS styling is included in frontmatter

## Slide Content Guidelines

### Title Slide Format

```markdown
<!-- _class: title -->
<!-- _paginate: false -->

# [Main Title]

**[Author Name]**
[Title/Role]
_[Date]_
```

### Content Slide Format

```markdown
---

## Slide Title

- Bullet point 1
- Bullet point 2
- Bullet point 3
```

### Using Columns

For two-column layouts:

```markdown
---

## Slide Title

<div class="columns">

<div>

### Left Column

- Content here

</div>

<div>

### Right Column

- Content here

</div>

</div>
```

### Using C3 Brand Colors

Reference colors in content using CSS variables:

- `var(--c3-blue)` - Primary blue (#06a7e0)
- `var(--c3-orange)` - Accent orange (#f79430)
- `var(--c3-green)` - Success green (#9ccd6c)
- `var(--c3-gray)` - Text gray (#8c8c8c)
- `var(--c3-light-gray)` - Light gray (#cbc8c7)
- `var(--c3-black)` - Primary text (#1a1a1a)
- `var(--c3-white)` - White background (#ffffff)

## Logo Asset Requirements

The C3 logo is located at `.cursor/skills/custom-c3-marp-slides/assets/c3Logo.png`. See **Step 2: Copy Logo Asset** above for detailed instructions on copying it to the correct location relative to your slide deck.

## Example: Complete Minimal Deck

```markdown
---
marp: true
theme: default
paginate: true
size: 16:9
backgroundColor: #ffffff
style: |
  [Full CSS from template above]
---

<!-- _class: title -->
<!-- _paginate: false -->

# My Presentation

**John Doe**
Data Scientist
_January 26, 2026_

---

## Overview

- Key point 1
- Key point 2
- Key point 3

---

<!-- _class: logo-slide -->
<!-- _paginate: false -->

![w:400 center](assets/c3Logo.png)
```

## Workflow

When creating a slide deck:

1. **Gather information**:

   - Presentation title
   - Author name and role
   - Date
   - Content topics/outline
   - Desired file location

2. **Set up assets**: Copy the logo per **Step 2: Copy Logo Asset** above

3. **Create the deck**:

   - Write complete frontmatter with CSS
   - Add title slide
   - Add content slides (minimum 1, but add as many as needed)
   - Add logo slide

4. **Validate** per **Step 4: Validate Structure** above

## When to Use This Skill

Use this skill when:

- ✅ User wants to create a presentation or slide deck
- ✅ User mentions Marp slides
- ✅ User wants to create slides with C3 AI branding
- ✅ User asks for a presentation template

Do not use for:

- ❌ Non-Marp slide formats (PowerPoint, Google Slides)
- ❌ Slides without C3 branding requirements
- ❌ Simple markdown documents (not presentations)
