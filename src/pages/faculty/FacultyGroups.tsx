import React from 'react';
import { StudentGroupsManager } from '../../components/groups/StudentGroupsManager';
import { useApp } from '../../context/AppContext';
import { FacultyLayout } from '../../layouts/FacultyLayout';

export const FacultyGroups: React.FC = () => {
  const { activeFaculty, studentGroups } = useApp();

  return (
    <FacultyLayout
      title="Student Groups"
      subtitle={`Create lab batches and practice cohorts for your students (${studentGroups.length} groups)`}
    >
      <StudentGroupsManager actorRole="faculty" actorName={activeFaculty.name} />
    </FacultyLayout>
  );
};
