import React, { useEffect, useMemo, useState } from 'react';
import { Code, Download, MessageSquare, Save } from 'lucide-react';
import { DataTable, type Column } from '../../components/common/DataTable';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Modal } from '../../components/common/Modal';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { SearchBar } from '../../components/common/SearchBar';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { FacultyLayout } from '../../layouts/FacultyLayout';
import {
  facultyApi,
  type ReviewStatus,
  type SubmissionFeedback,
} from '../../services/facultyApi';
import type { Submission } from '../../types';
import { formatRelativeTime } from '../../utils/helpers';

export const FacultySubmissions: React.FC = () => {
  const { submissions } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected] = useState<Submission | null>(null);

  const [feedbackMap, setFeedbackMap] = useState<Record<string, SubmissionFeedback>>({});
  const [reviewScore, setReviewScore] = useState<string>('');
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>('Reviewed');
  const [reviewComment, setReviewComment] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState('');
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    let active = true;
    facultyApi
      .listFeedback()
      .then((items) => {
        if (!active) return;
        const map: Record<string, SubmissionFeedback> = {};
        for (const item of items) {
          map[item.submissionId] = item;
        }
        setFeedbackMap(map);
      })
      .catch(() => {
        // Non-blocking: submissions list still works without feedback endpoint
      });
    return () => {
      active = false;
    };
  }, []);

  const openInspect = (sub: Submission) => {
    setSelected(sub);
    setReviewNotice('');
    setReviewError('');
    const existing = feedbackMap[sub.id];
    if (existing) {
      setReviewScore(existing.score !== null && existing.score !== undefined ? String(existing.score) : '');
      setReviewStatus(existing.reviewStatus);
      setReviewComment(existing.comment);
    } else {
      setReviewScore('');
      setReviewStatus('Reviewed');
      setReviewComment('');
    }
  };

  const handleSaveFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !reviewComment.trim()) return;
    setSavingReview(true);
    setReviewError('');
    setReviewNotice('');
    try {
      const parsedScore = reviewScore.trim() === '' ? null : Number(reviewScore);
      const { feedback } = await facultyApi.saveFeedback(selected.id, {
        score: parsedScore !== null && !Number.isNaN(parsedScore) ? parsedScore : null,
        reviewStatus,
        comment: reviewComment.trim(),
      });
      setFeedbackMap((prev) => ({ ...prev, [selected.id]: feedback }));
      setReviewNotice('Review saved to faculty feedback log.');
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setSavingReview(false);
    }
  };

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

  const handleExportCsv = () => {
    const headers = [
      'Student',
      'GR Number',
      'Problem',
      'Language',
      'Status',
      'Passed',
      'Total Cases',
      'Runtime (ms)',
      'Submitted At',
      'Review Status',
      'Faculty Score',
      'Faculty Comment',
    ];
    const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = filtered.map((s) => {
      const fb = feedbackMap[s.id];
      return [
        s.studentName,
        s.grNumber,
        s.questionTitle,
        s.language,
        s.status,
        s.passedTestCases,
        s.totalTestCases,
        s.runtimeMs,
        s.submittedAt,
        fb?.reviewStatus ?? '',
        fb?.score ?? '',
        fb?.comment ?? '',
      ]
        .map(escape)
        .join(',');
    });
    const csv = [headers.map(escape).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pyarena-faculty-submissions.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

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
      key: 'review',
      header: 'Review',
      render: (s) => {
        const fb = feedbackMap[s.id];
        if (!fb) return <span className="text-xs text-black/45">Pending</span>;
        return (
          <span
            className={`inline-flex items-center gap-1 rounded-md border border-black px-2 py-0.5 text-[11px] font-bold ${
              fb.reviewStatus === 'Excellent'
                ? 'bg-[#8EE3C3]'
                : fb.reviewStatus === 'Needs Improvement'
                  ? 'bg-[#FFA033]'
                  : 'bg-[#FFD13B]'
            }`}
          >
            <MessageSquare className="w-3 h-3" />
            {fb.reviewStatus}
            {fb.score !== null && fb.score !== undefined ? ` (${fb.score})` : ''}
          </span>
        );
      },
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
          onClick={() => openInspect(s)}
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
      subtitle="Review student submission status, inspect code, leave faculty feedback, and export CSV reports"
      topbarActions={
        <SecondaryButton
          size="sm"
          variant="mint"
          icon={<Download className="w-4 h-4" />}
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
        >
          Export CSV
        </SecondaryButton>
      }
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
          <div className="space-y-4">
            <pre className="rounded-xl border-2 border-black bg-white p-4 font-mono text-xs overflow-x-auto whitespace-pre-wrap max-h-80">
              {selected.code}
            </pre>

            <form
              onSubmit={handleSaveFeedback}
              className="rounded-xl border-2 border-black bg-[#FFF9E8] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold">Faculty Review &amp; Feedback</h3>
                {feedbackMap[selected.id] && (
                  <span className="text-[11px] font-semibold text-black/60">
                    Last updated by {feedbackMap[selected.id].reviewedBy}
                  </span>
                )}
              </div>

              {reviewError && (
                <div className="rounded-lg border-2 border-black bg-[#FFD13B] p-2 text-xs font-bold">
                  {reviewError}
                </div>
              )}
              {reviewNotice && (
                <div className="rounded-lg border-2 border-black bg-[#8EE3C3] p-2 text-xs font-bold">
                  {reviewNotice}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold uppercase text-black/70">
                    Review Status
                  </label>
                  <select
                    value={reviewStatus}
                    onChange={(e) => setReviewStatus(e.target.value as ReviewStatus)}
                    className="rounded-xl border-2 border-black bg-white px-3 py-2 text-xs font-bold"
                  >
                    <option value="Reviewed">Reviewed</option>
                    <option value="Excellent">Excellent</option>
                    <option value="Needs Improvement">Needs Improvement</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold uppercase text-black/70">
                    Score (0–100, optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={reviewScore}
                    onChange={(e) => setReviewScore(e.target.value)}
                    placeholder="e.g. 92"
                    className="rounded-xl border-2 border-black bg-white px-3 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold uppercase text-black/70">
                  Feedback Comment
                </label>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Write constructive feedback on logic, time complexity, or edge cases..."
                  required
                  className="rounded-xl border-2 border-black bg-white p-2.5 text-xs font-medium"
                />
              </div>

              <div className="flex justify-end">
                <PrimaryButton
                  type="submit"
                  size="sm"
                  disabled={savingReview}
                  icon={<Save className="w-3.5 h-3.5" />}
                >
                  {savingReview ? 'Saving...' : 'Save Review'}
                </PrimaryButton>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </FacultyLayout>
  );
};
