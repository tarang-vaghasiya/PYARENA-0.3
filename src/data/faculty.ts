import type { AdminProfile, FacultyMember } from '../types';

export const INITIAL_FACULTY: FacultyMember[] = [
  {
    id: 'fac-01',
    grNumber: 'FAC101',
    name: 'Dr. Kavita Deshpande',
    department: 'Computer Engineering',
    designation: 'Associate Professor',
    specialization: 'Algorithms & Dynamic Programming',
    questionsCreated: 14,
    status: 'Active',
    role: 'Faculty',
  },
  {
    id: 'fac-02',
    grNumber: 'FAC102',
    name: 'Prof. Rajeshwar Nair',
    department: 'Information Technology',
    designation: 'Assistant Professor',
    specialization: 'Data Structures & Graph Theory',
    questionsCreated: 10,
    status: 'Active',
    role: 'Faculty',
  },
  {
    id: 'fac-03',
    grNumber: 'FAC103',
    name: 'Prof. Sneha Trivedi',
    department: 'AI & Data Science',
    designation: 'Senior Lecturer',
    specialization: 'Python Systems & Competitive Logic',
    questionsCreated: 6,
    status: 'Active',
    role: 'Faculty',
  },
];

export const DEMO_ADMINS: AdminProfile[] = [
  {
    id: 'adm-01',
    grNumber: 'ADM001',
    name: 'Prof. Vikramaditya Rao',
    title: 'Arena Director & Dean of Computing',
    department: 'Central Coding Cell',
    role: 'Admin',
  },
  {
    id: 'adm-02',
    grNumber: 'ADM002',
    name: 'Neha Parekh',
    title: 'Platform Coordinator',
    department: 'Academic Assessment Cell',
    role: 'Admin',
  },
];
