import React, { useMemo, useState } from 'react';
import { Code } from 'lucide-react';
import { DataTable, type Column } from '../../components/common/DataTable';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Modal } from '../../components/common/Modal';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { FacultyLayout } from '../../layouts/FacultyLayout';
import type { Submission } from '../../types';
import { formatRelativeTime } from '../../utils/helpers';

export const FacultySubmissions: React.FC = () => {
  const { submissions } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected] = useState<Submission | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return submissions.filter((s) => {
      const matchSearch =
        !q ||
        s.studentName.toLowerCase().includes(q) ||
        s.grNumber.toLowerCase().includes(q) ||
        s.questionTitle.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'All' || s.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [submissions, search, statusFilter]);

  const columns: Column<Submission>[] = [
    {
      key: 'student',
      header: 'Student',
      render: (s) => (
        <div>
          <p className="font-bold text-black">{s.studentName}</p>
          <p className="font-mono text-xs text-black/60">{s.grNumber}</p>
        </div>
      ),
    },
    {
      key: 'question',
      header: 'Problem',
      render: (s) => <span className="font-semibold">{s.questionTitle}</span>,
    },
    {
      key: 'lang',
      header: 'Language',
      render: (s) => (
        <span className="rounded-lg border border-black bg-[#FFF9E8] px-2 py-0.5 font-mono text-xs font-bold">
          {s.language}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => <StatusBadge status={s.status} />,
    },
    {
      key: 'score',
      header: 'Passed',
      render: (s) => (
        <span className="font-mono text-xs font-bold">
          {s.passedTestCases}/{s.totalTestCases}
        </span>
      ),
    },
    {
      key: 'time',
      header: 'Submitted',
      render: (s) => (
        <span className="text-xs text-black/65">{formatRelativeTime(s.submittedAt)}</span>
      ),
    },
    {
      key: 'inspect',
      header: 'Code',
      render: (s) => (
        <button
          type="button"
          onClick={() => setSelected(s)}
          className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-white px-2.5 py-1 text-xs font-bold hover:bg-[#FFD13B] cursor-pointer"
        >
          <Code className="w-3.5 h-3.5" />
          Inspect
        </button>
      ),
    },
  ];

  return (
    <FacultyLayout
      title="Student Submissions"
      subtitle="Review student submission status and inspect code samples"
    >
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search student, GR number, or problem..."
          className="w-full sm:max-w-sm"
        />
        <FilterDropdown
          label="Status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { label: 'All', value: 'All' },
            { label: 'Accepted', value: 'Accepted' },
            { label: 'Wrong Answer', value: 'Wrong Answer' },
            { label: 'Time Limit Exceeded', value: 'Time Limit Exceeded' },
            { label: 'Runtime Error', value: 'Runtime Error' },
          ]}
        />
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        keyExtractor={(s) => s.id}
        emptyTitle="No submissions match"
      />

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.questionTitle} — ${selected.studentName}` : ''}
        subtitle={selected ? `${selected.language} • ${selected.status}` : ''}
        size="lg"
      >
        {selected && (
          <pre className="rounded-xl border-2 border-black bg-white p-4 font-mono text-xs overflow-x-auto whitespace-pre-wrap">
            {selected.code}
          </pre>
        )}
      </Modal>
    </FacultyLayout>
  );
};
