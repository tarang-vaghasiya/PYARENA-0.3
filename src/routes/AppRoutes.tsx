import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { RoleSelection } from '../pages/RoleSelection';
import { AdminActivityLogs } from '../pages/admin/AdminActivityLogs';
import { AdminDashboard } from '../pages/admin/AdminDashboard';
import { AdminExams } from '../pages/admin/AdminExams';
import { AdminFaculty } from '../pages/admin/AdminFaculty';
import { AdminGroups } from '../pages/admin/AdminGroups';
import { AdminQuestions } from '../pages/admin/AdminQuestions';
import { AdminSettings } from '../pages/admin/AdminSettings';
import { AdminStudentProgress } from '../pages/admin/AdminStudentProgress';
import { AdminStudents } from '../pages/admin/AdminStudents';
import { AdminSubmissions } from '../pages/admin/AdminSubmissions';
import { FacultyAnalytics } from '../pages/faculty/FacultyAnalytics';
import { FacultyAssignments } from '../pages/faculty/FacultyAssignments';
import { FacultyDashboard } from '../pages/faculty/FacultyDashboard';
import { FacultyExams } from '../pages/faculty/FacultyExams';
import { FacultyGroups } from '../pages/faculty/FacultyGroups';
import { FacultyQuestionForm } from '../pages/faculty/FacultyQuestionForm';
import { FacultyQuestions } from '../pages/faculty/FacultyQuestions';
import { FacultySettings } from '../pages/faculty/FacultySettings';
import { FacultyStudentProgress } from '../pages/faculty/FacultyStudentProgress';
import { FacultyStudents } from '../pages/faculty/FacultyStudents';
import { FacultySubmissions } from '../pages/faculty/FacultySubmissions';
import { StudentDashboard } from '../pages/student/StudentDashboard';
import { StudentExamWorkspace } from '../pages/student/StudentExamWorkspace';
import { StudentExams } from '../pages/student/StudentExams';
import { StudentProblemWorkspace } from '../pages/student/StudentProblemWorkspace';
import { StudentProblems } from '../pages/student/StudentProblems';
import { StudentProfile } from '../pages/student/StudentProfile';
import { StudentProgress } from '../pages/student/StudentProgress';
import { StudentSettings } from '../pages/student/StudentSettings';
import { StudentSubmissions } from '../pages/student/StudentSubmissions';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Login & Account Creation Landing Page */}
      <Route path="/" element={<RoleSelection />} />

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <Navigate to="/admin/dashboard" replace />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/students"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminStudents />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/student-progress"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminStudentProgress />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/groups"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminGroups />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/faculty"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminFaculty />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/questions"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminQuestions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/exams"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminExams />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/submissions"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminSubmissions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/activity-logs"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminActivityLogs />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminSettings />
          </ProtectedRoute>
        }
      />

      {/* Faculty Routes */}
      <Route
        path="/faculty"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <Navigate to="/faculty/dashboard" replace />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/dashboard"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultyDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/questions"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultyQuestions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/questions/create"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultyQuestionForm />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/questions/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultyQuestionForm />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/groups"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultyGroups />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/exams"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultyExams />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/submissions"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultySubmissions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/students"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultyStudents />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/student-progress"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultyStudentProgress />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/analytics"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultyAnalytics />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/assignments"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultyAssignments />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/settings"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultySettings />
          </ProtectedRoute>
        }
      />

      {/* Student Routes */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <Navigate to="/student/dashboard" replace />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/dashboard"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/problems"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentProblems />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/problems/:id"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentProblemWorkspace />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/exams"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentExams />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/exams/:examId"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentExamWorkspace />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/submissions"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentSubmissions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/progress"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentProgress />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/profile"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/settings"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentSettings />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
