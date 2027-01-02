import React from 'react';
import { ExamProctoringManager } from '../../components/exam/ExamProctoringManager';
import { FacultyLayout } from '../../layouts/FacultyLayout';

export const FacultyExams: React.FC = () => {
  return (
    <FacultyLayout
      title="Exams & Anti-Cheating"
      subtitle="Configure examination policies, monitor live sessions, and manage violation records"
    >
      <ExamProctoringManager />
    </FacultyLayout>
  );
};
