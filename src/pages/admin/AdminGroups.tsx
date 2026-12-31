import React from 'react';
import { StudentGroupsManager } from '../../components/groups/StudentGroupsManager';
import { useApp } from '../../context/AppContext';
import { AdminLayout } from '../../layouts/AdminLayout';

export const AdminGroups: React.FC = () => {
  const { admins, activeAdminIndex, studentGroups } = useApp();
  const activeAdmin = admins[activeAdminIndex] ?? admins[0];

  return (
    <AdminLayout
      title="Student Groups"
      subtitle={`Create and organize student cohorts, lab batches, and contest groups (${studentGroups.length} groups)`}
    >
      <StudentGroupsManager
        actorRole="admin"
        actorName={activeAdmin?.name ?? 'Admin Demo'}
      />
    </AdminLayout>
  );
};
