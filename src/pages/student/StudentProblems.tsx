import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, Code2, LayoutGrid, List } from 'lucide-react';
import { DataTable, type Column } from '../../components/common/DataTable';
import { DifficultyBadge } from '../../components/common/DifficultyBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { SearchBar } from '../../components/common/SearchBar';
import { QuestionCard } from '../../components/questions/QuestionCard';
import { useApp } from '../../context/AppContext';
import { StudentLayout } from '../../layouts/StudentLayout';
import type { CodingQuestion } from '../../types';

export const StudentProblems: React.FC = () => {
  const navigate = useNavigate();
  const { questions, solvedQuestionIds } = useApp();

  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [topicFilter, setTopicFilter] = useState('All');
  const [solvedFilter, setSolvedFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const published = useMemo(
    () => questions.filter((q) => q.status === 'Published'),
    [questions]
  );

  const topics = useMemo(
    () => ['All', ...Array.from(new Set(published.map((q) => q.topic))).sort()],
    [published]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return published.filter((item) => {
      const isSolved = solvedQuestionIds.has(item.id);
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.topics.some((t) => t.toLowerCase().includes(q));
      const matchDiff =
        difficultyFilter === 'All' || item.difficulty === difficultyFilter;
      const matchTopic = topicFilter === 'All' || item.topic === topicFilter;
      const matchSolved =
        solvedFilter === 'All' ||
        (solvedFilter === 'Solved' && isSolved) ||
        (solvedFilter === 'Unsolved' && !isSolved);

      return matchSearch && matchDiff && matchTopic && matchSolved;
    });
  }, [published, search, difficultyFilter, topicFilter, solvedFilter, solvedQuestionIds]);

  const columns: Column<CodingQuestion>[] = [
    {
      key: 'status',
      header: 'Status',
      render: (q) =>
        solvedQuestionIds.has(q.id) ? (
          <span className="inline-flex items-center gap-1 rounded-full border-2 border-black bg-[#8EE3C3] px-2.5 py-0.5 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Solved
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border-2 border-black bg-[#C8B6F0] px-2.5 py-0.5 text-xs font-bold">
            <Circle className="w-3.5 h-3.5" />
            Unsolved
          </span>
        ),
    },
    {
      key: 'title',
      header: 'Problem',
      render: (q) => (
        <div>
          <p className="font-bold text-black">
            #{String(q.number).padStart(2, '0')} {q.title}
          </p>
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
      key: 'acceptance',
      header: 'Acceptance',
      render: (q) => <span className="font-mono text-xs font-bold">{q.acceptanceRate}%</span>,
    },
    {
      key: 'action',
      header: 'Workspace',
      render: (q) => (
        <PrimaryButton
          size="sm"
          icon={<Code2 className="w-3.5 h-3.5" />}
          onClick={() => navigate(`/student/problems/${q.id}`)}
        >
          Solve
        </PrimaryButton>
      ),
    },
  ];

  return (
    <StudentLayout
      title="Coding Problems"
      subtitle={`${solvedQuestionIds.size} of ${published.length} published challenges solved`}
      topbarActions={
        <div className="inline-flex rounded-xl border-2 border-black bg-white p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`rounded-lg px-2.5 py-1 text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
              viewMode === 'grid' ? 'bg-[#FFA033]' : ''
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Cards
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`rounded-lg px-2.5 py-1 text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
              viewMode === 'table' ? 'bg-[#FFA033]' : ''
            }`}
          >
            <List className="w-3.5 h-3.5" />
            List
          </button>
        </div>
      }
    >
      {/* Filters */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search problem title or topic..."
          className="w-full lg:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            label="Difficulty"
            value={difficultyFilter}
            onChange={setDifficultyFilter}
            options={[
              { label: 'All Difficulties', value: 'All' },
              { label: 'Easy', value: 'Easy' },
              { label: 'Medium', value: 'Medium' },
              { label: 'Hard', value: 'Hard' },
            ]}
          />
          <FilterDropdown
            label="Topic"
            value={topicFilter}
            onChange={setTopicFilter}
            options={topics.map((t) => ({ label: t === 'All' ? 'All Topics' : t, value: t }))}
          />
          <FilterDropdown
            label="State"
            value={solvedFilter}
            onChange={setSolvedFilter}
            options={[
              { label: 'All Status', value: 'All' },
              { label: 'Solved', value: 'Solved' },
              { label: 'Unsolved', value: 'Unsolved' },
            ]}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No coding problems found"
          description="Try clearing your search or topic filters."
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              isSolved={solvedQuestionIds.has(q.id)}
              actionLabel={solvedQuestionIds.has(q.id) ? 'Review' : 'Solve'}
              onAction={() => navigate(`/student/problems/${q.id}`)}
            />
          ))}
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filtered}
          keyExtractor={(q) => q.id}
        />
      )}
    </StudentLayout>
  );
};
