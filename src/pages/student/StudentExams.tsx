import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Code2,
  Lock,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { StudentLayout } from '../../layouts/StudentLayout';
import type { Exam } from '../../types';

export const StudentExams: React.FC = () => {
  const navigate = useNavigate();
  const { exams, refreshData } = useApp();
  const [rulesExam, setRulesExam] = useState<Exam | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshData();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <StudentLayout
      title="Proctored Examinations"
      subtitle="Timed assessments with automated anti-cheating monitoring"
      topbarActions={
        <SecondaryButton
          size="sm"
          icon={<RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />}
          onClick={() => void handleRefresh()}
        >
          Refresh Exams
        </SecondaryButton>
      }
    >
      {exams.length === 0 ? (
        <EmptyState
          title="No active examinations"
          description="Your instructors have not published any examinations yet. Check Coding Problems for practice!"
          action={
            <PrimaryButton onClick={() => navigate('/student/problems')}>
              Browse Practice Problems
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {exams.map((exam) => {
            const sess = exam.mySession;
            const status = sess?.status ?? 'NOT_STARTED';
            const isTerminated = status === 'TERMINATED';
            const isSubmitted = status === 'SUBMITTED';
            const isInProgress = status === 'IN_PROGRESS';

            return (
              <div
                key={exam.id}
                className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-black bg-[#FFD13B] px-3 py-0.5 text-xs font-extrabold">
                      {exam.settings?.antiCheatingEnabled ? (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Proctored Exam
                        </>
                      ) : (
                        <>
                          <Code2 className="w-3.5 h-3.5" />
                          Open Exam
                        </>
                      )}
                    </span>
                    <StatusBadge status={status} />
                  </div>

                  <div>
                    <h2 className="font-display text-xl font-bold text-black">
                      {exam.title}
                    </h2>
                    {exam.description && (
                      <p className="text-xs font-medium text-black/70 mt-1 leading-relaxed">
                        {exam.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs font-bold">
                    <span className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-[#FFF9E8] px-2.5 py-1">
                      <Clock className="w-3.5 h-3.5" />
                      {exam.durationMinutes} min
                    </span>
                    <span className="rounded-lg border-2 border-black bg-[#FFF9E8] px-2.5 py-1">
                      {exam.questionIds.length} question(s)
                    </span>
                    {exam.settings?.antiCheatingEnabled && (
                      <span className="rounded-lg border-2 border-black bg-[#C8B6F0]/50 px-2.5 py-1">
                        Max Violations: {exam.settings.maxViolations}
                      </span>
                    )}
                  </div>

                  {isTerminated && (
                    <div className="rounded-xl border-2 border-black bg-[#FFA033]/35 p-3 text-xs font-bold text-black flex items-start gap-2">
                      <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p>Examination Terminated</p>
                        <p className="font-medium text-black/80 mt-0.5">
                          Reason: {sess?.terminationReason || 'Maximum allowed violations exceeded.'} Contact your teacher to authorize a resume.
                        </p>
                      </div>
                    </div>
                  )}

                  {isSubmitted && (
                    <div className="rounded-xl border-2 border-black bg-[#8EE3C3]/45 p-3 text-xs font-bold text-black flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Examination submitted ({sess?.solvedQuestionIds?.length ?? 0}/
                        {exam.questionIds.length} solved).
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-black/15">
                  <span className="text-xs font-semibold text-black/60">
                    By {exam.createdByName}
                  </span>
                  {isTerminated ? (
                    <SecondaryButton size="sm" disabled icon={<Lock className="w-3.5 h-3.5" />}>
                      Session Locked
                    </SecondaryButton>
                  ) : isSubmitted ? (
                    <SecondaryButton size="sm" disabled icon={<CheckCircle2 className="w-3.5 h-3.5" />}>
                      Completed
                    </SecondaryButton>
                  ) : (
                    <PrimaryButton
                      size="sm"
                      icon={<Play className="w-3.5 h-3.5" />}
                      onClick={() => setRulesExam(exam)}
                    >
                      {isInProgress ? 'Continue Exam' : 'Start Exam'}
                    </PrimaryButton>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Examination Rules Modal */}
      <Modal
        isOpen={Boolean(rulesExam)}
        onClose={() => setRulesExam(null)}
        title="Examination Rules & Proctoring Policy"
        subtitle={rulesExam?.title}
        size="md"
      >
        {rulesExam && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-black bg-[#FFD13B] p-3.5 flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-black shrink-0 mt-0.5" />
              <div className="text-xs font-bold text-black space-y-1">
                <p>
                  {rulesExam.settings?.antiCheatingEnabled
                    ? `Active Proctoring Enabled (Max Violations: ${rulesExam.settings.maxViolations})`
                    : 'Proctoring is currently disabled by your teacher for this exam.'}
                </p>
                <p className="font-medium text-black/80">
                  Duration: {rulesExam.durationMinutes} minutes • {rulesExam.questionIds.length} coding question(s)
                </p>
              </div>
            </div>

            <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-4 space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-black/70">
                Please read carefully before starting:
              </p>
              <ul className="space-y-1.5 text-xs font-semibold text-black/85">
                <li className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#FFA033] shrink-0" />
                  Do not switch browser tabs during the examination.
                </li>
                <li className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#FFA033] shrink-0" />
                  Do not leave or minimize the examination window.
                </li>
                <li className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#FFA033] shrink-0" />
                  Do not copy code from the editor.
                </li>
                <li className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#FFA033] shrink-0" />
                  Do not paste unauthorized code into the editor.
                </li>
                <li className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#FFA033] shrink-0" />
                  Do not use restricted shortcuts (Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+Shift+I, F12).
                </li>
              </ul>
            </div>

            {rulesExam.settings?.antiCheatingEnabled &&
              rulesExam.settings?.autoTerminate && (
                <p className="text-xs font-semibold text-black/75">
                  Exceeding <strong>{rulesExam.settings.maxViolations}</strong> violation(s)
                  will automatically terminate your examination and lock further submissions.
                </p>
              )}

            <div className="flex justify-end gap-3 pt-2">
              <SecondaryButton onClick={() => setRulesExam(null)}>Cancel</SecondaryButton>
              <PrimaryButton
                icon={<Play className="w-4 h-4" />}
                onClick={() => {
                  const targetId = rulesExam.id;
                  setRulesExam(null);
                  navigate(`/student/exams/${targetId}`);
                }}
              >
                I Understand, Start Exam
              </PrimaryButton>
            </div>
          </div>
        )}
      </Modal>
    </StudentLayout>
  );
};
