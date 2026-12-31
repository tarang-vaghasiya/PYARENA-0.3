import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Archive,
  BookOpenCheck,
  CheckCircle2,
  FileCheck2,
  Plus,
  TrendingUp,
  UsersRound,
} from 'lucide-react';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ProgressCard } from '../../components/dashboard/ProgressCard';
import { StatCard } from '../../components/dashboard/StatCard';
import { useApp } from '../../context/AppContext';
import { FacultyLayout } from '../../layouts/FacultyLayout';
import { formatRelativeTime } from '../../utils/helpers';

export const FacultyDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { questions, submissions, activeFaculty, studentGroups } = useApp();

  const published = questions.filter((q) => q.status === 'Published');
  const archived = questions.filter((q) => q.status === 'Archived');
  const accepted = submissions.filter((s) => s.status === 'Accepted');
  const passRate = Math.round(
    (accepted.length / Math.max(1, submissions.length)) * 100
  );

  const easyTotal = questions.filter((q) => q.difficulty === 'Easy').length;
  const medTotal = questions.filter((q) => q.difficulty === 'Medium').length;
  const hardTotal = questions.filter((q) => q.difficulty === 'Hard').length;

  return (
    <FacultyLayout
      title="Faculty Studio"
      subtitle={`Welcome, ${activeFaculty.name} • ${activeFaculty.specialization}`}
      topbarActions={
        <div className="flex items-center gap-2">
          <SecondaryButton
            size="sm"
            icon={<UsersRound className="w-4 h-4" />}
            onClick={() => navigate('/faculty/groups')}
          >
            Groups ({studentGroups.length})
          </SecondaryButton>
          <PrimaryButton
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => navigate('/faculty/questions/create')}
          >
            Create Question
          </PrimaryButton>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Published Problems"
          value={published.length}
          helper="Visible to students in arena"
          icon={<BookOpenCheck className="w-5 h-5 text-black" />}
          accent="mint"
        />
        <StatCard
          label="Archived Problems"
          value={archived.length}
          helper="Hidden from active practice"
          icon={<Archive className="w-5 h-5 text-black" />}
          accent="yellow"
        />
        <StatCard
          label="Student Submissions"
          value={submissions.length}
          helper="Sample & demo evaluation logs"
          icon={<FileCheck2 className="w-5 h-5 text-black" />}
          accent="lilac"
        />
        <StatCard
          label="Avg. Pass Rate"
          value={`${passRate}%`}
          helper={`${accepted.length} accepted runs`}
          icon={<TrendingUp className="w-5 h-5 text-black" />}
          accent="orange"
        />
      </div>

      {/* Performance Statistics & Recent Submissions */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4">
          <div className="rounded-2xl border-2 border-black bg-white p-5 neo-shadow">
            <h2 className="font-display text-lg font-bold">Difficulty Distribution</h2>
            <p className="text-xs font-medium text-black/65 mb-4">
              Current balance across {questions.length} problem statements
            </p>
            <div className="space-y-3">
              <ProgressCard
                title="Easy"
                completed={easyTotal}
                total={questions.length}
                color="mint"
              />
              <ProgressCard
                title="Medium"
                completed={medTotal}
                total={questions.length}
                color="yellow"
              />
              <ProgressCard
                title="Hard"
                completed={hardTotal}
                total={questions.length}
                color="orange"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border-2 border-black bg-white p-5 neo-shadow">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-[#8EE3C3]">
                <CheckCircle2 className="w-4 h-4 text-black" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold">Recent Student Submissions</h2>
                <p className="text-xs font-medium text-black/65">
                  Latest practice runs across your problem set
                </p>
              </div>
            </div>
            <SecondaryButton size="sm" onClick={() => navigate('/faculty/submissions')}>
              View All
            </SecondaryButton>
          </div>

          <div className="divide-y divide-black/15">
            {submissions.slice(0, 7).map((sub) => (
              <div
                key={sub.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div>
                  <p className="text-sm font-bold text-black">{sub.questionTitle}</p>
                  <p className="text-xs font-medium text-black/65">
                    {sub.studentName} ({sub.grNumber}) • {sub.language}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <StatusBadge status={sub.status} />
                  <span className="text-xs font-bold text-black/55">
                    {formatRelativeTime(sub.submittedAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </FacultyLayout>
  );
};
