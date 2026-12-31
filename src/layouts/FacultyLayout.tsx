import React from 'react';
import {
  BookOpenCheck,
  FileCheck2,
  LayoutDashboard,
  PlusSquare,
  Settings,
  UsersRound,
} from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import type { NavItem } from '../components/layout/Sidebar';

interface FacultyLayoutProps {
  title: string;
  subtitle?: string;
  topbarActions?: React.ReactNode;
  children: React.ReactNode;
}

const FACULTY_NAV: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/faculty/dashboard',
    icon: <LayoutDashboard className="w-4 h-4" />,
    end: true,
  },
  {
    label: 'Questions Bank',
    to: '/faculty/questions',
    icon: <BookOpenCheck className="w-4 h-4" />,
    end: true,
  },
  {
    label: 'Create Question',
    to: '/faculty/questions/create',
    icon: <PlusSquare className="w-4 h-4" />,
  },
  {
    label: 'Student Groups',
    to: '/faculty/groups',
    icon: <UsersRound className="w-4 h-4" />,
  },
  {
    label: 'Submissions',
    to: '/faculty/submissions',
    icon: <FileCheck2 className="w-4 h-4" />,
  },
  {
    label: 'Settings',
    to: '/faculty/settings',
    icon: <Settings className="w-4 h-4" />,
  },
];

export const FacultyLayout: React.FC<FacultyLayoutProps> = ({
  title,
  subtitle,
  topbarActions,
  children,
}) => {
  return (
    <DashboardLayout
      role="faculty"
      navItems={FACULTY_NAV}
      title={title}
      subtitle={subtitle}
      topbarActions={topbarActions}
    >
      {children}
    </DashboardLayout>
  );
};
