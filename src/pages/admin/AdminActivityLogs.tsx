import React, { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { useApp } from '../../context/AppContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import { formatRelativeTime } from '../../utils/helpers';

export const AdminActivityLogs: React.FC = () => {
  const { activityLogs } = useApp();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activityLogs.filter((log) => {
      const matchSearch =
        !q ||
        log.actorName.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.target.toLowerCase().includes(q);
      const matchCat = categoryFilter === 'All' || log.category === categoryFilter;
      return matchSearch && matchCat;
    });
  }, [activityLogs, search, categoryFilter]);

  return (
    <AdminLayout
      title="Activity Logs"
      subtitle="Chronological demonstration feed of actions made during this session"
    >
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search actor, action, or target..."
          className="w-full sm:max-w-sm"
        />
        <FilterDropdown
          label="Category"
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={[
            { label: 'All', value: 'All' },
            { label: 'Student', value: 'student' },
            { label: 'Group', value: 'group' },
            { label: 'Faculty', value: 'faculty' },
            { label: 'Question', value: 'question' },
            { label: 'Submission', value: 'submission' },
            { label: 'System', value: 'system' },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No activity logs found"
          description="Try resetting filters or perform a CRUD action in Students or Faculty."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-[#FFF9E8]">
                  <Activity className="w-4 h-4 text-black" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={log.actorRole.toUpperCase()} />
                    <span className="font-bold text-black">{log.actorName}</span>
                    <span className="text-sm text-black/75">{log.action}</span>
                    <span className="text-sm font-bold text-black">{log.target}</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-black/50">
                    Category: {log.category}
                  </p>
                </div>
              </div>
              <span className="rounded-lg border border-black bg-[#FFF9E8] px-2.5 py-1 text-xs font-bold">
                {formatRelativeTime(log.timestamp)}
              </span>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
};
