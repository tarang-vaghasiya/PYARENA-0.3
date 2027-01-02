import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flame,
  GraduationCap,
  ShieldCheck,
  ShieldOff,
  Trophy,
} from 'lucide-react';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { StudentLayout } from '../../layouts/StudentLayout';
import {
  getStudentProtectionPref,
  setStudentProtectionPref,
} from '../../utils/helpers';

export const StudentProfile: React.FC = () => {
  const { authUser, activeStudent, questions, solvedQuestionIds } = useApp();
  const [protectionOn, setProtectionOn] = useState<boolean>(() =>
    getStudentProtectionPref(authUser?.id)
  );

  const solvedQuestions = questions.filter((q) => solvedQuestionIds.has(q.id));

  const badges = [
    { name: 'First Solve', desc: 'Completed your first arena challenge', bg: 'bg-[#8EE3C3]' },
    { name: 'Python Sprinter', desc: 'Submitted 5+ Python solutions', bg: 'bg-[#FFD13B]' },
    { name: '14-Day Streak', desc: 'Consistent daily problem solving', bg: 'bg-[#FFA033]' },
    { name: 'DSA Explorer', desc: 'Solved problems across 4+ topics', bg: 'bg-[#C8B6F0]' },
  ];

  const handleToggleProtection = () => {
    const next = !protectionOn;
    setProtectionOn(next);
    setStudentProtectionPref(authUser?.id, next);
  };

  return (
    <StudentLayout
      title="Student Profile"
      subtitle="Campus coding profile & achievements"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile Card */}
        <div className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow relative">
          {/* Icon-only Shield Logo toggle */}
          <button
            type="button"
            onClick={handleToggleProtection}
            aria-label={protectionOn ? 'Protection ON' : 'Protection OFF'}
            title={protectionOn ? 'Protection ON' : 'Protection OFF'}
            className={`absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black neo-shadow-sm cursor-pointer transition-colors ${
              protectionOn
                ? 'bg-[#8EE3C3] hover:bg-[#FFD13B]'
                : 'bg-[#FFF9E8] hover:bg-[#8EE3C3]'
            }`}
          >
            {protectionOn ? (
              <ShieldCheck className="w-4 h-4 text-black" />
            ) : (
              <ShieldOff className="w-4 h-4 text-black/60" />
            )}
          </button>

          <div className="flex items-center gap-4 pr-10">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-black bg-[#FFA033] font-display text-2xl font-extrabold neo-shadow-sm">
              {activeStudent.name
                .split(' ')
                .map((n) => n[0])
                .join('')}
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-black">
                {activeStudent.name}
              </h2>
              <p className="font-mono text-xs font-bold text-black/70">
                {activeStudent.grNumber}
              </p>
              <div className="mt-1.5">
                <StatusBadge status={activeStudent.status} />
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t-2 border-black/15 pt-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-black/65 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4" /> Department
              </span>
              <span className="font-bold text-black">{activeStudent.department}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-black/65">Semester</span>
              <span className="font-bold text-black">Semester {activeStudent.semester}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-black/65 flex items-center gap-1.5">
                <Trophy className="w-4 h-4" /> Arena Score
              </span>
              <span className="font-display font-bold text-black">
                {activeStudent.totalScore} pts
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-black/65 flex items-center gap-1.5">
                <Flame className="w-4 h-4" /> Streak
              </span>
              <span className="font-bold text-black">{activeStudent.streakDays} days</span>
            </div>
          </div>
        </div>

        {/* Badges & Solved Problems */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow">
            <h3 className="font-display text-lg font-bold mb-4 flex items-center gap-2">
              <Award className="w-5 h-5 text-[#FFA033]" />
              Earned Badges
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {badges.map((b) => (
                <div
                  key={b.name}
                  className={`rounded-xl border-2 border-black p-3.5 ${b.bg}`}
                >
                  <p className="font-display text-sm font-bold text-black">{b.name}</p>
                  <p className="text-xs font-medium text-black/75 mt-0.5">{b.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow">
            <h3 className="font-display text-lg font-bold mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-black" />
              Solved Problems ({solvedQuestions.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {solvedQuestions.map((q) => (
                <span
                  key={q.id}
                  className="rounded-xl border-2 border-black bg-[#FFF9E8] px-3 py-1.5 text-xs font-bold"
                >
                  #{String(q.number).padStart(2, '0')} {q.title}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
};
