import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { RoleSelection } from '../pages/RoleSelection';
import { AdminActivityLogs } from '../pages/admin/AdminActivityLogs';
import { AdminDashboard } from '../pages/admin/AdminDashboard';
import { AdminFaculty } from '../pages/admin/AdminFaculty';
import { AdminGroups } from '../pages/admin/AdminGroups';
import { AdminQuestions } from '../pages/admin/AdminQuestions';
import { AdminSettings } from '../pages/admin/AdminSettings';
import { AdminStudents } from '../pages/admin/AdminStudents';
import { AdminSubmissions } from '../pages/admin/AdminSubmissions';
import { FacultyDashboard } from '../pages/faculty/FacultyDashboard';
import { FacultyGroups } from '../pages/faculty/FacultyGroups';
import { FacultyQuestionForm } from '../pages/faculty/FacultyQuestionForm';
import { FacultyQuestions } from '../pages/faculty/FacultyQuestions';
import { FacultySettings } from '../pages/faculty/FacultySettings';
import { FacultySubmissions } from '../pages/faculty/FacultySubmissions';
import { StudentDashboard } from '../pages/student/StudentDashboard';
import { StudentProblemWorkspace } from '../pages/student/StudentProblemWorkspace';
import { StudentProblems } from '../pages/student/StudentProblems';
import { StudentProfile } from '../pages/student/StudentProfile';
import { StudentProgress } from '../pages/student/StudentProgress';
import { StudentSettings } from '../pages/student/StudentSettings';
import { StudentSubmissions } from '../pages/student/StudentSubmissions';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Role Selection Landing Page */}
      <Route path="/" element={<RoleSelection />} />

      {/* Admin Routes */}
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
      <Route path="/admin/students" element={<AdminStudents />} />
      <Route path="/admin/groups" element={<AdminGroups />} />
      <Route path="/admin/faculty" element={<AdminFaculty />} />
      <Route path="/admin/questions" element={<AdminQuestions />} />
      <Route path="/admin/submissions" element={<AdminSubmissions />} />
      <Route path="/admin/activity-logs" element={<AdminActivityLogs />} />
      <Route path="/admin/settings" element={<AdminSettings />} />

      {/* Faculty Routes */}
      <Route path="/faculty" element={<Navigate to="/faculty/dashboard" replace />} />
      <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
      <Route path="/faculty/questions" element={<FacultyQuestions />} />
      <Route path="/faculty/questions/create" element={<FacultyQuestionForm />} />
      <Route path="/faculty/questions/:id/edit" element={<FacultyQuestionForm />} />
      <Route path="/faculty/groups" element={<FacultyGroups />} />
      <Route path="/faculty/submissions" element={<FacultySubmissions />} />
      <Route path="/faculty/settings" element={<FacultySettings />} />

      {/* Student Routes */}
      <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
      <Route path="/student/dashboard" element={<StudentDashboard />} />
      <Route path="/student/problems" element={<StudentProblems />} />
      <Route path="/student/problems/:id" element={<StudentProblemWorkspace />} />
      <Route path="/student/submissions" element={<StudentSubmissions />} />
      <Route path="/student/progress" element={<StudentProgress />} />
      <Route path="/student/profile" element={<StudentProfile />} />
      <Route path="/student/settings" element={<StudentSettings />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
