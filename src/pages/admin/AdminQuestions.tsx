import React, { useMemo, useState } from 'react';
import { Eye } from 'lucide-react';
import { DataTable, type Column } from '../../components/common/DataTable';
import { DifficultyBadge } from '../../components/common/DifficultyBadge';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Modal } from '../../components/common/Modal';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import type { CodingQuestion } from '../../types';

export const AdminQuestions: React.FC = () => {
  const { questions, toggleQuestionStatus } = useApp();

  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [preview, setPreview] = useState<CodingQuestion | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.createdBy.toLowerCase().includes(q);
      const matchDiff =
        difficultyFilter === 'All' || item.difficulty === difficultyFilter;
      const matchStatus = statusFilter === 'All' || item.status === statusFilter;
      return matchSearch && matchDiff && matchStatus;
    });
  }, [questions, search, difficultyFilter, statusFilter]);

  const columns: Column<CodingQuestion>[] = [
    {
      key: 'number',
      header: '#',
      render: (q) => (
        <span className="rounded-lg border-2 border-black bg-[#FFF9E8] px-2 py-0.5 font-mono text-xs font-bold">
          {String(q.number).padStart(2, '0')}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Problem Title',
      render: (q) => (
        <div>
          <p className="font-bold text-black">{q.title}</p>
          <p className="text-xs text-black/60">{q.topics.join(' • ')}</p>
        </div>
      ),
    },
    {
      key: 'difficulty',
      header: 'Difficulty',
      render: (q) => <DifficultyBadge difficulty={q.difficulty} />,
    },
    {
      key: 'createdBy',
      header: 'Author',
      render: (q) => <span className="text-xs font-semibold">{q.createdBy}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (q) => (
        <button
          type="button"
          onClick={() => toggleQuestionStatus(q.id)}
          title="Click to toggle Published/Archived"
          className="cursor-pointer"
        >
          <StatusBadge status={q.status} />
        </button>
      ),
    },
    {
      key: 'preview',
      header: 'Inspect',
      render: (q) => (
        <button
          type="button"
          onClick={() => setPreview(q)}
          className="inline-flex items-center gap-1.5 rounded-lg border-2 border-black bg-white px-2.5 py-1 text-xs font-bold hover:bg-[#FFD13B] cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          View
        </button>
      ),
    },
  ];

  return (
    <AdminLayout
      title="Question Bank Overview"
      subtitle={`Viewing ${filtered.length} of ${questions.length} coding problems across the college arena`}
    >
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search problem title, topic, or faculty author..."
          className="w-full sm:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-3">
          <FilterDropdown
            label="Difficulty"
            value={difficultyFilter}
            onChange={setDifficultyFilter}
            options={[
              { label: 'All', value: 'All' },
              { label: 'Easy', value: 'Easy' },
              { label: 'Medium', value: 'Medium' },
              { label: 'Hard', value: 'Hard' },
            ]}
          />
          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { label: 'All', value: 'All' },
              { label: 'Published', value: 'Published' },
              { label: 'Archived', value: 'Archived' },
            ]}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        keyExtractor={(q) => q.id}
        emptyTitle="No questions match your filter"
      />

      <Modal
        isOpen={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview ? `#${preview.number} — ${preview.title}` : ''}
        subtitle={preview ? `Authored by ${preview.createdBy} • ${preview.topic}` : ''}
        size="lg"
      >
        {preview && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <DifficultyBadge difficulty={preview.difficulty} />
              <StatusBadge status={preview.status} />
            </div>
            <p className="text-sm leading-relaxed text-black/85">{preview.description}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border-2 border-black bg-white p-3">
                <p className="text-xs font-extrabold uppercase text-black/60 mb-1">
                  Sample Input
                </p>
                <pre className="font-mono text-xs whitespace-pre-wrap">{preview.sampleInput}</pre>
              </div>
              <div className="rounded-xl border-2 border-black bg-white p-3">
                <p className="text-xs font-extrabold uppercase text-black/60 mb-1">
                  Sample Output
                </p>
                <pre className="font-mono text-xs whitespace-pre-wrap">{preview.sampleOutput}</pre>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
};
