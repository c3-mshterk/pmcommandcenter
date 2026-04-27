import { ReactElement } from 'react';

/* ── Kept for scaffold examples compatibility ──────────────────────────── */
export interface UserGroup {
  id: string;
  name: string;
  description: string;
}

export interface Document {
  documentName: string;
  program: string;
  owner: string;
  checklistApplied: string;
  attachments: number;
  uploadedBy: string;
  uploadedAt: string;
}

export interface ProgramDocument {
  documentName: string;
  owner: string;
  status: string;
  uploadedAt: string;
}

export interface Program {
  id: string;
  program: string;
  totalDocuments: number;
  passed: number;
  failed: number;
  pending: number;
  documents?: ProgramDocument[];
}

export interface DocumentTemplate {
  id: string;
  name: string;
  description: string;
  estimatedTime: string;
}
/* ───────────────────────────────────────────────────────────────────────── */

export interface User {
  id: string;
  name: string;
  email: string;
  lastName: string;
  firstName: string;
}

export interface SnackbarMessage {
  message: ReactElement;
  key: number;
  severity?: 'success' | 'info' | 'warning' | 'error';
  error?: boolean;
}

export interface Meta {
  created: string;
  updated: string;
}

export interface Attendee {
  name: string;
  email: string;
  role?: string;
}

export interface Project {
  id: string;
  name: string;
  customerName: string;
  sharePointUrl?: string;
  jiraProjectKey?: string;
  jiraUrl?: string;
  calendarTag?: string;
  jiraBoardId?: string;
  status: 'Active' | 'Archived' | 'Deleted';
  createdBy?: string;
  createdAt?: string;
  meta?: Meta;
}

export interface ProjectStats {
  meetingCount: number;
  pendingActionItems: number;
  pushedActionItems: number;
  lastSummary: WeeklySummary | null;
}

export interface Meeting {
  id: string;
  title: string;
  startTime: string;
  endTime?: string;
  attendees?: Attendee[];
  agenda?: string;
  outlookEventId?: string;
  project: Project;
  meta?: Meta;
}

export interface MeetingNote {
  id: string;
  content?: string;
  meeting: Meeting;
  createdBy?: string;
  updatedAt?: string;
  versionNumber: number;
  meta?: Meta;
}

export interface ActionItem {
  id: string;
  title: string;
  description?: string;
  status: 'Pending' | 'Pushed' | 'Rejected';
  jiraTicketKey?: string;
  jiraTicketUrl?: string;
  meeting: Meeting;
  project: Project;
  suggestedAssignee?: string;
  createdBy?: string;
  pushedAt?: string;
  meta?: Meta;
}

export interface WeeklySummary {
  id: string;
  weekStart: string;
  weekEnd: string;
  project: Project;
  rawNotes?: string;
  aiSummary?: string;
  editedSummary?: string;
  generatedAt?: string;
  editedBy?: string;
  meta?: Meta;
}

export interface ExecutiveMemo {
  id: string;
  title: string;
  weekStart?: string;
  weekEnd?: string;
  project: Project;
  content?: string;
  aiDraft?: string;
  status: 'Draft' | 'Finalized';
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  meta?: Meta;
}

export interface AuditLogEntry {
  id: string;
  entityType: string;
  entityId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  performedBy: string;
  performedAt: string;
  details?: Record<string, unknown>;
  meta?: Meta;
}

export interface JiraIssue {
  key: string;
  summary: string;
  status: string;
  priority: string;
  storyPoints?: number;
  assignee: string;
  assigneeEmail?: string;
}

export interface SprintData {
  sprintName: string;
  sprintId: string;
  issues: JiraIssue[];
}

export interface FetchResult<T> {
  objs: T[];
  count: number;
}
