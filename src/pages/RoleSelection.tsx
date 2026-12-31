import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Code2, GraduationCap, ShieldCheck, Sparkles } from 'lucide-react';
import { PyArenaLogo } from '../components/common/PyArenaLogo';
import { RoleSelectionCard } from '../components/dashboard/RoleSelectionCard';
import { useApp } from '../context/AppContext';
import type { Role } from '../types';

export const RoleSelection: React.FC = () => {
  const navigate = useNavigate();
  const { setCurrentRole, students, questions, submissions } = useApp();

  const enterRole = (role: Role, path: string) => {
    setCurrentRole(role);
    navigate(path);
  };

  return (
    <div className="min-h-screen bg-[#FFF9E8] text-black flex flex-col justify-between">
      {/* Top Editorial Header */}
      <header className="border-b-2 border-black bg-white/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <PyArenaLogo size="md" showTagline />
          <div className="hidden sm:inline-flex items-center gap-2 rounded-full border-2 border-black bg-[#FFD13B] px-3.5 py-1 text-xs font-extrabold tracking-wide neo-shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>FRONTEND DEMONSTRATION</span>
          </div>
        </div>
      </header>

      {/* Main Role Selection Hero */}
      <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border-2 border-black bg-[#C8B6F0] px-4 py-1 text-xs font-extrabold uppercase tracking-wider neo-shadow-sm">
            College Coding Platform • Instant Role Preview
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-black">
            Welcome to PyArena
          </h1>
          <p className="mt-3 text-base sm:text-lg font-semibold text-black/75">
            Choose your arena and start your journey.
          </p>
        </div>

        {/* Exactly Three Large Interactive Cards */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          <RoleSelectionCard
            badge="ADMIN LOGIN"
            title="Admin Arena"
            description="Manage your coding arena."
            buttonText="Enter as Admin"
            accentBg="bg-[#FFD13B]"
            icon={<ShieldCheck className="w-7 h-7 text-black" />}
            onSelect={() => enterRole('admin', '/admin/dashboard')}
          />

          <RoleSelectionCard
            badge="FACULTY LOGIN"
            title="Faculty Studio"
            description="Create problems and manage coding practice."
            buttonText="Enter as Faculty"
            accentBg="bg-[#C8B6F0]"
            icon={<GraduationCap className="w-7 h-7 text-black" />}
            onSelect={() => enterRole('faculty', '/faculty/dashboard')}
          />

          <RoleSelectionCard
            badge="STUDENT LOGIN"
            title="Student Arena"
            description="Solve problems and improve your coding skills."
            buttonText="Enter as Student"
            accentBg="bg-[#8EE3C3]"
            icon={<Code2 className="w-7 h-7 text-black" />}
            onSelect={() => enterRole('student', '/student/dashboard')}
          />
        </div>

        {/* Quick Demo Snapshot Strip */}
        <div className="mt-10 rounded-2xl border-2 border-black bg-white p-5 neo-shadow">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-black/60">
                Ready-to-Explore Static Dataset
              </p>
              <p className="text-sm font-bold text-black mt-0.5">
                Click any card above for instant role-based navigation — no credentials or sign-in required.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <span className="rounded-xl border-2 border-black bg-[#FFF9E8] px-3 py-1.5 text-xs font-extrabold">
                {students.length} Students
              </span>
              <span className="rounded-xl border-2 border-black bg-[#FFF9E8] px-3 py-1.5 text-xs font-extrabold">
                {questions.length} Coding Problems
              </span>
              <span className="rounded-xl border-2 border-black bg-[#FFF9E8] px-3 py-1.5 text-xs font-extrabold">
                {submissions.length} Demo Submissions
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t-2 border-black bg-white py-4">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-2 px-4 sm:px-6 text-xs font-bold text-black/70">
          <span>PyArena. — CODE • PRACTICE • COMPETE</span>
          <span>Frontend-Only College Platform Demo (React + TypeScript + Monaco)</span>
        </div>
      </footer>
    </div>
  );
};
