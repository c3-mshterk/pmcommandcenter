# Frontend C3 Instructions — React

**These instructions cover React, the primary UI framework for C3 AI applications.** If the project uses SDL (C3 UI Component Library) instead, use the **`c3-ui-sdl` skill** for SDL-specific patterns, component structure, routing, and styling.

This file defines the guidelines and rules for generating and modifying React frontend code in the C3 AI platform. These instructions are automatically applied to all `.tsx` and `.ts` files.

## ⚠️ CRITICAL: Build Validation Required

**MANDATORY AFTER EVERY CHANGE:**

- ✅ **ALWAYS** run `npm run build` after making ANY changes to `.tsx`, `.ts`, or React files
- ✅ **ALWAYS** run `npm run lint` to ensure code quality standards
- ✅ The build MUST succeed before considering your work complete
- ✅ If build/lint fails, immediately fix ALL errors before proceeding
- ❌ **NEVER** leave uncommitted changes without validating the build passes

## ⛔ Forbidden Commands

**DO NOT USE THESE COMMANDS - THEY DO NOT EXIST:**

- ❌ `c3-mcp-cli provision-package`
- ❌ Any `provision` command variants
- ❌ Any command containing the word "provision"

**DO NOT CREATE THESE FILES:**

- ❌ README.md files in C3 packages - they are not part of the C3 package structure
- ❌ Documentation files in the package root - use comments in code instead

## Project Structure

- Frontend lives under the `react/` folder.
- Page components go in `react/src/pages/<PageName>/`. REPLACE the `<DemoPage>` with something relevant to the User.
- Shared components go in `react/src/components/<ComponentType>/`.
- The main layout is defined in `App.tsx` with routing, and navigation is handled by the `SideNav` component; always update these when adding a new page. Never remove the SideNav
- Navigation configuration is centralized in `react/src/config/navigation.ts`.
- Organize by feature: group related components, pages, and utilities together.
- ALWAYS copy from examples at `resources/examples/pages/` and `resources/examples/components` when possible.

## API Calls and Backend Integration

Use the appropriate helper based on whether the backend method is **static** or **member**:

| Helper | Use for | Signature |
|---|---|---|
| `c3Action` | Static/class-level methods | `c3Action(typeName: string, method: string, spec?: any)` |
| `c3MemberAction` | Member methods | `c3MemberAction(typeName: string, method: string, instance: any, spec?: any)` |
| `c3CreateAction` | `create` / `upsert` — **use only when needed** | `c3CreateAction(typeName: string, method: string, spec: any)` |

```ts
// STATIC methods, TypeName is always prepended to the POST body
await c3Action('<TypeName>', '<staticMethod>', [<arg1>, <arg2>]);
// → POST body: ["<TypeName>", <arg1>, <arg2>]

// INSTANCE methods, Any identifying object can be the instance (e.g. { id }, { name }, etc.)
// spec can be 'this' (to fetch the full object) or any array of method arguments
await c3MemberAction('<TypeName>', '<memberMethod>', { id: '<instanceId>' }, [<arg1>, <arg2>]);
// → POST body: [{ id: "<instanceId>" }, <arg1>, <arg2>]

// CREATE — c3CreateAction: for create/upsert only; no TypeName or instance prepended
await c3CreateAction('<TypeName>', 'create', { <field1>: <value1>, <field2>: <value2> });
// → POST body: [{ <field1>: <value1>, <field2>: <value2> }]
```

- **IMPORTANT**: `c3Action` returns whatever the backend implementation returns (Python or JavaScript). There is NO wrapper object - don't use `.value`, `.data`, or any other property.

- **ALWAYS reference the examples** in `resources/examples/shared/api.ts` and example pages for correct patterns. Here are the key patterns:

```ts
// fetch() returns { objs: [], count: number }
const response = await c3Action('Document', 'fetch', { limit: -1 });
const documents = response.objs; // Access .objs from fetch result

// Custom method returns array directly
const cars: Car[] = (await c3Action('Car', 'getAll', [])) || [];

// Custom method returns single object directly
const car: Car = await c3Action('Car', 'getById', [id]);

// Using fetch with filters (see resources/examples/shared/api.ts)
const fetchDocuments = async (limit: number, offset: number, filters?: DocumentFilters) => {
  const filterSpec: Record<string, unknown> = { limit, offset };
  // ... build filter conditions ...
  const response = await c3Action('Document', 'fetch', filterSpec);
  return {
    objs: response.objs,
    count: response.count,
  };
};
```

- **Key distinction**: The built-in `fetch()` method always returns `{ objs: [], count: number }`. Custom methods like `getAll()` or `getById()` return whatever your Python/JS implementation returns.

- Ensure `<methodName>` exists in `src/<TypeName>.c3typ` and is implemented in `src/<TypeName>.py` or `src/<TypeName>.js`. If missing, use MCP tools to create both.
- Handle loading states and error scenarios appropriately.

## Typing and Interfaces

- Always write in **TypeScript** with strict types.
- Add any new entity types to `react/src/Interfaces.tsx`. Use clear, descriptive interfaces:

```ts
export interface WindTurbine {
  id: string;
  identifier: string;
  status: 'Operational' | 'Maintenance' | 'Offline';
  facility: Facility;
  sensors: Sensor[];
  meta: Meta; // Always include meta for C3 entities
}

export interface Sensor {
  id: string;
  temperature: number;
  windTurbine: WindTurbine;
  readings: SensorReading[];
}
```

- Use enums for status fields and other constrained values.
- Always include proper typing for API responses and component props.

## Component Architecture & Guidelines

- **Kendo UI + Tailwind CSS**: Use Kendo UI components with Tailwind CSS for styling:

```tsx
import { Grid, GridColumn } from '@progress/kendo-react-grid';
import { Button } from '@progress/kendo-react-buttons';
import { Input, TextArea } from '@progress/kendo-react-inputs';
import { DropDownList } from '@progress/kendo-react-dropdowns';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEdit, faTrash, faPlus } from '@fortawesome/free-solid-svg-icons';
```

- **Component structure**: Follow this pattern for all components:

```tsx
import React, { useState, useEffect, useCallback } from 'react';
import { MyEntity } from '@/interfaces';
import { c3Action } from '@/c3Action';

interface MyComponentProps {
  entityId?: string;
  onUpdate?: (entity: MyEntity) => void;
  isLoading?: boolean;
}

export default function MyComponent({ entityId, onUpdate, isLoading = false }: MyComponentProps) {
  const [data, setData] = useState<MyEntity[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchData = useCallback(async () => {
    // API logic here
  }, [entityId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return <div className="p-4">{/* Component JSX with Tailwind classes */}</div>;
}
```

- **Data grids**: Use Kendo Grid for tabular data with pagination and loading states. Make all grids responsive to page size and full-width using `style={{ width: '100%' }}`.
  Do NOT use `width` in pixels for columns!

```tsx
import { Grid, GridColumn, type GridCustomCellProps, type GridPageChangeEvent } from '@progress/kendo-react-grid';
import { Input, type InputChangeEvent } from '@progress/kendo-react-inputs';

// Row type
interface DocumentRow {
  documentName: string;
  program: string;
  owner: string;
  checklistApplied: boolean;
  attachments: number;
  uploadedBy: string;
  uploadedAt: string;
}

// State for pagination and data
const [documents, setDocuments] = useState<DocumentRow[]>([]);
const [totalCount, setTotalCount] = useState<number>(0);
const [loading, setLoading] = useState<boolean>(true);
const [error, setError] = useState<string | null>(null);
const [pageSize, setPageSize] = useState<number>(10);
const [skip, setSkip] = useState<number>(0);
const [searchText, setSearchText] = useState<string>('');

// Pagination change
const handlePageChange = (event: GridPageChangeEvent) => {
  setSkip(event.page.skip);
  setPageSize(event.page.take);
};

// Custom cell for boolean pill
const ChecklistAppliedCell = (props: GridCustomCellProps<DocumentRow>) => {
  const { checklistApplied } = props.dataItem;
  const cls = checklistApplied ? 'bg-success-weak text-success' : 'bg-gray-weak text-gray';
  return (
    <td {...props.tdProps}>
      <span className={`px-2 py-1 rounded text-xs ${cls}`}>{checklistApplied ? 'Yes' : 'No'}</span>
    </td>
  );
};

// Search input
<div className="flex items-center justify-between mt-4">
  <div className="flex items-center space-x-2">
    <div className="relative">
      <Input
        value={searchText}
        onChange={(e: InputChangeEvent) => setSearchText(e.value)}
        placeholder="Search documents..."
        className="pl-10 w-80"
      />
    </div>
  </div>
</div>;

// Grid with loading, error, and pagination
{
  loading ? (
    <div className="flex items-center justify-center py-8">
      <p className="text-secondary">Loading documents...</p>
    </div>
  ) : error ? (
    <div className="flex items-center justify-center py-8">
      <p className="text-danger">{error}</p>
    </div>
  ) : (
    <Grid
      data={documents}
      skip={skip}
      take={pageSize}
      total={totalCount}
      pageable={{ pageSizes: [10, 25, 50], buttonCount: 5 }}
      onPageChange={handlePageChange}
      style={{ width: '100%', minWidth: 800 }}
      resizable={true}
    >
      <GridColumn field="documentName" title="Document Name" />
      <GridColumn field="program" title="Program" />
      <GridColumn field="owner" title="Owner" />
      <GridColumn
        field="checklistApplied"
        title="Checklist Applied"
        cells={{ data: ChecklistAppliedCell }}
        minResizableWidth={140}
      />
      <GridColumn field="attachments" title="No. Attachments" />
      <GridColumn field="uploadedBy" title="Uploaded by" />
      <GridColumn field="uploadedAt" title="Uploaded at" />
    </Grid>
  );
}
```

- **Styling guidelines**:

  - Use **Tailwind CSS** utility classes for styling
  - Use Kendo UI theme classes for component theming
  - Leverage CSS custom properties for consistent theming
  - Common Tailwind patterns:
    - Layout: `flex`, `grid`, `p-4`, `m-2`, `gap-4`
    - Colors: Use theme-aware classes like `bg-primary`, `text-secondary`, `border-weak`
    - Responsive: `sm:`, `md:`, `lg:` prefixes

- **Forbidden practices**:
  - **NO** `console.log` or `console.error` in production code
  - **NO** inline styles - use Tailwind CSS classes
  - **NO** any types - always use proper TypeScript interfaces

## Component Guidelines

- **Do not** use `console.log` or `console.error` for debugging.
- Use Kendo UI components with Tailwind CSS styling:
  - Layout: Use Tailwind classes like `flex`, `grid`, `p-4`, `m-2`
  - Data grids: `Grid` from `@progress/kendo-react-grid`
  - Forms: Kendo form components (`Input`, `DropDownList`, `TextArea`) with Tailwind styling
  - Buttons: `Button` from `@progress/kendo-react-buttons`
  - Icons: FontAwesome icons via `@fortawesome/react-fontawesome`
  - Theme-aware classes: `bg-primary`, `text-secondary`, `border-weak`
- Follow React best practices:
  - Use functional components with hooks
  - Implement proper error boundaries
  - Use `useCallback` and `useMemo` for performance optimization
  - Handle loading and error states gracefully
  - ALWAYS Fix all `npm run build` errors and `npm run lint` errors

## State Management

- Use React Context for application-wide state (user info, settings, etc.)
- Use local state (`useState`) for component-specific data
- For complex state logic, use `useReducer`
- Consider React Query for server state management and caching

## Routing and Navigation

- Use React Router for navigation
- Add new routes to `App.tsx` and corresponding navigation items to `SideNav.tsx`
- Implement proper route guards for admin/advanced user features
- Use lazy loading for page components to improve performance

## Performance and Best Practices

- Implement proper loading states for all async operations
- Use React Query or similar for server state management when appropriate
- Optimize expensive computations with `useMemo`
- Avoid unnecessary re-renders with `useCallback`
- Make pages and grids responsive to page/screen size change.
- Use TypeScript strict mode for better type safety
- Only use kendo react components
- Before creating a new component, search `resources/examples/pages/` and `resources/examples/components` for an existing component to copy
- ALWAYS Fix all `npm run build` errors and `npm run lint` errors

## File Operations

- Always use the provided MCP or CLI tools to create or edit files; do not manually copy or `cat` files.

### Package Creation Commands

```bash
# List all available templates (RUN THIS FIRST to see options)
c3-mcp-cli list-templates

# Create a default package
c3-mcp-cli create-c3-package --name <packageNameInCamelCase>

# Create a package with a specialized template
c3-mcp-cli create-c3-package --name <packageNameInCamelCase> --template <templateName> --agent <cursor|copilot|claude|genesis>

# Add React to an existing package
c3-mcp-cli add-react [--name <packageName>]
```

**Notes:**

- Package names must be in **camelCase**
- Run `list-templates` to see all available templates with descriptions and required dependencies
- Specialized templates (`--template`) require the `--agent` flag to specify your IDE (cursor, copilot, or claude)
- The `create-c3-package` command generates `react/`, `src/`, `test/`, `seed/`, and `<package_name>.c3pkg.json`

## Examples and Full Context

- Always provide working, tested code that follows these guidelines.
- ALWAYS read example maps, grids, dashboards, etc. from `resources/examples/pages/` and `resources/examples/components` before making any new components.
- ALWAYS run `npm run build` at the end of changing any UI code.

## 🚨 Final Checklist (MANDATORY)

Before completing ANY frontend task, you MUST:

1. ✅ Run `npm run lint` - Fix all linting errors
2. ✅ Run `npm run build` - Ensure build succeeds without errors
3. ✅ Verify no TypeScript compilation errors
4. ✅ Confirm all imports are correct and components render properly
5. ✅ **Remind the user** to sync their changes and view the application in C3 AI Studio

**If any of these checks fail, your work is NOT complete. Fix all errors before proceeding.**

### After Successful Build

Once the build passes, instruct the user to:

1. **Sync their changes** to the C3 AI environment
2. **Navigate to their application UI in C3 AI Studio** to see the changes reflected
3. Test the functionality in the live environment

### Commands That Do Not Exist

- ❌ `c3-mcp-cli provision-package` - DO NOT USE
- ❌ Any command with "provision" in it - DO NOT USE

### Files That Should NOT Be Created

- ❌ README.md in C3 packages - Not part of C3 package structure
- ❌ Documentation files in package root - Use code comments instead

### Valid Commands

- ✅ `c3-mcp-cli list-templates` - **Run first** to see all available templates
- ✅ `c3-mcp-cli create-c3-package --name <packageName>` - Create default package
- ✅ `c3-mcp-cli create-c3-package --name <packageName> --template <name> --agent <ide>` - Create from template
- ✅ `c3-mcp-cli add-react [--name <packageName>]` - Add React to existing package
- ✅ `npm run build` - **REQUIRED after UI changes**
- ✅ `npm run lint` - **REQUIRED for quality checks**
