# Project Manager Command Center — Product Specification

## 1. Overview

The Project Manager Command Center is a unified web application designed to consolidate all project management activity into a single interface. Today, project managers context-switch between Jira, Outlook, Microsoft Teams, SharePoint, and Confluence to track work, manage meetings, and communicate progress. This application eliminates that fragmentation by surfacing the right information at the right time within one pane of glass.

---

## 2. Problem Statement

Project managers currently face the following pain points:

- Manual context-switching between 4–6 tools per day reduces focus and increases cognitive load.
- Meeting notes are scattered across personal documents with no structured retrieval.
- Sprint status, meeting insights, and stakeholder communications are disconnected workflows.
- Creating executive memos requires manually aggregating information from multiple sources.
- Action items discussed in meetings are frequently lost or not tracked in Jira.

---

## 3. Goals & Success Metrics

### 3.1 Goals

- Reduce tool-switching by consolidating project context into one interface.
- Ensure meeting notes are captured, stored, and automatically summarized.
- Automate the creation of executive memos from live project data.
- Ensure all action items from meetings are reflected as Jira tickets.

### 3.2 Success Metrics

- PM spends < 5 minutes generating a weekly summary (vs. 30+ minutes manually).
- 100% of meeting action items are pushed to Jira without manual entry.
- Executive memo drafts are produced in < 2 minutes from latest project data.
- User satisfaction score ≥ 4/5 after 30 days of usage.

---

## 4. User Personas

### Primary: Project Manager

- Manages 1–5 active projects simultaneously.
- Conducts 3–8 meetings per week per project.
- Responsible for sprint health, stakeholder reporting, and executive communication.
- Already fluent with Jira, Outlook, Teams, SharePoint, and Confluence.
- Pain point: Too much time spent aggregating and reformatting information across tools.

### Secondary: Director

- Supporting a team which manages 5+ active projects simultaneously.
- Responsible for project oversight and support from the team.
- Joins senior calls with multiple stakeholders across customers and accounts multiple times per week.
- Responsible for summarizing all the projects that they are responsible for.
- Already fluent with Jira, Outlook, Teams, SharePoint, and Confluence.
- Pain point: Too much time content switching, staying on top of all meetings, focusing on relevant tasks for executive.

---

## 5. Scope

### 5.1 In Scope (Phase 1 — MVP)

- Project setup workflow (customer name, SharePoint link, Jira dashboard link).
- Project selector to switch between active projects.
- Calendar view showing weekly meetings for the selected project (Outlook integration).
- Meeting detail view: attendees, agenda/body, and inline note-taking.
- Sprint board view: Jira tickets assigned to PM and team members in the current sprint.
- Weekly summary page: auto-aggregation of meeting notes with AI-generated summary.
- Executive memo page: AI-assisted drafting and editing from project data.
- Action item extraction: push meeting action items to Jira automatically.

### 5.2 Out of Scope (Phase 2+)

- Confluence page creation or editing within the app.
- Multi-tenant / org-wide deployment.
- Mobile native application (web responsive only in Phase 1).
- Bidirectional Jira ticket editing (read + create only in Phase 1).

---

## 6. Feature Requirements

| Feature | Description | Priority |
|---------|-------------|----------|
| Project Setup Workflow | Wizard to configure customer name, SharePoint link, and Jira dashboard per project | P0 |
| Project Selector | Dropdown/sidebar to switch between configured projects; triggers data sync on selection | P0 |
| Weekly Calendar View | Displays Outlook calendar events for the week scoped to the selected project | P0 |
| Meeting Detail View | Shows attendees, meeting agenda/body, and a rich-text notes panel per meeting | P0 |
| In-Meeting Notes | Persistent, auto-saved notes per meeting stored locally and retrievable later | P0 |
| Sprint Board View | Reads current sprint tickets from Jira filtered by project; shows PM + team assignees | P0 |
| Weekly Summary Page | Aggregates all meeting notes for the current week and generates an AI summary | P1 |
| Executive Memo Editor | AI-assisted memo drafting pre-populated with latest sprint/meeting data; full edit mode | P1 |
| Action Item Push to Jira | Extracts action items from meeting notes and creates Jira tickets in the project | P0 |
| SharePoint Link Access | Quick-launch link to the project SharePoint site from within the app | P1 |

---

## 7. Detailed Feature Specifications

### 7.1 Project Setup Workflow

Triggered when a user adds a new project. Presented as a step-by-step wizard.

- **Step 1 — Customer & Project Name**: Free-text input fields.
- **Step 2 — SharePoint**: URL input with validation that the link is a valid SharePoint URL.
- **Step 3 — Jira**: URL input for the Jira project dashboard. System extracts the project key automatically.
- **Step 4 — Calendar Tag**: Optional keyword or tag used to filter Outlook calendar events to this project.
- Completed project configs are saved and visible in the project selector.

### 7.2 Calendar & Meeting View

The calendar view displays the current week (Mon–Fri) and shows all Outlook events that match the project's calendar tag or attendee filter.

- Clicking a meeting opens the Meeting Detail View in a side panel or full-screen modal.
- Meeting Detail View includes: title, date/time, attendee list with names and avatars (from O365), and the meeting body/agenda.
- A Notes section is rendered below the agenda. Notes auto-save on blur and are stored per meeting ID.
- A timestamp-tagged note history is accessible by expanding a 'Previous Notes' section.

### 7.3 Sprint Board View

Reads from Jira via the configured project key and displays all tickets in the active sprint.

- Default view: tickets grouped by assignee (PM first, then team members).
- Columns: Ticket Key, Summary, Status, Priority, Story Points.
- Clicking a ticket opens a read-only detail panel with description and comments.
- Refresh button syncs the latest sprint data on demand.

### 7.4 Weekly Summary Page

Accessible from the main navigation. Scoped to the currently selected project and current calendar week.

- Auto-loads all meeting notes from the current week.
- Sends notes to the AI summarization engine (Claude) with a structured prompt requesting: key decisions, open questions, blockers, and highlights.
- Output is rendered in a structured, readable format.
- PM can edit the generated summary before copying or exporting.
- Export options: copy to clipboard, export as .docx, or paste into a Confluence page (Phase 2).

### 7.5 Executive Memo Editor

A dedicated page for creating and editing executive-facing status memos.

- AI pre-populates a memo template using: sprint progress data from Jira, weekly summary content, and any user-defined highlights or notes.
- Template sections: Executive Summary, Sprint Status, Key Decisions, Risks & Blockers, Next Steps.
- Full rich-text editing is supported.
- Memos are saved per project and per week; previous memos are accessible from a history list.
- Export options: copy as plain text, export as .docx.

### 7.6 Action Item Push to Jira

Action items can be extracted from meeting notes in two ways:

- **Manual**: PM highlights text in the notes panel and selects 'Create Jira Ticket'.
- **Automatic**: After saving notes, the system uses AI to suggest detected action items. PM reviews and approves before any ticket is created.
  - Each detected action item shows a preview of the proposed Jira ticket (summary, description, suggested assignee).
  - PM can edit fields before confirming the push.
- All pushed tickets are linked back to the source meeting note for traceability.

---

## 8. Integration Requirements

| Feature | Description | Priority |
|---------|-------------|----------|
| Microsoft Outlook (Graph API) | Read calendar events; filter by project tag/keyword | P0 |
| Jira (REST API) | Read sprint tickets; create new tickets from action items | P0 |
| Microsoft SharePoint | Store/retrieve meeting notes and memo files; quick-launch link | P1 |
| Microsoft Teams | Read meeting metadata (attendees, recording links) via Graph API | P1 |
| Confluence (REST API) | Export weekly summaries and memos to Confluence pages | P2 |
| AI / LLM (Claude API) | Weekly note summarization; action item extraction; memo drafting | P0 |

---

## 9. Non-Functional Requirements

- **Authentication**: OAuth 2.0 via Microsoft 365 for Outlook/SharePoint/Teams; Atlassian OAuth for Jira.
- **Performance**: Calendar and sprint data must load within 3 seconds on initial project selection.
- **Auto-save**: Meeting notes must save with no more than 2-second delay after the user stops typing.
- **Data persistence**: All notes and memos must survive browser refresh and be stored server-side.
- **Security**: No meeting or project data is sent to third-party services except the designated AI provider (Anthropic). All tokens are stored server-side and never exposed to the client.
- **Responsiveness**: Application must be fully usable on 1280×800 and above screen resolutions.

---

## 10. Audit Requirements

All create, update, and delete operations on the following entities are recorded in an immutable audit log:

- Project, Meeting, MeetingNote, ActionItem, WeeklySummary, ExecutiveMemo

Each audit entry captures: entity type, entity ID, action (CREATE/UPDATE/DELETE), the user who performed the action, a timestamp, and a JSON details payload with relevant field changes.
