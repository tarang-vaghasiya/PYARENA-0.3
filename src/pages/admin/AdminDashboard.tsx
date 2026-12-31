import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Code2,
  FileCheck2,
  GraduationCap,
  Trophy,
  Users,
  UsersRound,
} from 'lucide-react';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ProgressCard } from '../../components/dashboard/ProgressCard';
import { StatCard } from '../../components/dashboard/StatCard';
import { useApp } from '../../context/AppContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import { formatRelativeTime } from '../../utils/helpers';

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { students, studentGroups, faculty, questions, submissions, activityLogs } = useApp();

  const activeStudents = students.filter((s) => s.status === 'Active').length;
  const publishedQuestions = questions.filter((q) => q.status === 'Published').length;
  const acceptedSubmissions = submissions.filter((s) => s.status === 'Accepted').length;

  const topStudents = [...students]
    .sort((a, b) => b.totalScore - a.totalScore)
    .slice(0, 5);

  const easyCount = questions.filter((q) => q.difficulty === 'Easy').length;
  const medCount = questions.filter((q) => q.difficulty === 'Medium').length;
  const hardCount = questions.filter((q) => q.difficulty === 'Hard').length;

  return (
    <AdminLayout
      title="Admin Command Center"
      subtitle="Manage college coding rosters, faculty problems, and platform demonstration data"
      topbarActions={
        <div className="flex items-center gap-2">
          <SecondaryButton
            size="sm"
            icon={<UsersRound className="w-4 h-4" />}
            onClick={() => navigate('/admin/groups')}
          >
            Groups ({studentGroups.length})
          </SecondaryButton>
          <PrimaryButton size="sm" onClick={() => navigate('/admin/students')}>
            Manage Students
          </PrimaryButton>
        </div>
      }
    >
      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Students"
          value={students.length}
          helper={`${activeStudents} active this semester`}
          icon={<Users className="w-5 h-5 text-black" />}
          accent="mint"
        />
        <StatCard
          label="Faculty Members"
          value={faculty.length}
          helper="Across CS, IT & AI departments"
          icon={<GraduationCap className="w-5 h-5 text-black" />}
          accent="lilac"
        />
        <StatCard
          label="Coding Questions"
          value={questions.length}
          helper={`${publishedQuestions} published in arena`}
          icon={<Code2 className="w-5 h-5 text-black" />}
          accent="orange"
        />
        <StatCard
          label="Total Submissions"
          value={submissions.length}
          helper={`${acceptedSubmissions} accepted (${Math.round(
            (acceptedSubmissions / Math.max(1, submissions.length)) * 100
          )}% pass rate)`}
          icon={<FileCheck2 className="w-5 h-5 text-black" />}
          accent="yellow"
        />
      </div>

      {/* Middle Section: Leaderboard + Problem Breakdown */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border-2 border-black bg-white p-5 neo-shadow">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-[#FFD13B]">
                <Trophy className="w-4 h-4 text-black" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold">Top Performing Students</h2>
                <p className="text-xs font-medium text-black/65">
                  Demo leaderboard ranked by total arena score
                </p>
              </div>
            </div>
            <SecondaryButton
              size="sm"
              onClick={() => navigate('/admin/students')}
              icon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              All 20+
            </SecondaryButton>
          </div>

          <div className="divide-y divide-black/15">
            {topStudents.map((stu, idx) => (
              <div
                key={stu.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-black bg-[#FFF9E8] font-display text-sm font-extrabold">
                    #{idx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-black">{stu.name}</p>
                    <p className="text-xs font-medium text-black/65">
                      {stu.grNumber} • {stu.department} (Sem {stu.semester})
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full border-2 border-black bg-[#8EE3C3] px-2.5 py-0.5 text-xs font-bold">
                    {stu.solvedCount} Solved
                  </span>
                  <span className="font-display text-sm font-bold text-black">
                    {stu.totalScore} pts
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <ProgressCard
            title="Easy Problems"
            completed={easyCount}
            total={questions.length}
            color="mint"
            subtitle="Foundational campus lab challenges"
          />
          <ProgressCard
            title="Medium Problems"
            completed={medCount}
            total={questions.length}
            color="yellow"
            subtitle="Core DSA & placement prep"
          />
          <ProgressCard
            title="Hard Problems"
            completed={hardCount}
            total={questions.length}
            color="orange"
            subtitle="Competitive programming tier"
          />
        </div>
      </div>

      {/* Bottom Section: Recent Activity Logs */}
      <div className="mt-6 rounded-2xl border-2 border-black bg-white p-5 neo-shadow">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-[#C8B6F0]">
              <Activity className="w-4 h-4 text-black" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Recent Arena Activity</h2>
              <p className="text-xs font-medium text-black/65">
                Live frontend state log of admin, faculty, and student actions
              </p>
            </div>
          </div>
          <SecondaryButton size="sm" onClick={() => navigate('/admin/activity-logs')}>
            View Full Log
          </SecondaryButton>
        </div>

        <div className="space-y-2.5">
          {activityLogs.slice(0, 5).map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-black bg-[#FFF9E8] px-4 py-2.5"
            >
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <StatusBadge status={log.actorRole.toUpperCase()} />
                <span className="font-bold text-black">{log.actorName}</span>
                <span className="text-black/75">{log.action}</span>
                <span className="font-bold text-black">{log.target}</span>
              </div>
              <span className="text-xs font-bold text-black/60">
                {formatRelativeTime(log.timestamp)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
};
