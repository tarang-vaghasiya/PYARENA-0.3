import React from 'react';
import {
  BarChart3,
  BookOpenCheck,
  CalendarClock,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  PlusSquare,
  Settings,
  ShieldAlert,
  Target,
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
    label: 'Exams & Proctoring',
    to: '/faculty/exams',
    icon: <ShieldAlert className="w-4 h-4" />,
  },
  {
    label: 'Submissions',
    to: '/faculty/submissions',
    icon: <FileCheck2 className="w-4 h-4" />,
  },
  {
    label: 'Students',
    to: '/faculty/students',
    icon: <GraduationCap className="w-4 h-4" />,
  },
  {
    label: 'Student Progress',
    to: '/faculty/student-progress',
    icon: <Target className="w-4 h-4" />,
  },
  {
    label: 'Analytics',
    to: '/faculty/analytics',
    icon: <BarChart3 className="w-4 h-4" />,
  },
  {
    label: 'Assignments',
    to: '/faculty/assignments',
    icon: <CalendarClock className="w-4 h-4" />,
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
