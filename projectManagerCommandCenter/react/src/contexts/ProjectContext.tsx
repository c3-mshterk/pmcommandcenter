import React, { createContext, useState, useContext, useCallback, useEffect } from 'react';
import { Project } from '@/Interfaces';
import { c3Action } from '@/c3Action';

interface ProjectContextValue {
  activeProject: Project | null;
  setActiveProject: (project: Project | null) => void;
  projects: Project[];
  refreshProjects: () => Promise<void>;
  isLoading: boolean;
}

const ProjectContext = createContext<ProjectContextValue>({
  activeProject: null,
  setActiveProject: () => {},
  projects: [],
  refreshProjects: async () => {},
  isLoading: false,
});

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [activeProject, setActiveProjectState] = useState<Project | null>(() => {
    try {
      const stored = localStorage.getItem('activeProjectId');
      return stored ? ({ id: stored } as Project) : null;
    } catch {
      return null;
    }
  });
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const refreshProjects = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await c3Action('Project', 'getAllProjects', [50, 0]);
      const objs: Project[] = result?.objs ?? [];
      setProjects(objs);
      if (activeProject?.id) {
        const found = objs.find((p) => p.id === activeProject.id);
        if (found) setActiveProjectState(found);
      }
    } catch {
      // keep previous state on error
    } finally {
      setIsLoading(false);
    }
  }, [activeProject?.id]);

  const setActiveProject = useCallback((project: Project | null) => {
    setActiveProjectState(project);
    try {
      if (project) {
        localStorage.setItem('activeProjectId', project.id);
      } else {
        localStorage.removeItem('activeProjectId');
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    refreshProjects();
  }, []);

  return (
    <ProjectContext.Provider value={{ activeProject, setActiveProject, projects, refreshProjects, isLoading }}>
      {children}
    </ProjectContext.Provider>
  );
}

export const useProject = () => {
  const context = useContext(ProjectContext);
  if (!context) throw new Error('useProject must be used within ProjectProvider');
  return context;
};
