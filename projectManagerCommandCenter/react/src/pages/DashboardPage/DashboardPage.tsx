import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, Calendar, CheckSquare, FileText, ExternalLink, Plus } from 'lucide-react';
import { useProject } from '@/contexts/ProjectContext';
import { c3Action } from '@/c3Action';
import { Project, ProjectStats } from '@/Interfaces';

interface ProjectCard {
  project: Project;
  stats: ProjectStats | null;
  loading: boolean;
}

function StatBadge({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="flex flex-col items-center p-3 rounded-lg bg-secondary">
      <span className={`text-2xl font-bold ${color}`}>{value}</span>
      <span className="text-xs text-secondary mt-1">{label}</span>
    </div>
  );
}

export default function DashboardPage() {
  const { projects, activeProject, setActiveProject, refreshProjects } = useProject();
  const [cards, setCards] = useState<ProjectCard[]>([]);
  const navigate = useNavigate();

  const loadStats = useCallback(async (project: Project): Promise<ProjectStats | null> => {
    try {
      return await c3Action('Project', 'getProjectStats', [project.id]);
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (projects.length === 0) return;
    const initial: ProjectCard[] = projects.map((p) => ({ project: p, stats: null, loading: true }));
    setCards(initial);

    projects.forEach(async (p, idx) => {
      const stats = await loadStats(p);
      setCards((prev) => {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], stats, loading: false };
        return updated;
      });
    });
  }, [projects, loadStats]);

  useEffect(() => {
    refreshProjects();
  }, []);

  const handleSelectProject = (project: Project) => {
    setActiveProject(project);
    navigate('/calendar');
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <LayoutDashboard className="w-5 h-5 text-secondary" />
          <h1 className="text-xl font-semibold text-primary">Dashboard</h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('/projects')}
          className="flex items-center gap-1 px-3 py-1.5 text-sm bg-accent text-white rounded-md hover:bg-accent/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      {cards.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-secondary">
          <LayoutDashboard className="w-12 h-12 mb-3 opacity-30" />
          <p className="text-lg font-medium">No projects yet</p>
          <p className="text-sm mt-1">Create your first project to get started.</p>
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="mt-4 px-4 py-2 bg-accent text-white rounded-md hover:bg-accent/90 transition-colors text-sm"
          >
            Create Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {cards.map(({ project, stats, loading }) => (
            <div
              key={project.id}
              className={`rounded-lg border p-4 bg-secondary transition-all cursor-pointer hover:shadow-md ${
                activeProject?.id === project.id ? 'border-accent ring-1 ring-accent' : 'border-weak'
              }`}
              onClick={() => handleSelectProject(project)}
              onKeyDown={(e) => e.key === 'Enter' && handleSelectProject(project)}
              role="button"
              tabIndex={0}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h2 className="font-semibold text-primary text-base leading-tight">{project.name}</h2>
                  <p className="text-xs text-secondary mt-0.5">{project.customerName}</p>
                </div>
                {activeProject?.id === project.id && (
                  <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full border border-accent/30">
                    Active
                  </span>
                )}
              </div>

              {loading ? (
                <div className="grid grid-cols-3 gap-2 mt-3">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-16 rounded-lg bg-base animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 mt-3">
                  <StatBadge label="Meetings" value={stats?.meetingCount ?? 0} color="text-primary" />
                  <StatBadge label="Pending" value={stats?.pendingActionItems ?? 0} color="text-warning" />
                  <StatBadge label="Pushed" value={stats?.pushedActionItems ?? 0} color="text-success" />
                </div>
              )}

              <div className="flex items-center gap-3 mt-3 pt-3 border-t border-weak">
                <button
                  type="button"
                  className="flex items-center gap-1 text-xs text-secondary hover:text-primary"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveProject(project);
                    navigate('/calendar');
                  }}
                >
                  <Calendar className="w-3 h-3" /> Calendar
                </button>
                <button
                  type="button"
                  className="flex items-center gap-1 text-xs text-secondary hover:text-primary"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveProject(project);
                    navigate('/action-items');
                  }}
                >
                  <CheckSquare className="w-3 h-3" /> Actions
                </button>
                <button
                  type="button"
                  className="flex items-center gap-1 text-xs text-secondary hover:text-primary"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveProject(project);
                    navigate('/weekly-summary');
                  }}
                >
                  <FileText className="w-3 h-3" /> Summary
                </button>
                {project.sharePointUrl && (
                  <a
                    href={project.sharePointUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-secondary hover:text-primary ml-auto"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ExternalLink className="w-3 h-3" /> SharePoint
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
