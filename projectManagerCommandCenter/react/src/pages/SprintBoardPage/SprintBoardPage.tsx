import React, { useState, useEffect, useCallback } from 'react';
import { Trello, RefreshCw, ExternalLink, Loader2 } from 'lucide-react';
import { useProject } from '@/contexts/ProjectContext';
import { c3Action } from '@/c3Action';
import { SprintData, JiraIssue } from '@/Interfaces';

const STATUS_COLORS: Record<string, string> = {
  'To Do': 'bg-base text-secondary border-weak',
  'In Progress': 'bg-accent/10 text-accent border-accent/30',
  Done: 'bg-success/10 text-success border-success/30',
  Blocked: 'bg-danger/10 text-danger border-danger/30',
};

const PRIORITY_COLORS: Record<string, string> = {
  Highest: 'text-danger',
  High: 'text-warning',
  Medium: 'text-primary',
  Low: 'text-secondary',
  Lowest: 'text-secondary',
};

function IssueCard({ issue, jiraUrl }: { issue: JiraIssue; jiraUrl?: string }) {
  const statusClass = STATUS_COLORS[issue.status] ?? 'bg-base text-secondary border-weak';
  const priorityClass = PRIORITY_COLORS[issue.priority] ?? 'text-secondary';

  return (
    <div className="px-3 py-2 bg-base rounded-lg border border-weak hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1 mb-1">
            {jiraUrl ? (
              <a
                href={`${jiraUrl}/browse/${issue.key}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-accent hover:underline flex items-center gap-0.5"
              >
                {issue.key}
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            ) : (
              <span className="text-xs font-medium text-accent">{issue.key}</span>
            )}
            <span className={`text-xs font-medium ml-1 ${priorityClass}`}>•</span>
          </div>
          <p className="text-xs text-primary leading-snug line-clamp-2">{issue.summary}</p>
        </div>
        {issue.storyPoints != null && (
          <span className="text-xs text-secondary border border-weak rounded px-1.5 py-0.5 shrink-0">{issue.storyPoints}</span>
        )}
      </div>
      <div className="flex items-center justify-between mt-2">
        <span className={`text-xs px-2 py-0.5 rounded-full border ${statusClass}`}>{issue.status}</span>
        <span className="text-xs text-secondary truncate ml-2 max-w-[100px]">{issue.assignee || 'Unassigned'}</span>
      </div>
    </div>
  );
}

export default function SprintBoardPage() {
  const { activeProject } = useProject();
  const [sprintData, setSprintData] = useState<SprintData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchSprint = useCallback(async () => {
    if (!activeProject) return;
    setLoading(true);
    setError('');
    try {
      const result = await c3Action('JiraIntegration', 'fetchSprintTickets', [activeProject.id]);
      setSprintData(result);
    } catch (e: unknown) {
      setError(typeof e === 'string' ? e : 'Failed to fetch sprint tickets. Check your Jira configuration in AppConfig.');
    } finally {
      setLoading(false);
    }
  }, [activeProject]);

  useEffect(() => {
    fetchSprint();
  }, [fetchSprint]);

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20 text-secondary">
        <Trello className="w-12 h-12 mb-3 opacity-30" />
        <p className="font-medium">No project selected</p>
      </div>
    );
  }

  const byAssignee = sprintData?.issues.reduce<Record<string, JiraIssue[]>>((acc, issue) => {
    const key = issue.assignee || 'Unassigned';
    if (!acc[key]) acc[key] = [];
    acc[key].push(issue);
    return acc;
  }, {}) ?? {};

  const assignees = Object.keys(byAssignee).sort();

  return (
    <div className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2">
          <Trello className="w-5 h-5 text-secondary" />
          <h1 className="text-xl font-semibold text-primary">Sprint Board</h1>
          <span className="text-sm text-secondary">— {activeProject.name}</span>
          {sprintData?.sprintName && (
            <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full border border-accent/30">
              {sprintData.sprintName}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {sprintData && (
            <span className="text-sm text-secondary">{sprintData.issues.length} issues</span>
          )}
          <button
            type="button"
            onClick={fetchSprint}
            disabled={loading}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-accent text-white rounded-md hover:bg-accent/90 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 bg-danger/10 border border-danger/30 rounded text-danger text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-secondary" />
        </div>
      ) : !sprintData || sprintData.issues.length === 0 ? (
        <div className="text-center py-16 text-secondary">
          <Trello className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p>No active sprint issues found.</p>
          <p className="text-xs mt-1">Make sure your Jira project key is configured correctly.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {assignees.map((assignee) => (
            <div key={assignee}>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-medium">
                  {assignee.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()}
                </div>
                <span className="font-medium text-primary text-sm">{assignee}</span>
                <span className="text-xs text-secondary">({byAssignee[assignee].length} issues)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 pl-9">
                {byAssignee[assignee].map((issue) => (
                  <IssueCard key={issue.key} issue={issue} jiraUrl={activeProject.jiraUrl?.replace(/\/projects.*$/, '')} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
