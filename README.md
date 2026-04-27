# Project Manager Command Center

A C3 AI application that consolidates Jira, Outlook, and AI capabilities into a single project management interface.

---

## Assumptions

### Authentication & Tokens

- **Microsoft Graph API**: The app assumes a valid OAuth 2.0 access token and refresh token for the Microsoft Graph API have already been obtained through a separate OAuth flow (e.g., via Azure AD app registration). These are stored as C3 secrets in `AppConfig` (`msGraphAccessToken`, `msGraphRefreshToken`). The integration layer automatically refreshes the access token using the refresh token when it expires.
- **Jira API**: A Jira API token (not password) is used with HTTP Basic Auth (`jiraEmail:jiraApiToken`). The Jira domain (e.g., `yourorg.atlassian.net`) and email are stored as non-secret config fields. The token is stored as a C3 secret.
- **Anthropic API**: An Anthropic API key is stored as a C3 secret in `AppConfig`. All AI calls (summarization, action item extraction, memo drafting) are made server-side; the key is never sent to the frontend.

### Integration Behavior

- **Outlook Calendar Sync**: Calendar events are fetched on demand (user clicks "Sync Outlook"), not on a background schedule. Events are filtered by the project's `calendarTag` field — any Outlook event whose subject contains the tag string is included. If `calendarTag` is empty, all events in the week are returned.
- **Jira Sprint Tickets**: The app fetches the active sprint for the configured Jira project key. It assumes the Jira project has at least one active sprint. Board ID is derived automatically from the project key on first fetch. If multiple active sprints exist, the first one returned is used.
- **Meeting Notes Auto-Save**: Notes are auto-saved 2 seconds after the user stops typing (debounced). Each save creates a new version record (`MeetingNote` is append-only), providing a full version history without overwriting previous content.

### Data Model

- **Meetings are created from Outlook sync**: Meetings are not manually created in the app; they come from the Outlook calendar. The `Meeting` entity is upserted (keyed on `outlookEventId`) each time the calendar is synced, so re-syncing is idempotent.
- **Action Items start as `Pending`**: AI-extracted or manually created action items require explicit PM approval before being pushed to Jira. This prevents noise from being created in Jira automatically.
- **Memos are per-project per-week**: Only one finalized memo is expected per project per week. Draft memos can be created and edited freely; finalization locks the content.

### Phase 1 Limitations

- No Confluence integration (Phase 2).
- No Teams integration beyond what is fetched via Outlook/Graph (Phase 2).
- Jira tickets created from action items are read-only in the app (no inline editing of Jira fields).
- SharePoint is a quick-launch link only; no file read/write in Phase 1.
- No multi-user collaboration on notes or memos in real time; last-write-wins.

### Infrastructure

- Tokens and secrets are stored using C3's `AppConfig` singleton with `@config(secret=true)` annotations, leveraging C3 Vault encryption at rest.
- All secrets are resolved server-side; the React frontend never receives raw API tokens.
- The app is designed for single-environment deployment. Multi-tenant support is out of scope.

---

## Getting Started

### 1. Configure Secrets (C3 Console)

```js
// Set in C3 console or via config API at APP override level
AppConfig.inst().setSecret("msGraphAccessToken", "<your-ms-graph-access-token>")
AppConfig.inst().setSecret("msGraphRefreshToken", "<your-ms-graph-refresh-token>")
AppConfig.inst().setSecret("jiraApiToken", "<your-jira-api-token>")
AppConfig.inst().setSecret("anthropicApiKey", "<your-anthropic-api-key>")

// Non-secret config
AppConfig.inst().set("jiraDomain", "yourorg.atlassian.net")
AppConfig.inst().set("jiraEmail", "you@yourorg.com")
```

### 2. Create Your First Project

Navigate to **Projects** in the sidebar → **New Project** → complete the 4-step wizard:

1. Enter the project name and customer name.
2. Paste your SharePoint site URL.
3. Enter your Jira project URL (the key is extracted automatically).
4. Set an optional calendar tag to filter Outlook events.

### 3. Sync Outlook Calendar

Navigate to **Calendar** with a project selected → click **Sync Outlook** to pull the current week's meetings.

### 4. Take Meeting Notes

Click any meeting on the calendar → notes panel opens on the right → start typing. Notes auto-save every 2 seconds.

### 5. Generate Weekly Summary

Navigate to **Weekly Summary** → click **Generate Summary** → Claude analyzes all meeting notes and produces a structured summary with key decisions, blockers, open questions, and highlights.

### 6. Push Action Items to Jira

Navigate to **Action Items** → review AI-suggested items from meeting notes → click **Push to Jira** to create tickets.

---

## Architecture

| Layer | Technology |
|-------|-----------|
| Backend types | C3 AI Platform (`.c3typ`) |
| Backend logic | Python 3 (`.py`) and JavaScript (`.js`) |
| AI integration | Anthropic Python SDK (`anthropic`) |
| Outlook/Teams integration | Microsoft Graph REST API (`requests`) |
| Jira integration | Atlassian REST API v3 (`requests`) |
| Frontend | React + TypeScript + Kendo UI + Tailwind CSS |
| Secrets management | C3 Vault (`AppConfig` with `@config(secret=true)`) |
| Audit trail | `AuditLog` entity (immutable append-only) |
