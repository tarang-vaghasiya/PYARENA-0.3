import React from 'react';
import {
  Activity,
  BarChart3,
  Code2,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  Users,
  UsersRound,
} from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import type { NavItem } from '../components/layout/Sidebar';

interface AdminLayoutProps {
  title: string;
  subtitle?: string;
  topbarActions?: React.ReactNode;
  children: React.ReactNode;
}

const ADMIN_NAV: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/admin/dashboard',
    icon: <LayoutDashboard className="w-4 h-4" />,
    end: true,
  },
  {
    label: 'Students',
    to: '/admin/students',
    icon: <Users className="w-4 h-4" />,
  },
  {
    label: 'Student Progress',
    to: '/admin/student-progress',
    icon: <BarChart3 className="w-4 h-4" />,
  },
  {
    label: 'Student Groups',
    to: '/admin/groups',
    icon: <UsersRound className="w-4 h-4" />,
  },
  {
    label: 'Faculty',
    to: '/admin/faculty',
    icon: <GraduationCap className="w-4 h-4" />,
  },
  {
    label: 'Questions',
    to: '/admin/questions',
    icon: <Code2 className="w-4 h-4" />,
  },
  {
    label: 'Exams & Proctoring',
    to: '/admin/exams',
    icon: <ShieldAlert className="w-4 h-4" />,
  },
  {
    label: 'Submissions',
    to: '/admin/submissions',
    icon: <FileCheck2 className="w-4 h-4" />,
  },
  {
    label: 'Activity Logs',
    to: '/admin/activity-logs',
    icon: <Activity className="w-4 h-4" />,
  },
  {
    label: 'Settings',
    to: '/admin/settings',
    icon: <Settings className="w-4 h-4" />,
  },
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  title,
  subtitle,
  topbarActions,
  children,
}) => {
  return (
    <DashboardLayout
      role="admin"
      navItems={ADMIN_NAV}
      title={title}
      subtitle={subtitle}
      topbarActions={topbarActions}
    >
      {children}
    </DashboardLayout>
  );
};
