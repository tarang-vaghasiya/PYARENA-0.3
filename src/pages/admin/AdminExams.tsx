import React from 'react';
import { ExamProctoringManager } from '../../components/exam/ExamProctoringManager';
import { AdminLayout } from '../../layouts/AdminLayout';

export const AdminExams: React.FC = () => {
  return (
    <AdminLayout
      title="Exams & Anti-Cheating"
      subtitle="Configure examination policies, monitor student activity, and authorize session resumes"
    >
      <ExamProctoringManager />
    </AdminLayout>
  );
};
