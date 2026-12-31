import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Code, ExternalLink } from 'lucide-react';
import { DataTable, type Column } from '../../components/common/DataTable';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Modal } from '../../components/common/Modal';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { StudentLayout } from '../../layouts/StudentLayout';
import type { Submission } from '../../types';
import { formatRelativeTime } from '../../utils/helpers';

export const StudentSubmissions: React.FC = () => {
  const navigate = useNavigate();
  const { submissions, activeStudent } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected] = useState<Submission | null>(null);

  const studentSubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return submissions
      .filter((s) => s.studentId === activeStudent.id || s.isDemoSimulated)
      .filter((s) => {
        const matchSearch =
          !q ||
          s.questionTitle.toLowerCase().includes(q) ||
          s.language.toLowerCase().includes(q);
        const matchStatus = statusFilter === 'All' || s.status === statusFilter;
        return matchSearch && matchStatus;
      });
  }, [submissions, activeStudent.id, search, statusFilter]);

  const columns: Column<Submission>[] = [
    {
      key: 'question',
      header: 'Problem',
      render: (s) => (
        <button
          type="button"
          onClick={() => navigate(`/student/problems/${s.questionId}`)}
          className="inline-flex items-center gap-1.5 font-bold text-black hover:underline cursor-pointer text-left"
        >
          <span>{s.questionTitle}</span>
          <ExternalLink className="w-3.5 h-3.5 text-black/50" />
        </button>
      ),
    },
    {
      key: 'language',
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
      render: (s) => (
        <div className="flex items-center gap-1.5">
          <StatusBadge status={s.status} />
          {s.isDemoSimulated && <StatusBadge status="DEMO" />}
        </div>
      ),
    },
    {
      key: 'cases',
      header: 'Test Cases',
      render: (s) => (
        <span className="font-mono text-xs font-bold">
          {s.passedTestCases}/{s.totalTestCases}
        </span>
      ),
    },
    {
      key: 'runtime',
      header: 'Sim. Runtime',
      render: (s) => <span className="font-mono text-xs">{s.runtimeMs} ms</span>,
    },
    {
      key: 'time',
      header: 'Submitted',
      render: (s) => (
        <span className="text-xs text-black/65">{formatRelativeTime(s.submittedAt)}</span>
      ),
    },
    {
      key: 'code',
      header: 'Code',
      render: (s) => (
        <button
          type="button"
          onClick={() => setSelected(s)}
          className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-white px-2.5 py-1 text-xs font-bold hover:bg-[#FFD13B] cursor-pointer"
        >
          <Code className="w-3.5 h-3.5" />
          View
        </button>
      ),
    },
  ];

  return (
    <StudentLayout
      title="My Submissions"
      subtitle={`Showing submission history for ${activeStudent.name} (${activeStudent.grNumber})`}
    >
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search problem title or language..."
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
        data={studentSubs}
        keyExtractor={(s) => s.id}
        emptyTitle="No submissions yet"
        emptyDescription="Open any coding problem and run a DEMO submission to see it recorded here."
      />

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.questionTitle} (${selected.language})` : ''}
        subtitle={
          selected
            ? `${selected.status} • ${selected.passedTestCases}/${selected.totalTestCases} demo test cases`
            : ''
        }
        size="lg"
      >
        {selected && (
          <pre className="rounded-xl border-2 border-black bg-white p-4 font-mono text-xs overflow-x-auto whitespace-pre-wrap">
            {selected.code}
          </pre>
        )}
      </Modal>
    </StudentLayout>
  );
};
