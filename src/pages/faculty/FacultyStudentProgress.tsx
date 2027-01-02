import React from 'react';
import { AllStudentsProgressView } from '../../components/progress/AllStudentsProgressView';
import { FacultyLayout } from '../../layouts/FacultyLayout';

export const FacultyStudentProgress: React.FC = () => {
  return (
    <FacultyLayout
      title="Student Progress & AI Check"
      subtitle="Monitor every student's completion progress bars and heuristic AI-usage signals in one section"
    >
      <AllStudentsProgressView />
    </FacultyLayout>
  );
};
