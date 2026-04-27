import React, { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import SideNav from './components/SideNav/SideNav';
import ErrorReporterProvider from './components/ErrorBoundary/ErrorBoundary';
import { ProjectProvider } from './contexts/ProjectContext';

const DashboardPage = lazy(() => import('./pages/DashboardPage/DashboardPage'));
const ProjectsListPage = lazy(() => import('./pages/ProjectsListPage/ProjectsListPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage/CalendarPage'));
const MeetingDetailPage = lazy(() => import('./pages/MeetingDetailPage/MeetingDetailPage'));
const SprintBoardPage = lazy(() => import('./pages/SprintBoardPage/SprintBoardPage'));
const WeeklySummaryPage = lazy(() => import('./pages/WeeklySummaryPage/WeeklySummaryPage'));
const ExecutiveMemoPage = lazy(() => import('./pages/ExecutiveMemoPage/ExecutiveMemoPage'));
const ActionItemsPage = lazy(() => import('./pages/ActionItemsPage/ActionItemsPage'));
const AuditLogPage = lazy(() => import('./pages/AuditLogPage/AuditLogPage'));

if (import.meta.env.MODE === 'development') {
  const authToken = import.meta.env.VITE_C3_AUTH_TOKEN;
  if (authToken) document.cookie = `c3auth=${authToken}`;
}

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-secondary text-sm">Loading...</div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorReporterProvider>
      <ProjectProvider>
        <div className="h-screen flex max-w-full overflow-hidden">
          <SideNav />
          <div className="flex-1 flex flex-col min-w-0">
            <main className="flex-1 overflow-auto bg-base">
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/projects" element={<ProjectsListPage />} />
                  <Route path="/calendar" element={<CalendarPage />} />
                  <Route path="/meetings/:meetingId" element={<MeetingDetailPage />} />
                  <Route path="/sprint" element={<SprintBoardPage />} />
                  <Route path="/weekly-summary" element={<WeeklySummaryPage />} />
                  <Route path="/weekly-summary/:summaryId" element={<WeeklySummaryPage />} />
                  <Route path="/memo" element={<ExecutiveMemoPage />} />
                  <Route path="/memo/:memoId" element={<ExecutiveMemoPage />} />
                  <Route path="/action-items" element={<ActionItemsPage />} />
                  <Route path="/audit" element={<AuditLogPage />} />
                </Routes>
              </Suspense>
            </main>
          </div>
        </div>
      </ProjectProvider>
    </ErrorReporterProvider>
  );
}
