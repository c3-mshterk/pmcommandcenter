import React, { useState, useEffect, useCallback } from 'react';
import { FolderOpen, Plus, Edit2, Trash2, ExternalLink, X, ChevronRight } from 'lucide-react';
import { useProject } from '@/contexts/ProjectContext';
import { c3Action } from '@/c3Action';
import { Project } from '@/Interfaces';

interface WizardData {
  name: string;
  customerName: string;
  sharePointUrl: string;
  jiraProjectKey: string;
  jiraUrl: string;
  calendarTag: string;
}

const EMPTY_WIZARD: WizardData = {
  name: '',
  customerName: '',
  sharePointUrl: '',
  jiraProjectKey: '',
  jiraUrl: '',
  calendarTag: '',
};

function extractJiraKey(url: string): string {
  const match = url.match(/projects\/([A-Z0-9]+)/i) ?? url.match(/browse\/([A-Z0-9]+-\d+)/i);
  if (match) return match[1].replace(/-\d+$/, '').toUpperCase();
  const parts = url.split('/').filter(Boolean);
  return parts[parts.length - 1]?.toUpperCase() ?? '';
}

interface WizardProps {
  onClose: () => void;
  onCreated: () => void;
  editProject?: Project | null;
}

function ProjectWizard({ onClose, onCreated, editProject }: WizardProps) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<WizardData>(
    editProject
      ? {
          name: editProject.name,
          customerName: editProject.customerName,
          sharePointUrl: editProject.sharePointUrl ?? '',
          jiraProjectKey: editProject.jiraProjectKey ?? '',
          jiraUrl: editProject.jiraUrl ?? '',
          calendarTag: editProject.calendarTag ?? '',
        }
      : EMPTY_WIZARD
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const update = (key: keyof WizardData, value: string) => setData((d) => ({ ...d, [key]: value }));

  const handleJiraUrlBlur = () => {
    if (data.jiraUrl && !data.jiraProjectKey) {
      update('jiraProjectKey', extractJiraKey(data.jiraUrl));
    }
  };

  const validate = (): boolean => {
    if (step === 1 && (!data.name.trim() || !data.customerName.trim())) {
      setError('Project name and customer name are required.');
      return false;
    }
    if (step === 2 && data.sharePointUrl && !data.sharePointUrl.includes('sharepoint.com')) {
      setError('Please enter a valid SharePoint URL.');
      return false;
    }
    setError('');
    return true;
  };

  const handleNext = () => {
    if (validate()) setStep((s) => s + 1);
  };

  const handleSubmit = async () => {
    setSaving(true);
    setError('');
    try {
      if (editProject) {
        await c3Action('Project', 'updateProject', [
          editProject.id,
          {
            name: data.name,
            customerName: data.customerName,
            sharePointUrl: data.sharePointUrl,
            jiraProjectKey: data.jiraProjectKey,
            jiraUrl: data.jiraUrl,
            calendarTag: data.calendarTag,
          },
          'current-user',
        ]);
      } else {
        await c3Action('Project', 'createProject', [
          data.name,
          data.customerName,
          data.sharePointUrl,
          data.jiraProjectKey,
          data.jiraUrl,
          data.calendarTag,
          'current-user',
        ]);
      }
      onCreated();
    } catch (e: unknown) {
      setError(typeof e === 'string' ? e : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const stepLabels = ['Basic Info', 'SharePoint', 'Jira', 'Calendar Tag'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-secondary border border-weak rounded-xl w-full max-w-lg mx-4 shadow-xl">
        <div className="flex items-center justify-between p-5 border-b border-weak">
          <h2 className="font-semibold text-primary">{editProject ? 'Edit Project' : 'New Project'}</h2>
          <button type="button" onClick={onClose} className="text-secondary hover:text-primary">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-1 px-5 pt-4">
          {stepLabels.map((label, i) => (
            <div key={i} className="flex items-center gap-1 flex-1">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                  i + 1 === step
                    ? 'bg-accent text-white'
                    : i + 1 < step
                      ? 'bg-success text-white'
                      : 'bg-base text-secondary border border-weak'
                }`}
              >
                {i + 1}
              </div>
              <span className={`text-xs hidden sm:block ${i + 1 === step ? 'text-primary font-medium' : 'text-secondary'}`}>
                {label}
              </span>
              {i < stepLabels.length - 1 && <ChevronRight className="w-3 h-3 text-weak ml-auto" />}
            </div>
          ))}
        </div>

        <div className="p-5 space-y-4">
          {step === 1 && (
            <>
              <div>
                <label htmlFor="wiz-name" className="block text-sm font-medium text-primary mb-1">Project Name *</label>
                <input
                  id="wiz-name"
                  className="w-full px-3 py-2 border border-weak rounded-md bg-base text-primary text-sm focus:outline-none focus:ring-1 focus:ring-accent"
                  placeholder="e.g. Cloud Migration"
                  value={data.name}
                  onChange={(e) => update('name', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="wiz-customer" className="block text-sm font-medium text-primary mb-1">Customer Name *</label>
                <input
                  id="wiz-customer"
                  className="w-full px-3 py-2 border border-weak rounded-md bg-base text-primary text-sm focus:outline-none focus:ring-1 focus:ring-accent"
                  placeholder="e.g. Acme Corporation"
                  value={data.customerName}
                  onChange={(e) => update('customerName', e.target.value)}
                />
              </div>
            </>
          )}

          {step === 2 && (
            <div>
              <label htmlFor="wiz-sharepoint" className="block text-sm font-medium text-primary mb-1">SharePoint URL</label>
              <input
                id="wiz-sharepoint"
                className="w-full px-3 py-2 border border-weak rounded-md bg-base text-primary text-sm focus:outline-none focus:ring-1 focus:ring-accent"
                placeholder="https://yourorg.sharepoint.com/sites/project"
                value={data.sharePointUrl}
                onChange={(e) => update('sharePointUrl', e.target.value)}
              />
              <p className="text-xs text-secondary mt-1">Optional. Must be a valid SharePoint URL if provided.</p>
            </div>
          )}

          {step === 3 && (
            <>
              <div>
                <label htmlFor="wiz-jira-url" className="block text-sm font-medium text-primary mb-1">Jira Project URL</label>
                <input
                  id="wiz-jira-url"
                  className="w-full px-3 py-2 border border-weak rounded-md bg-base text-primary text-sm focus:outline-none focus:ring-1 focus:ring-accent"
                  placeholder="https://yourorg.atlassian.net/projects/KEY"
                  value={data.jiraUrl}
                  onChange={(e) => update('jiraUrl', e.target.value)}
                  onBlur={handleJiraUrlBlur}
                />
              </div>
              <div>
                <label htmlFor="wiz-jira-key" className="block text-sm font-medium text-primary mb-1">Jira Project Key</label>
                <input
                  id="wiz-jira-key"
                  className="w-full px-3 py-2 border border-weak rounded-md bg-base text-primary text-sm focus:outline-none focus:ring-1 focus:ring-accent"
                  placeholder="e.g. PROJ (auto-extracted from URL)"
                  value={data.jiraProjectKey}
                  onChange={(e) => update('jiraProjectKey', e.target.value.toUpperCase())}
                />
                <p className="text-xs text-secondary mt-1">Auto-extracted from the Jira URL. Edit if needed.</p>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <div>
                <label htmlFor="wiz-cal-tag" className="block text-sm font-medium text-primary mb-1">Calendar Tag</label>
                <input
                  id="wiz-cal-tag"
                  className="w-full px-3 py-2 border border-weak rounded-md bg-base text-primary text-sm focus:outline-none focus:ring-1 focus:ring-accent"
                  placeholder="e.g. [ACME] or Project Name keyword"
                  value={data.calendarTag}
                  onChange={(e) => update('calendarTag', e.target.value)}
                />
                <p className="text-xs text-secondary mt-1">
                  Outlook events whose subject contains this tag will be synced to this project.
                </p>
              </div>

              <div className="bg-base rounded-lg p-4 border border-weak mt-4">
                <p className="text-xs font-medium text-primary mb-2">Review</p>
                <dl className="space-y-1 text-xs">
                  <div className="flex gap-2"><dt className="text-secondary w-28 shrink-0">Project:</dt><dd className="text-primary">{data.name}</dd></div>
                  <div className="flex gap-2"><dt className="text-secondary w-28 shrink-0">Customer:</dt><dd className="text-primary">{data.customerName}</dd></div>
                  <div className="flex gap-2"><dt className="text-secondary w-28 shrink-0">Jira Key:</dt><dd className="text-primary">{data.jiraProjectKey || '—'}</dd></div>
                  <div className="flex gap-2"><dt className="text-secondary w-28 shrink-0">Calendar Tag:</dt><dd className="text-primary">{data.calendarTag || '—'}</dd></div>
                </dl>
              </div>
            </>
          )}

          {error && <p className="text-xs text-danger">{error}</p>}
        </div>

        <div className="flex items-center justify-between p-5 border-t border-weak">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep((s) => s - 1) : onClose())}
            className="px-4 py-2 text-sm text-secondary hover:text-primary border border-weak rounded-md"
          >
            {step > 1 ? 'Back' : 'Cancel'}
          </button>
          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-4 py-2 text-sm bg-accent text-white rounded-md hover:bg-accent/90"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="px-4 py-2 text-sm bg-accent text-white rounded-md hover:bg-accent/90 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editProject ? 'Update Project' : 'Create Project'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProjectsListPage() {
  const { projects, refreshProjects, setActiveProject, activeProject } = useProject();
  const [showWizard, setShowWizard] = useState(false);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    refreshProjects();
  }, []);

  const handleDelete = useCallback(async (project: Project) => {
    if (!window.confirm(`Delete project "${project.name}"? This cannot be undone.`)) return;
    setDeletingId(project.id);
    try {
      await c3Action('Project', 'deleteProject', [project.id, 'current-user']);
      await refreshProjects();
      if (activeProject?.id === project.id) setActiveProject(null);
    } catch {
      // silently handle
    } finally {
      setDeletingId(null);
    }
  }, [activeProject, refreshProjects, setActiveProject]);

  const filtered = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.customerName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <FolderOpen className="w-5 h-5 text-secondary" />
          <h1 className="text-xl font-semibold text-primary">Projects</h1>
          <span className="text-sm text-secondary">({projects.length})</span>
        </div>
        <button
          type="button"
          onClick={() => { setEditProject(null); setShowWizard(true); }}
          className="flex items-center gap-1 px-3 py-1.5 text-sm bg-accent text-white rounded-md hover:bg-accent/90"
        >
          <Plus className="w-4 h-4" /> New Project
        </button>
      </div>

      <div className="mb-4">
        <input
          className="w-full max-w-sm px-3 py-2 border border-weak rounded-md bg-secondary text-primary text-sm focus:outline-none focus:ring-1 focus:ring-accent"
          placeholder="Search projects..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-secondary">
          <FolderOpen className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p>{search ? 'No projects match your search.' : 'No projects yet. Create one to get started.'}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-weak">
          <table className="w-full text-sm">
            <thead className="bg-secondary border-b border-weak">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-secondary">Project</th>
                <th className="text-left px-4 py-3 font-medium text-secondary">Customer</th>
                <th className="text-left px-4 py-3 font-medium text-secondary">Jira Key</th>
                <th className="text-left px-4 py-3 font-medium text-secondary">Calendar Tag</th>
                <th className="text-left px-4 py-3 font-medium text-secondary">Status</th>
                <th className="text-right px-4 py-3 font-medium text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((project) => (
                <tr key={project.id} className="border-b border-weak last:border-0 hover:bg-secondary/50">
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      className="font-medium text-primary hover:text-accent text-left"
                      onClick={() => setActiveProject(project)}
                    >
                      {project.name}
                      {activeProject?.id === project.id && (
                        <span className="ml-2 text-xs text-accent">(active)</span>
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-secondary">{project.customerName}</td>
                  <td className="px-4 py-3">
                    {project.jiraUrl ? (
                      <a
                        href={project.jiraUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent hover:underline flex items-center gap-1"
                      >
                        {project.jiraProjectKey || '—'}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-secondary">{project.jiraProjectKey || '—'}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-secondary">{project.calendarTag || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${project.status === 'Active' ? 'bg-success/10 text-success' : 'bg-base text-secondary'}`}>
                      {project.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => { setEditProject(project); setShowWizard(true); }}
                        className="p-1 text-secondary hover:text-primary"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(project)}
                        disabled={deletingId === project.id}
                        className="p-1 text-secondary hover:text-danger disabled:opacity-50"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showWizard && (
        <ProjectWizard
          onClose={() => { setShowWizard(false); setEditProject(null); }}
          onCreated={async () => {
            setShowWizard(false);
            setEditProject(null);
            await refreshProjects();
          }}
          editProject={editProject}
        />
      )}
    </div>
  );
}
