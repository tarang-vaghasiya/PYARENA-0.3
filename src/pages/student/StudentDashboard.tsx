import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Award, CheckCircle2, Flame, Trophy } from 'lucide-react';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ProgressCard } from '../../components/dashboard/ProgressCard';
import { StatCard } from '../../components/dashboard/StatCard';
import { QuestionCard } from '../../components/questions/QuestionCard';
import { useApp } from '../../context/AppContext';
import { StudentLayout } from '../../layouts/StudentLayout';
import { formatRelativeTime } from '../../utils/helpers';

export const StudentDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { activeStudent, questions, solvedQuestionIds, submissions, students } = useApp();

  const published = questions.filter((q) => q.status === 'Published');
  const easyQs = published.filter((q) => q.difficulty === 'Easy');
  const medQs = published.filter((q) => q.difficulty === 'Medium');
  const hardQs = published.filter((q) => q.difficulty === 'Hard');

  const easySolved = easyQs.filter((q) => solvedQuestionIds.has(q.id)).length;
  const medSolved = medQs.filter((q) => solvedQuestionIds.has(q.id)).length;
  const hardSolved = hardQs.filter((q) => solvedQuestionIds.has(q.id)).length;

  const rank =
    [...students]
      .sort((a, b) => b.totalScore - a.totalScore)
      .findIndex((s) => s.id === activeStudent.id) + 1;

  const recommended = published
    .filter((q) => !solvedQuestionIds.has(q.id))
    .slice(0, 3);

  const mySubmissions = submissions
    .filter((s) => s.studentId === activeStudent.id || s.isDemoSimulated)
    .slice(0, 5);

  return (
    <StudentLayout
      title={`Welcome back, ${activeStudent.name.split(' ')[0]}!`}
      subtitle={`${activeStudent.grNumber} • ${activeStudent.department} • Semester ${activeStudent.semester}`}
      topbarActions={
        <PrimaryButton
          size="sm"
          icon={<ArrowRight className="w-4 h-4" />}
          onClick={() => navigate('/student/problems')}
        >
          Browse Problems
        </PrimaryButton>
      }
    >
      {/* Top Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Solved Problems"
          value={`${solvedQuestionIds.size} / ${published.length}`}
          helper="Tracks solved questions in this demo"
          icon={<CheckCircle2 className="w-5 h-5 text-black" />}
          accent="mint"
        />
        <StatCard
          label="Arena Score"
          value={activeStudent.totalScore}
          helper="Points earned across challenges"
          icon={<Trophy className="w-5 h-5 text-black" />}
          accent="orange"
        />
        <StatCard
          label="Practice Streak"
          value={`${activeStudent.streakDays} Days`}
          helper="Keep practicing daily"
          icon={<Flame className="w-5 h-5 text-black" />}
          accent="yellow"
        />
        <StatCard
          label="Campus Rank"
          value={`#${rank || 1}`}
          helper={`Out of ${students.length} demo students`}
          icon={<Award className="w-5 h-5 text-black" />}
          accent="lilac"
        />
      </div>

      {/* Progress Row */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <ProgressCard
          title="Easy Track"
          completed={easySolved}
          total={easyQs.length}
          color="mint"
          subtitle="Warm-up & fundamentals"
        />
        <ProgressCard
          title="Medium Track"
          completed={medSolved}
          total={medQs.length}
          color="yellow"
          subtitle="Interview & lab core"
        />
        <ProgressCard
          title="Hard Track"
          completed={hardSolved}
          total={hardQs.length}
          color="orange"
          subtitle="Advanced algorithms"
        />
      </div>

      {/* Recommended Problems */}
      <div className="mt-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-black">
              Recommended Next Challenges
            </h2>
            <p className="text-xs font-medium text-black/65">
              Jump straight into the interactive Monaco coding workspace
            </p>
          </div>
          <SecondaryButton size="sm" onClick={() => navigate('/student/problems')}>
            All Problems
          </SecondaryButton>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {recommended.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              isSolved={solvedQuestionIds.has(q.id)}
              actionLabel="Solve Now"
              onAction={() => navigate(`/student/problems/${q.id}`)}
            />
          ))}
        </div>
      </div>

      {/* Recent Submissions */}
      <div className="mt-6 rounded-2xl border-2 border-black bg-white p-5 neo-shadow">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-lg font-bold">Recent Submissions</h2>
          <SecondaryButton size="sm" onClick={() => navigate('/student/submissions')}>
            Full History
          </SecondaryButton>
        </div>

        {mySubmissions.length === 0 ? (
          <p className="text-sm text-black/65">
            No submissions yet — open a problem to submit your first demo run!
          </p>
        ) : (
          <div className="divide-y divide-black/15">
            {mySubmissions.map((sub) => (
              <div
                key={sub.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div>
                  <p className="font-bold text-sm text-black">{sub.questionTitle}</p>
                  <p className="text-xs text-black/60">
                    {sub.language} • {sub.passedTestCases}/{sub.totalTestCases} test cases
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={sub.status} />
                  {sub.isDemoSimulated && <StatusBadge status="DEMO" />}
                  <span className="text-xs font-bold text-black/55">
                    {formatRelativeTime(sub.submittedAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StudentLayout>
  );
};
