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
*[Date]*

---

## [Content Slide Title]

[Content here]

---

<!-- _class: logo-slide -->
<!-- _paginate: false -->

![w:400 center](assets/c3Logo.png)

<!-- 
Note: The logo at assets/c3Logo.png must be copied from the skill's assets directory
(.cursor/skills/custom-c3-marp-slides/assets/c3Logo.png) to match this relative path.
-->
