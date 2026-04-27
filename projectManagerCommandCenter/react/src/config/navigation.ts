import {
  LayoutDashboard,
  FolderOpen,
  Calendar,
  CheckSquare,
  FileText,
  FileEdit,
  Trello,
  ScrollText,
} from 'lucide-react';

import { NavigationItem } from '@/types/navigation';

export const navigationConfig: NavigationItem[] = [
  {
    id: 'dashboard',
    path: '/',
    icon: LayoutDashboard,
    iconActive: LayoutDashboard,
    label: 'Dashboard',
    tooltip: 'Project Dashboard',
  },
  {
    id: 'projects',
    path: '/projects',
    icon: FolderOpen,
    iconActive: FolderOpen,
    label: 'Projects',
    tooltip: 'Manage Projects',
  },
  {
    id: 'calendar',
    path: '/calendar',
    icon: Calendar,
    iconActive: Calendar,
    label: 'Calendar',
    tooltip: 'Weekly Calendar & Meetings',
  },
  {
    id: 'sprint',
    path: '/sprint',
    icon: Trello,
    iconActive: Trello,
    label: 'Sprint',
    tooltip: 'Sprint Board',
  },
  {
    id: 'action-items',
    path: '/action-items',
    icon: CheckSquare,
    iconActive: CheckSquare,
    label: 'Actions',
    tooltip: 'Action Items',
  },
  {
    id: 'weekly-summary',
    path: '/weekly-summary',
    icon: FileText,
    iconActive: FileText,
    label: 'Summary',
    tooltip: 'Weekly Summary',
  },
  {
    id: 'memo',
    path: '/memo',
    icon: FileEdit,
    iconActive: FileEdit,
    label: 'Memo',
    tooltip: 'Executive Memo',
  },
  {
    id: 'audit',
    path: '/audit',
    icon: ScrollText,
    iconActive: ScrollText,
    label: 'Audit',
    tooltip: 'Audit Log',
  },
];

export const addNavigationItem = (item: NavigationItem) => {
  navigationConfig.push(item);
};

export const removeNavigationItem = (id: string) => {
  const index = navigationConfig.findIndex((item) => item.id === id);
  if (index > -1) {
    navigationConfig.splice(index, 1);
  }
};

export const updateNavigationBadge = (id: string, badge?: number) => {
  const item = navigationConfig.find((item) => item.id === id);
  if (item) {
    item.badge = badge;
  }
};
