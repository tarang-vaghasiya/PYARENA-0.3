import React, { useMemo } from 'react';
import { BarChart3, CheckCircle2, Flame, Target } from 'lucide-react';
import { ProgressCard } from '../../components/dashboard/ProgressCard';
import { StatCard } from '../../components/dashboard/StatCard';
import { useApp } from '../../context/AppContext';
import { StudentLayout } from '../../layouts/StudentLayout';

const WEEKLY_ACTIVITY = [
  { day: 'Mon', count: 3 },
  { day: 'Tue', count: 5 },
  { day: 'Wed', count: 2 },
  { day: 'Thu', count: 6 },
  { day: 'Fri', count: 4 },
  { day: 'Sat', count: 7 },
  { day: 'Sun', count: 3 },
];

export const StudentProgress: React.FC = () => {
  const { questions, solvedQuestionIds, activeStudent } = useApp();

  const published = useMemo(
    () => questions.filter((q) => q.status === 'Published'),
    [questions]
  );

  const byDifficulty = useMemo(() => {
    const groups = {
      Easy: { total: 0, solved: 0 },
      Medium: { total: 0, solved: 0 },
      Hard: { total: 0, solved: 0 },
    };
    published.forEach((q) => {
      groups[q.difficulty].total += 1;
      if (solvedQuestionIds.has(q.id)) groups[q.difficulty].solved += 1;
    });
    return groups;
  }, [published, solvedQuestionIds]);

  const byTopic = useMemo(() => {
    const map = new Map<string, { total: number; solved: number }>();
    published.forEach((q) => {
      const curr = map.get(q.topic) ?? { total: 0, solved: 0 };
      curr.total += 1;
      if (solvedQuestionIds.has(q.id)) curr.solved += 1;
      map.set(q.topic, curr);
    });
    return Array.from(map.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [published, solvedQuestionIds]);

  const overallPct = Math.round(
    (solvedQuestionIds.size / Math.max(1, published.length)) * 100
  );

  return (
    <StudentLayout
      title="Progress & Mastery"
      subtitle="Visual breakdown of your problem-solving progress across difficulties and topics"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Overall Completion"
          value={`${overallPct}%`}
          helper={`${solvedQuestionIds.size} of ${published.length} published solved`}
          icon={<Target className="w-5 h-5 text-black" />}
          accent="mint"
        />
        <StatCard
          label="Current Streak"
          value={`${activeStudent.streakDays} Days`}
          helper="Consistent campus practice"
          icon={<Flame className="w-5 h-5 text-black" />}
          accent="yellow"
        />
        <StatCard
          label="Total Arena Points"
          value={activeStudent.totalScore}
          helper="Demo score updated on accepted runs"
          icon={<CheckCircle2 className="w-5 h-5 text-black" />}
          accent="orange"
        />
      </div>

      {/* Difficulty Progress */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <ProgressCard
          title="Easy Mastery"
          completed={byDifficulty.Easy.solved}
          total={byDifficulty.Easy.total}
          color="mint"
        />
        <ProgressCard
          title="Medium Mastery"
          completed={byDifficulty.Medium.solved}
          total={byDifficulty.Medium.total}
          color="yellow"
        />
        <ProgressCard
          title="Hard Mastery"
          completed={byDifficulty.Hard.solved}
          total={byDifficulty.Hard.total}
          color="orange"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Topic Mastery */}
        <div className="rounded-2xl border-2 border-black bg-white p-5 neo-shadow">
          <h2 className="font-display text-lg font-bold mb-4">Topic Breakdown</h2>
          <div className="space-y-3.5">
            {byTopic.map(([topic, stats]) => {
              const pct = Math.round((stats.solved / Math.max(1, stats.total)) * 100);
              return (
                <div key={topic}>
                  <div className="flex items-center justify-between text-xs font-bold mb-1">
                    <span>{topic}</span>
                    <span>
                      {stats.solved}/{stats.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full border-2 border-black bg-[#FFF9E8]">
                    <div
                      className="h-full bg-[#C8B6F0] border-r-2 border-black transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Weekly Practice Chart */}
        <div className="rounded-2xl border-2 border-black bg-white p-5 neo-shadow flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-[#FFD13B]">
              <BarChart3 className="w-4 h-4 text-black" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Weekly Practice Rhythm</h2>
              <p className="text-xs text-black/65">Sample weekly solved attempts</p>
            </div>
          </div>

          <div className="mt-4 flex items-end justify-between gap-2 h-52 pt-6 px-2 border-b-2 border-black">
            {WEEKLY_ACTIVITY.map((item) => {
              const heightPct = Math.round((item.count / 8) * 100);
              return (
                <div key={item.day} className="flex flex-1 flex-col items-center gap-2 h-full justify-end">
                  <span className="text-xs font-extrabold">{item.count}</span>
                  <div
                    className="w-full max-w-[42px] rounded-t-xl border-2 border-b-0 border-black bg-[#FFA033] transition-all"
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between gap-2 px-2 pt-2">
            {WEEKLY_ACTIVITY.map((item) => (
              <span key={item.day} className="flex-1 text-center text-xs font-bold text-black/75">
                {item.day}
              </span>
            ))}
          </div>
        </div>
      </div>
    </StudentLayout>
  );
};
