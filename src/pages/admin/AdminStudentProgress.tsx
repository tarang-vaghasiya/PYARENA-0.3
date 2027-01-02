import React from 'react';
import { AllStudentsProgressView } from '../../components/progress/AllStudentsProgressView';
import { AdminLayout } from '../../layouts/AdminLayout';

export const AdminStudentProgress: React.FC = () => {
  return (
    <AdminLayout
      title="Student Progress & AI Check"
      subtitle="Monitor every student's completion progress bars and heuristic AI-usage signals in one section"
    >
      <AllStudentsProgressView />
    </AdminLayout>
  );
};
