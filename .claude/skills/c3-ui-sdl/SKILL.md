---
name: c3-ui-sdl
description: >
  C3 AI SDL (UI Component Library) development skill. SDL is C3's declarative UI
  framework built on React, providing pre-built data-connected components (UiSdl*
  types) configurable via JSON or extendable with custom TSX. Use when building SDL
  applications with JSON component instances in ui/c3/meta/, custom TSX components
  in ui/c3/src/customInstances/, UiSdlRoute CSV routing in metadata/UiSdlRoute/,
  Kendo React components with C3 theming (c3-kendo-wrapper), SCSS styling in
  src/ui/styling/ imported via @c3/ui/, and Redux state via UiSdlConnected. Use this
  skill when the project contains UiSdlRoute CSVs, customInstances directories, or
  the user explicitly mentions SDL development.
---

# C3 AI SDL UI Development

This skill provides guidance for building C3 applications using the SDL (Standard Design Language) UI framework. SDL is an alternative to React for C3 applications that uses a specific package structure with TSX components and Kendo React integration.

## SDL Documentation Search

Use the **`search_c3_documentation`** MCP tool to search the SDL documentation for answers to SDL-specific questions. This tool has access to comprehensive SDL reference documentation and should be your first stop for any SDL question not covered in this skill.

## SDL Application Overview

SDL applications in C3 use a specific package structure that prioritizes TSX components over JSON components, leverages Kendo React components with built-in C3 theming, and follows modern React patterns for building data-driven applications.

## SDL Application Architecture

- **TSX Components**: Prefer TSX components in `ui/c3/src/customInstances/` over JSON components
- **Kendo React**: Use Kendo React components with built-in C3 theming (wrap with `c3-kendo-wrapper`)
- **Custom Styling**: Place SCSS files in `src/ui/styling/` and import with `@c3/ui/` alias
- **Route Definition**: Define routes in `metadata/UiSdlRoute/*.csv`

## Package Structure for SDL Applications

```
mySDLApp/
├── mySDLApp.c3pkg.json              # Package manifest
├── src/                             # C3 types and implementations
│   ├── MyEntity.c3typ               # Entity type definitions
│   ├── MyEntity.py                  # Python implementations
│   └── ui/styling/                  # Custom SCSS for components
│       └── MyComponent.scss
├── ui/                             # UI components and assets
│   ├── content/                    # Static web assets
│   └── c3/                         # C3 UI framework namespace
│       ├── meta/                   # JSON components (when needed)
│       └── src/customInstances/    # TSX components (PREFERRED)
│           └── MyApp.MyPage.tsx
├── metadata/                       # Routes, translations, configuration
│   ├── UiSdlRoute/
│   │   └── routes.csv
│   └── Translation/
│       └── en.csv
├── test/                          # Test files
│   └── ts-c3ui-browser/           # TypeScript tests
├── seed/                          # Seed data (types that mixin SeedData)
├── data/                          # Data for standard Persistable entity types
└── config/                        # Configuration files
```

## UI Development Philosophy - TSX PREFERRED

**DEFAULT for NEW components**: When creating new UI components, prefer custom React (.tsx) implementations in `ui/c3/src/customInstances/`.

### Implementation Priority

1. **PREFERRED**: Create `.tsx` files in `ui/c3/src/customInstances/` for new components
2. **ACCEPTABLE**: Create/modify JSON components in `ui/c3/meta/` when:
   - User explicitly requests JSON components
   - Working with existing JSON components
   - Extending existing JSON-based patterns
   - Legacy component maintenance required

### TSX Component Guidelines

**Component Structure:**

1. **PREFERRED**: Use Kendo React components WITHOUT any custom styles
2. **ACCEPTABLE**: Use HTML element tags when Kendo components don't fit

**Why Kendo is Preferred:**

- C3 Theming is provided out of the box for Kendo components
- Layout components and composition of Kendo components can be used without custom styles

**Naming Convention:** `{targetModuleName}.{targetPageName}.tsx`

- `targetModuleName`: Namespace (defaults to package name in PascalCase)
- `targetPageName`: Component/page name

**Required Export:** All `.tsx` custom instance components must use default export

### Kendo Component Usage

Always wrap Kendo components with the `c3-kendo-wrapper` class:

```tsx
import { Grid, GridColumn } from '@progress/kendo-react-grid';
import { Button } from '@progress/kendo-react-buttons';

export default function MyComponent() {
  return (
    <div className="c3-kendo-wrapper">
      <Grid data={data}>
        <GridColumn field="name" title="Name" />
      </Grid>
    </div>
  );
}
```

## API Integration with C3 Actions

SDL applications use C3 actions for backend integration with specific patterns:

### C3 Method Types and Argument Handling

**Instance vs Static Methods:**

- **Instance methods**: Require the target instance as the first parameter (use `null` for default instance)
- **Static methods**: Do not require an instance parameter

**Positional Arguments:**

- C3 APIs expect positional arguments as arrays
- Always preserve array structure - do NOT extract single items from arrays
- For instance methods: `[instanceOrNull, param1, param2, ...]`
- For static methods: `[param1, param2, ...]`

### API Call Patterns

```typescript
import { c3Action } from '@c3/ui/UiSdlConnected';

// Instance method (configValue on UiSdlConfig)
const theme = await c3Action('UiSdlConfig', 'configValue', [null, 'style.theme', false]);

// Static method example
const tokenData = await c3Action('AuthService', 'validateToken', ['tokenValue']);
```

### TypeScript for UI vs C3 Type System

**Critical Differences:**

- **TypeScript files**: Cannot use C3's `.make()` pattern - use plain object creation with type assertions
- **C3 Type fields**: Use MCP tools to verify actual field names and types
- **Backwards compatibility**: Handle both `argsArray` (preferred) and `argsArry` (deprecated) field names

```typescript
// Correct - Plain object with type assertion
const actionSpec = {
  typeName: 'SomeType',
  actionName: 'someAction',
  argsArray: [param1, param2],
  method: 'POST'
} as C3ActionSpec;

// Incorrect - .make() not available in TypeScript
const actionSpec = C3ActionSpec.make({...});
```

## Component Architecture & Guidelines

### Standard Component Structure

```tsx
import React, { useState, useEffect, useCallback } from 'react';
import { Grid, GridColumn } from '@progress/kendo-react-grid';
import { Button } from '@progress/kendo-react-buttons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faEdit, faTrash } from '@fortawesome/free-solid-svg-icons';

interface MyComponentProps {
  entityId?: string;
  onUpdate?: (entity: MyEntity) => void;
  isLoading?: boolean;
}

export default function MyComponent({ entityId, onUpdate, isLoading = false }: MyComponentProps) {
  const [data, setData] = useState<MyEntity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await c3Action('MyEntity', 'getAll', []);
      setData(result || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [entityId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div className="c3-kendo-wrapper">
      <Grid
        data={data}
        loading={loading}
        style={{ height: '400px' }}
        sortable
        filterable
        pageable={{ pageSizes: [25, 50, 100] }}
      >
        <GridColumn field="id" title="ID" width="200px" />
        <GridColumn field="name" title="Name" width="300px" />
      </Grid>
    </div>
  );
}
```

### Required Kendo Components

```tsx
import { Grid, GridColumn } from '@progress/kendo-react-grid';
import { Button } from '@progress/kendo-react-buttons';
import { Input, TextArea } from '@progress/kendo-react-inputs';
import { DropDownList } from '@progress/kendo-react-dropdowns';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
```

## Routing and Navigation

### Route Definition

Routes are defined in `metadata/UiSdlRoute/*.csv`:

```csv
targetModuleName,targetPageName,name,urlPath
MyApp,Dashboard,Dashboard,/dashboard
MyApp,ItemDetail,Item Detail,/item/{{id}}
```

### Page Parameters in Routes

Routes can include dynamic parameters using double curly braces `{{paramName}}`:

```tsx
import { useSelector } from 'react-redux';
import { getPageParamFromState, ImmutableReduxState } from '@c3/ui/UiSdlConnected';

export default function MyComponent() {
  const id = useSelector((state: ImmutableReduxState) => getPageParamFromState(state, 'id'));
  const itemId = Array.isArray(id) ? id[0] : id;
  return <div>Item ID: {itemId}</div>;
}
```

## Custom Styling

### SCSS File Organization

Custom styles are placed in `src/ui/styling/`:

```scss
// src/ui/styling/MyComponent.scss
.my-component {
  &__header {
    padding: 1rem;
    background: var(--c3-color-surface-primary);
  }

  &__content {
    padding: 0.5rem;
  }
}
```

### Importing Styles in Components

```tsx
import '@c3/ui/MyComponent.scss';

export default function MyComponent() {
  return (
    <div className="my-component">
      <div className="my-component__header">Header</div>
      <div className="my-component__content">Content</div>
    </div>
  );
}
```

### Component Import Pattern

```tsx
import ExistingNavMenu from '@c3/ui/components/MyApp.NavMenu';
```

**Note:** You cannot pass props to imported components - they are treated as fully resolved instances.

## State Management

- Use React Context for application-wide state (user info, settings, etc.)
- Use local state (`useState`) for component-specific data
- For complex state logic, use `useReducer`
- Consider React Query for server state management and caching

## Testing Guidelines

### TypeScript Tests in Browser

Tests are located in `test/ts-c3ui-browser/` and run in the browser:

**Test URL Pattern:**

```
http://localhost:{PORT}/{ENV_NAME}/{APP_NAME}/c3/test.html?file={TEST_FILENAME}
```

## Best Practices

### Do:

- Use TSX components for new development
- Wrap all Kendo components with `c3-kendo-wrapper` class
- Use MCP tools for C3 type and implementation generation
- Follow the established folder structure
- Use proper TypeScript typing throughout
- Handle loading and error states gracefully

### Don't:

- Use `console.log` or `console.error` in production code
- Create inline styles - use SCSS files in `src/ui/styling/`
- Use `any` types - always use proper TypeScript interfaces
- Manually edit generated code in the `gen/` folder
- Use C3's `.make()` pattern in TypeScript files
