import React from 'react';
import {
  BarChart3,
  Code2,
  FileCheck2,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import type { NavItem } from '../components/layout/Sidebar';

interface StudentLayoutProps {
  title: string;
  subtitle?: string;
  topbarActions?: React.ReactNode;
  children: React.ReactNode;
  fullBleed?: boolean;
}

const STUDENT_NAV: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/student/dashboard',
    icon: <LayoutDashboard className="w-4 h-4" />,
    end: true,
  },
  {
    label: 'Problems',
    to: '/student/problems',
    icon: <Code2 className="w-4 h-4" />,
  },
  {
    label: 'Exams',
    to: '/student/exams',
    icon: <ShieldCheck className="w-4 h-4" />,
  },
  {
    label: 'Submissions',
    to: '/student/submissions',
    icon: <FileCheck2 className="w-4 h-4" />,
  },
  {
    label: 'Progress',
    to: '/student/progress',
    icon: <BarChart3 className="w-4 h-4" />,
  },
  {
    label: 'Profile',
    to: '/student/profile',
    icon: <UserCircle2 className="w-4 h-4" />,
  },
  {
    label: 'Settings',
    to: '/student/settings',
    icon: <Settings className="w-4 h-4" />,
  },
];

export const StudentLayout: React.FC<StudentLayoutProps> = ({
  title,
  subtitle,
  topbarActions,
  children,
  fullBleed = false,
}) => {
  return (
    <DashboardLayout
      role="student"
      navItems={STUDENT_NAV}
      title={title}
      subtitle={subtitle}
      topbarActions={topbarActions}
      fullBleed={fullBleed}
    >
      {children}
    </DashboardLayout>
  );
};
