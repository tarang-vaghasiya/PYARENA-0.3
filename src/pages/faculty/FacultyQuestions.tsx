import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Archive, CheckCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { DataTable, type Column } from '../../components/common/DataTable';
import { DifficultyBadge } from '../../components/common/DifficultyBadge';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Modal } from '../../components/common/Modal';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { SearchBar } from '../../components/common/SearchBar';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { FacultyLayout } from '../../layouts/FacultyLayout';
import type { CodingQuestion } from '../../types';

export const FacultyQuestions: React.FC = () => {
  const navigate = useNavigate();
  const { questions, toggleQuestionStatus, deleteQuestion } = useApp();

  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [deleteTarget, setDeleteTarget] = useState<CodingQuestion | null>(null);
  const [actionError, setActionError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q);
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
      header: 'Problem',
      render: (q) => (
        <div>
          <p className="font-bold text-black">{q.title}</p>
          <p className="text-xs text-black/60">
            {q.topic} • {q.testCases.length} test cases
          </p>
        </div>
      ),
    },
    {
      key: 'difficulty',
      header: 'Difficulty',
      render: (q) => <DifficultyBadge difficulty={q.difficulty} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (q) => <StatusBadge status={q.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (q) => (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/faculty/questions/${q.id}/edit`)}
            className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-white px-2.5 py-1 text-xs font-bold hover:bg-[#FFD13B] cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit
          </button>

          <button
            type="button"
            onClick={async () => {
              setActionError('');
              try {
                await toggleQuestionStatus(q.id);
              } catch (err) {
                setActionError(
                  err instanceof Error ? err.message : 'Unable to update question status.'
                );
              }
            }}
            className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-white px-2.5 py-1 text-xs font-bold hover:bg-[#8EE3C3] cursor-pointer"
          >
            {q.status === 'Published' ? (
              <>
                <Archive className="w-3.5 h-3.5" />
                Archive
              </>
            ) : (
              <>
                <CheckCircle className="w-3.5 h-3.5" />
                Publish
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setDeleteTarget(q)}
            className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFA033] cursor-pointer"
            aria-label={`Delete ${q.title}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <FacultyLayout
      title="Questions Management"
      subtitle="Create, edit, publish, archive, or remove coding questions saved in MongoDB"
      topbarActions={
        <PrimaryButton
          size="sm"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => navigate('/faculty/questions/create')}
        >
          New Question
        </PrimaryButton>
      }
    >
      {actionError && (
        <div className="mb-4 rounded-xl border-2 border-black bg-[#FFD13B] p-3.5 text-sm font-bold">
          {actionError}
        </div>
      )}

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search questions by title or topic..."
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
        emptyTitle="No questions found"
      />

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Coding Question?"
        size="sm"
      >
        <p className="text-sm font-medium text-black/80">
          Are you sure you want to remove <strong>{deleteTarget?.title}</strong> from the
          demonstration bank?
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <SecondaryButton onClick={() => setDeleteTarget(null)}>Cancel</SecondaryButton>
          <PrimaryButton
            disabled={deleting}
            onClick={async () => {
              if (!deleteTarget) return;
              setDeleting(true);
              setActionError('');
              try {
                await deleteQuestion(deleteTarget.id);
                setDeleteTarget(null);
              } catch (err) {
                setActionError(
                  err instanceof Error ? err.message : 'Unable to delete question.'
                );
                setDeleteTarget(null);
              } finally {
                setDeleting(false);
              }
            }}
          >
            {deleting ? 'Deleting...' : 'Confirm Delete'}
          </PrimaryButton>
        </div>
      </Modal>
    </FacultyLayout>
  );
};
