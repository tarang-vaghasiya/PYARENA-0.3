import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flag,
  Lock,
  Moon,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { DifficultyBadge } from '../../components/common/DifficultyBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { MonacoCodeEditor } from '../../components/editor/MonacoCodeEditor';
import {
  SubmissionResult,
  type DemoExecutionBanner,
} from '../../components/editor/SubmissionResult';
import { useApp } from '../../context/AppContext';
import { useExamProctoring } from '../../hooks/useExamProctoring';
import { StudentLayout } from '../../layouts/StudentLayout';
import { api, type ViolationReportResponse } from '../../services/api';
import type { Exam, ExamSession, ExamSettings, Language } from '../../types';

const LANGUAGES: Language[] = ['Python', 'JavaScript', 'C', 'C++'];

function formatCountdown(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const StudentExamWorkspace: React.FC = () => {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();
  const {
    authUser,
    questions,
    editorSettings,
    updateEditorSettings,
    runCode,
    submitCode,
    refreshData,
  } = useApp();

  const [exam, setExam] = useState<Exam | null>(null);
  const [session, setSession] = useState<ExamSession | null>(null);
  const [settings, setSettings] = useState<ExamSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [activeQIdx, setActiveQIdx] = useState(0);
  const [language, setLanguage] = useState<Language>(editorSettings.defaultLanguage);
  const [codeByQ, setCodeByQ] = useState<Record<string, Record<Language, string>>>({});
  const [activeCaseIdx, setActiveCaseIdx] = useState(0);
  const [customInput, setCustomInput] = useState('');
  const [bottomTab, setBottomTab] = useState<'cases' | 'custom' | 'output'>('cases');
  const [resultBanner, setResultBanner] = useState<DemoExecutionBanner | null>(null);
  const [executing, setExecuting] = useState(false);

  const [remainingSec, setRemainingSec] = useState<number>(0);
  const [warningBanner, setWarningBanner] = useState<{
    level: 'WARNING' | 'FINAL_WARNING' | 'TERMINATED';
    message: string;
  } | null>(null);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const attemptedCloseRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function initExam() {
      if (!examId) return;
      setLoading(true);
      setLoadError('');
      try {
        const res = await api.startExam(examId);
        if (cancelled) return;
        setExam(res.exam);
        setSession(res.session);
        setSettings(res.settings);
        setRemainingSec(res.session.remainingSeconds ?? res.exam.durationMinutes * 60);
      } catch (err) {
        if (cancelled) return;
        // Check if backend returned structured session status (TERMINATED / SUBMITTED)
        const msg = err instanceof Error ? err.message : 'Unable to enter examination.';
        try {
          const parsed = JSON.parse(msg);
          if (parsed?.session) {
            setSession(parsed.session);
            setLoadError(parsed.message || msg);
            setLoading(false);
            return;
          }
        } catch {
          // plain error message
        }
        // Also reload exams list to inspect mySession if 403 occurred
        try {
          const allExams = await api.listExams();
          const found = allExams.find((e) => e.id === examId);
          if (found) {
            setExam(found);
            setSettings(found.settings);
            if (found.mySession) {
              setSession(found.mySession);
            }
          }
        } catch {
          // ignore
        }
        setLoadError(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void initExam();
    return () => {
      cancelled = true;
    };
  }, [examId]);

  const examQuestions = useMemo(() => {
    if (!exam) return [];
    const map = new Map(questions.map((q) => [q.id, q]));
    return exam.questionIds.map((qid) => map.get(qid)).filter(Boolean) as typeof questions;
  }, [exam, questions]);

  const activeQuestion = examQuestions[activeQIdx] ?? examQuestions[0];

  // Hydrate starter code per question
  useEffect(() => {
    if (!activeQuestion) return;
    setCodeByQ((prev) => {
      if (prev[activeQuestion.id]) return prev;
      let nextLangs = { ...activeQuestion.starterCode };
      try {
        const saved = localStorage.getItem(
          `pyarena_exam_draft_${authUser?.id ?? 'u'}_${examId}_${activeQuestion.id}`
        );
        if (saved) {
          nextLangs = { ...nextLangs, ...JSON.parse(saved) };
        }
      } catch {
        // ignore
      }
      return { ...prev, [activeQuestion.id]: nextLangs };
    });
    setCustomInput(activeQuestion.sampleInput);
    setActiveCaseIdx(0);
    setResultBanner(null);
    setBottomTab('cases');
  }, [activeQuestion?.id, authUser?.id, examId]);

  // Exam countdown timer
  useEffect(() => {
    if (session?.status !== 'IN_PROGRESS' || remainingSec <= 0) return;
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session?.status, remainingSec > 0]);

  const handleViolationResult = useCallback((res: ViolationReportResponse) => {
    if (res.session) {
      setSession(res.session);
    }
    if (res.terminated) {
      setWarningBanner({
        level: 'TERMINATED',
        message:
          res.warningMessage ||
          'Maximum allowed violations exceeded. Examination terminated.',
      });
      if (!attemptedCloseRef.current) {
        attemptedCloseRef.current = true;
        // Browsers only allow closing script-opened tabs; always keep termination UI locked.
        try {
          window.close();
        } catch {
          // ignored intentionally
        }
      }
      return;
    }
    if (res.recorded && res.warningMessage) {
      setWarningBanner({
        level: res.warningLevel ?? 'WARNING',
        message: res.warningMessage,
      });
    }
  }, []);

  const isSessionActive = session?.status === 'IN_PROGRESS';
  const effectiveProctoringEnabled = Boolean(
    isSessionActive &&
      (session?.proctoringEnabled === false
        ? false
        : settings?.antiCheatingEnabled || session?.selfProctoringOptIn)
  );

  const handleToggleSelfProtection = async () => {
    if (!session || !isSessionActive) return;
    if (settings?.antiCheatingEnabled && effectiveProctoringEnabled) return;
    try {
      const res = await api.toggleSessionProtection(
        session.id,
        !effectiveProctoringEnabled
      );
      setSession(res.session);
      setWarningBanner({
        level: 'WARNING',
        message: res.session.proctoringEnabled
          ? 'Protection turned ON for your examination session.'
          : 'Protection turned OFF for your session.',
      });
    } catch (err) {
      setWarningBanner({
        level: 'WARNING',
        message:
          err instanceof Error ? err.message : 'Unable to change protection state.',
      });
    }
  };

  const { emitViolation } = useExamProctoring({
    enabled: effectiveProctoringEnabled,
    sessionId: session?.id ?? null,
    questionId: activeQuestion?.id,
    settings: settings
      ? { ...settings, antiCheatingEnabled: effectiveProctoringEnabled }
      : null,
    onViolationResult: handleViolationResult,
    onNetworkWarning: (msg) =>
      setWarningBanner({
        level: 'WARNING',
        message: `Proctoring sync notice: ${msg}`,
      }),
  });

  const currentCode =
    (activeQuestion && codeByQ[activeQuestion.id]?.[language]) ?? '';

  const handleCodeChange = (next: string) => {
    if (!activeQuestion || !isSessionActive) return;
    setCodeByQ((prev) => {
      const currQ = prev[activeQuestion.id] ?? { ...activeQuestion.starterCode };
      const updatedQ = { ...currQ, [language]: next };
      try {
        localStorage.setItem(
          `pyarena_exam_draft_${authUser?.id ?? 'u'}_${examId}_${activeQuestion.id}`,
          JSON.stringify(updatedQ)
        );
      } catch {
        // ignore
      }
      return { ...prev, [activeQuestion.id]: updatedQ };
    });
  };

  const handleRunCode = async () => {
    if (!activeQuestion || !session || !isSessionActive) return;
    const selectedCase =
      activeQuestion.testCases[activeCaseIdx] ?? activeQuestion.testCases[0];
    const previewInput =
      bottomTab === 'custom' && customInput.trim()
        ? customInput
        : selectedCase?.input ?? activeQuestion.sampleInput;

    setExecuting(true);
    try {
      const res = await runCode({
        questionId: activeQuestion.id,
        language,
        code: currentCode,
        customInput: previewInput,
        examId: exam?.id,
        examSessionId: session.id,
      });
      setResultBanner({
        mode: 'run',
        isLive: res.executed,
        title: res.title,
        message: res.message,
        runtimeMs: res.runtimeMs,
        outputPreview: res.executed
          ? `Input:\n${previewInput || '(none)'}\n\nOutput:\n${
              res.stdout || '(empty)'
            }${res.stderr ? `\n\nErrors:\n${res.stderr}` : ''}`
          : res.message,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Run failed.';
      if (msg.toLowerCase().includes('terminated')) {
        setSession((prev) =>
          prev
            ? {
                ...prev,
                status: 'TERMINATED',
                terminationReason: 'Maximum allowed violations exceeded.',
              }
            : prev
        );
      }
      setResultBanner({ mode: 'run', title: 'Execution Blocked', message: msg });
    } finally {
      setExecuting(false);
      setBottomTab('output');
    }
  };

  const handleSubmitCode = async () => {
    if (!activeQuestion || !session || !isSessionActive) return;
    setExecuting(true);
    try {
      const res = await submitCode({
        question: activeQuestion,
        language,
        code: currentCode,
        examId: exam?.id,
        examSessionId: session.id,
      });
      const recorded = res.submission;
      if (recorded.status === 'Accepted') {
        setSession((prev) =>
          prev
            ? {
                ...prev,
                solvedQuestionIds: Array.from(
                  new Set([...(prev.solvedQuestionIds ?? []), activeQuestion.id])
                ),
              }
            : prev
        );
      }
      setResultBanner({
        mode: 'submit',
        isLive: !recorded.isDemoSimulated,
        status: recorded.status,
        title:
          recorded.status === 'Accepted'
            ? 'Accepted! Solution Recorded'
            : `Verdict: ${recorded.status}`,
        message: res.detailMessage,
        passedTestCases: recorded.passedTestCases,
        totalTestCases: recorded.totalTestCases,
        runtimeMs: recorded.runtimeMs,
        memoryMb: recorded.memoryMb,
        outputPreview: res.outputPreview,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Submission blocked.';
      if (msg.toLowerCase().includes('terminated')) {
        setSession((prev) =>
          prev
            ? {
                ...prev,
                status: 'TERMINATED',
                terminationReason: 'Maximum allowed violations exceeded.',
              }
            : prev
        );
      }
      setResultBanner({
        mode: 'submit',
        status: 'Runtime Error',
        title: 'Submission Rejected',
        message: msg,
      });
    } finally {
      setExecuting(false);
      setBottomTab('output');
    }
  };

  const handleFinishExam = async () => {
    if (!exam) return;
    setFinishing(true);
    try {
      const res = await api.finishExam(exam.id);
      setSession(res.session);
      setFinishModalOpen(false);
      await refreshData();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not finish examination.');
    } finally {
      setFinishing(false);
    }
  };

  if (loading) {
    return (
      <StudentLayout title="Loading Examination...">
        <div className="rounded-2xl border-2 border-black bg-white p-8 neo-shadow text-center font-bold">
          Initializing proctored examination session...
        </div>
      </StudentLayout>
    );
  }

  // Professional Examination Terminated Screen
  if (session?.status === 'TERMINATED') {
    return (
      <StudentLayout
        title="Examination Terminated"
        subtitle={exam?.title ?? 'Proctored Examination'}
      >
        <div className="mx-auto max-w-xl rounded-2xl border-2 border-black bg-white p-8 neo-shadow text-center space-y-5 mt-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-black bg-[#FFA033] neo-shadow-sm">
            <Lock className="w-8 h-8 text-black" />
          </div>
          <div>
            <span className="inline-block rounded-full border-2 border-black bg-[#FFD13B] px-3 py-1 text-xs font-extrabold uppercase tracking-wider mb-3">
              Session Locked • Status: TERMINATED
            </span>
            <h2 className="font-display text-3xl font-bold text-black">
              Examination Terminated
            </h2>
          </div>

          <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-4 text-left space-y-1.5 text-sm">
            <p className="font-bold text-black">
              Reason:{' '}
              <span className="font-semibold">
                {session.terminationReason || 'Maximum allowed violations exceeded.'}
              </span>
            </p>
            <p className="text-xs font-semibold text-black/75">
              Recorded Violations: {session.violationCount}
              {settings?.maxViolations ? ` / ${settings.maxViolations}` : ''}
            </p>
            {session.terminatedAt && (
              <p className="text-xs font-medium text-black/65">
                Terminated At: {new Date(session.terminatedAt).toLocaleString()}
              </p>
            )}
          </div>

          <p className="text-sm font-medium text-black/80 leading-relaxed">
            Your examination activity has been recorded. Please contact your teacher for
            assistance. You cannot continue or reopen this examination unless your teacher
            authorizes a resume.
          </p>

          <div className="flex justify-center gap-3 pt-2">
            <PrimaryButton
              icon={<ArrowLeft className="w-4 h-4" />}
              onClick={() => navigate('/student/exams')}
            >
              Return to Examinations
            </PrimaryButton>
          </div>
        </div>
      </StudentLayout>
    );
  }

  // Completed Exam Screen
  if (session?.status === 'SUBMITTED') {
    return (
      <StudentLayout
        title="Examination Submitted"
        subtitle={exam?.title ?? 'Proctored Examination'}
      >
        <div className="mx-auto max-w-xl rounded-2xl border-2 border-black bg-white p-8 neo-shadow text-center space-y-4 mt-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-black bg-[#8EE3C3] neo-shadow-sm">
            <CheckCircle2 className="w-8 h-8 text-black" />
          </div>
          <h2 className="font-display text-2xl font-bold text-black">
            Examination Completed
          </h2>
          <p className="text-sm font-medium text-black/75">
            Your submissions for <strong>{exam?.title}</strong> have been saved.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <PrimaryButton onClick={() => navigate('/student/exams')}>
              Back to Exams
            </PrimaryButton>
          </div>
        </div>
      </StudentLayout>
    );
  }

  if (loadError || !exam || !session || !activeQuestion) {
    return (
      <StudentLayout title="Examination Unavailable">
        <EmptyState
          title="Cannot open examination"
          description={loadError || 'This examination could not be loaded.'}
          action={
            <PrimaryButton onClick={() => navigate('/student/exams')}>
              Back to Examinations
            </PrimaryButton>
          }
        />
      </StudentLayout>
    );
  }

  const maxViolations = settings?.maxViolations ?? 3;
  const currentTheme = editorSettings.theme ?? 'vs';

  return (
    <StudentLayout
      title={exam.title}
      subtitle="Proctored Examination Workspace"
      fullBleed
      topbarActions={
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-[#8EE3C3] px-2.5 py-1 text-xs font-extrabold">
            <Clock className="w-3.5 h-3.5" />
            <span className="font-mono">{formatCountdown(remainingSec)}</span>
          </div>
          <PrimaryButton
            size="sm"
            icon={<Flag className="w-3.5 h-3.5" />}
            onClick={() => setFinishModalOpen(true)}
          >
            Finish Exam
          </PrimaryButton>
        </div>
      }
    >
      {/* Examination Status Indicator Strip */}
      <div className="border-b-2 border-black bg-white px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {effectiveProctoringEnabled ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-black bg-[#FFD13B] px-3 py-0.5 text-xs font-extrabold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Protection: ON
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-black bg-[#FFF9E8] px-3 py-0.5 text-xs font-extrabold">
              Protection: OFF
            </span>
          )}

          {!settings?.antiCheatingEnabled && isSessionActive && (
            <button
              type="button"
              onClick={() => void handleToggleSelfProtection()}
              className={`inline-flex items-center gap-1.5 rounded-full border-2 border-black px-3 py-0.5 text-xs font-extrabold cursor-pointer ${
                effectiveProctoringEnabled
                  ? 'bg-[#8EE3C3] hover:bg-[#FFD13B]'
                  : 'bg-white hover:bg-[#8EE3C3]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {effectiveProctoringEnabled ? 'Turn Off Protection' : 'Start Protection'}
            </button>
          )}

          <span
            className={`inline-flex items-center gap-1 rounded-full border-2 border-black px-3 py-0.5 text-xs font-extrabold ${
              session.violationCount > 0 ? 'bg-[#FFA033]' : 'bg-[#FFF9E8]'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Violations: {session.violationCount} / {maxViolations}
          </span>
        </div>

        {/* Question switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          {examQuestions.map((q, idx) => {
            const solved = session.solvedQuestionIds?.includes(q.id);
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setActiveQIdx(idx)}
                className={`inline-flex items-center gap-1 rounded-lg border-2 border-black px-2.5 py-1 text-xs font-extrabold cursor-pointer ${
                  activeQIdx === idx
                    ? 'bg-[#FFA033]'
                    : solved
                    ? 'bg-[#8EE3C3]'
                    : 'bg-[#FFF9E8]'
                }`}
              >
                <span>Q{idx + 1}</span>
                {solved && <Check className="w-3 h-3" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Warning Notification Banner */}
      {warningBanner && (
        <div
          className={`border-b-2 border-black px-4 py-2.5 flex items-center justify-between gap-3 ${
            warningBanner.level === 'FINAL_WARNING' ? 'bg-[#FFA033]' : 'bg-[#FFD13B]'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-extrabold text-black">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{warningBanner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setWarningBanner(null)}
            className="rounded-lg border border-black bg-white p-1 hover:bg-[#FFF9E8] cursor-pointer"
            aria-label="Dismiss warning"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-120px)] overflow-hidden">
        {/* Left: Question Statement */}
        <div className="lg:col-span-5 h-full overflow-y-auto bg-white border-b-2 lg:border-b-0 lg:border-r-2 border-black p-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className="rounded-lg border-2 border-black bg-[#FFF9E8] px-2.5 py-0.5 font-mono text-xs font-bold">
              Question {activeQIdx + 1} of {examQuestions.length}
            </span>
            <DifficultyBadge difficulty={activeQuestion.difficulty} />
          </div>

          <h2 className="font-display text-xl font-bold text-black">
            {activeQuestion.title}
          </h2>

          <p className="text-sm leading-relaxed text-black/85">
            {activeQuestion.description}
          </p>

          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-black">
              Examples
            </h3>
            {activeQuestion.examples.map((ex, i) => (
              <div
                key={i}
                className="rounded-xl border-2 border-black bg-[#FFF9E8] p-3 space-y-1 font-mono text-xs"
              >
                <p>
                  <strong>Input:</strong> {ex.input}
                </p>
                <p>
                  <strong>Output:</strong> {ex.output}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-3">
              <p className="text-[10px] font-extrabold uppercase text-black/60 mb-1">
                Sample Input
              </p>
              <pre className="font-mono text-xs whitespace-pre-wrap">
                {activeQuestion.sampleInput}
              </pre>
            </div>
            <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-3">
              <p className="text-[10px] font-extrabold uppercase text-black/60 mb-1">
                Sample Output
              </p>
              <pre className="font-mono text-xs whitespace-pre-wrap">
                {activeQuestion.sampleOutput}
              </pre>
            </div>
          </div>
        </div>

        {/* Right: Proctored Monaco IDE + Console */}
        <div className="lg:col-span-7 flex flex-col h-full overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black bg-[#FFF9E8] px-3 py-2">
            <div className="flex items-center gap-2">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="rounded-lg border-2 border-black bg-white px-2.5 py-1 text-xs font-bold"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() =>
                  updateEditorSettings({
                    theme: currentTheme === 'vs-dark' ? 'vs' : 'vs-dark',
                  })
                }
                className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#C8B6F0] cursor-pointer"
                title="Toggle editor theme"
              >
                {currentTheme === 'vs-dark' ? (
                  <Sun className="w-3.5 h-3.5" />
                ) : (
                  <Moon className="w-3.5 h-3.5" />
                )}
              </button>

              {!(settings?.antiCheatingEnabled && settings?.copyDetection) && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(currentCode);
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 1500);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-white px-2 py-1 text-xs font-bold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleCodeChange(activeQuestion.starterCode[language])}
                className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-white px-2 py-1 text-xs font-bold hover:bg-[#FFD13B] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <SecondaryButton
                size="sm"
                icon={<Play className="w-3.5 h-3.5" />}
                onClick={() => void handleRunCode()}
                disabled={executing || !isSessionActive}
              >
                {executing ? 'Running...' : 'Run Code'}
              </SecondaryButton>
              <PrimaryButton
                size="sm"
                icon={<Send className="w-3.5 h-3.5" />}
                onClick={() => void handleSubmitCode()}
                disabled={executing || !isSessionActive}
              >
                {executing ? 'Submitting...' : 'Submit Answer'}
              </PrimaryButton>
            </div>
          </div>

          {/* Monaco Editor */}
          <div className="flex-1 min-h-[240px]">
            <MonacoCodeEditor
              language={language}
              value={currentCode}
              onChange={handleCodeChange}
              readOnly={!isSessionActive}
              onRun={() => void handleRunCode()}
              onSubmit={() => void handleSubmitCode()}
              proctoring={{
                enabled: effectiveProctoringEnabled,
                blockCopy: Boolean(settings?.copyDetection),
                blockPaste: Boolean(settings?.pasteDetection),
                blockCut: Boolean(settings?.shortcutDetection),
                blockShortcuts: Boolean(settings?.shortcutDetection),
                onViolation: (type, detail) => {
                  void emitViolation(type, { detail });
                },
              }}
            />
          </div>

          {/* Console */}
          <div className="h-56 border-t-2 border-black flex flex-col bg-white overflow-hidden">
            <div className="flex items-center gap-2 border-b-2 border-black bg-[#FFF9E8] px-3 py-1.5">
              <button
                type="button"
                onClick={() => setBottomTab('cases')}
                className={`rounded-lg border-2 px-2.5 py-0.5 text-xs font-bold cursor-pointer ${
                  bottomTab === 'cases' ? 'border-black bg-[#FFD13B]' : 'border-transparent'
                }`}
              >
                Test Cases
              </button>
              <button
                type="button"
                onClick={() => setBottomTab('custom')}
                className={`rounded-lg border-2 px-2.5 py-0.5 text-xs font-bold cursor-pointer ${
                  bottomTab === 'custom' ? 'border-black bg-[#FFD13B]' : 'border-transparent'
                }`}
              >
                Custom Input
              </button>
              <button
                type="button"
                onClick={() => setBottomTab('output')}
                className={`rounded-lg border-2 px-2.5 py-0.5 text-xs font-bold cursor-pointer ${
                  bottomTab === 'output' ? 'border-black bg-[#FFD13B]' : 'border-transparent'
                }`}
              >
                Output
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {bottomTab === 'cases' && activeQuestion.testCases[activeCaseIdx] && (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    {activeQuestion.testCases.map((tc, idx) => (
                      <button
                        key={tc.id}
                        type="button"
                        onClick={() => setActiveCaseIdx(idx)}
                        className={`rounded-lg border-2 border-black px-2.5 py-0.5 text-xs font-bold cursor-pointer ${
                          activeCaseIdx === idx ? 'bg-[#8EE3C3]' : 'bg-[#FFF9E8]'
                        }`}
                      >
                        Case {idx + 1}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <pre className="rounded-lg border border-black bg-[#FFF9E8] p-2">
                      {activeQuestion.testCases[activeCaseIdx].input}
                    </pre>
                    <pre className="rounded-lg border border-black bg-[#FFF9E8] p-2">
                      {activeQuestion.testCases[activeCaseIdx].expectedOutput}
                    </pre>
                  </div>
                </div>
              )}
              {bottomTab === 'custom' && (
                <textarea
                  rows={4}
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  className="w-full rounded-lg border-2 border-black bg-[#FFF9E8] p-2 font-mono text-xs"
                />
              )}
              {bottomTab === 'output' && <SubmissionResult result={resultBanner} />}
            </div>
          </div>
        </div>
      </div>

      {/* Finish Examination Modal */}
      <Modal
        isOpen={finishModalOpen}
        onClose={() => setFinishModalOpen(false)}
        title="Submit & Finish Examination?"
        size="sm"
      >
        <p className="text-sm font-medium text-black/80">
          Are you sure you want to finish <strong>{exam.title}</strong>? Once finished,
          no further answers can be submitted.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <SecondaryButton onClick={() => setFinishModalOpen(false)}>
            Keep Coding
          </SecondaryButton>
          <PrimaryButton disabled={finishing} onClick={() => void handleFinishExam()}>
            {finishing ? 'Submitting...' : 'Finish Examination'}
          </PrimaryButton>
        </div>
      </Modal>
    </StudentLayout>
  );
};
