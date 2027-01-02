import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Code2,
  Copy,
  FileText,
  Lightbulb,
  Lock,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Play,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  ShieldOff,
  Sun,
  Terminal,
  Trophy,
  Unlock,
  X,
} from 'lucide-react';
import { DifficultyBadge } from '../../components/common/DifficultyBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { MonacoCodeEditor } from '../../components/editor/MonacoCodeEditor';
import {
  SubmissionResult,
  type DemoExecutionBanner,
} from '../../components/editor/SubmissionResult';
import { useApp } from '../../context/AppContext';
import { StudentLayout } from '../../layouts/StudentLayout';
import type { Language } from '../../types';

const LANGUAGES: Language[] = ['Python', 'JavaScript', 'C', 'C++'];

const DIFFICULTY_REWARD: Record<'Easy' | 'Medium' | 'Hard', number> = {
  Easy: 60,
  Medium: 100,
  Hard: 150,
};

function getDraftKey(userId: string | undefined, questionId: string): string {
  return `pyarena_draft_${userId ?? 'guest'}_${questionId}`;
}

export const StudentProblemWorkspace: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    authUser,
    activeStudent,
    questions,
    solvedQuestionIds,
    editorSettings,
    updateEditorSettings,
    runCode,
    submitCode,
    unlockHint,
  } = useApp();

  const published = useMemo(
    () => questions.filter((q) => q.status === 'Published'),
    [questions]
  );

  const question = useMemo(
    () => questions.find((q) => q.id === id) ?? published[0],
    [questions, published, id]
  );

  const currentIdx = useMemo(
    () => published.findIndex((q) => q.id === question?.id),
    [published, question]
  );

  const [language, setLanguage] = useState<Language>(editorSettings.defaultLanguage);
  const [codeByLang, setCodeByLang] = useState<Record<Language, string>>(() =>
    question
      ? { ...question.starterCode }
      : { Python: '', JavaScript: '', C: '', 'C++': '' }
  );
  const [activeCaseIdx, setActiveCaseIdx] = useState(0);
  const [customInput, setCustomInput] = useState(question?.sampleInput ?? '');
  const [bottomTab, setBottomTab] = useState<'cases' | 'custom' | 'output'>('cases');
  const [problemTab, setProblemTab] = useState<'description' | 'hints'>('description');
  const [mobileTab, setMobileTab] = useState<'problem' | 'editor' | 'console'>('problem');
  const [demoResult, setDemoResult] = useState<DemoExecutionBanner | null>(null);
  const [executing, setExecuting] = useState(false);
  const [copiedSample, setCopiedSample] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isFullscreenIde, setIsFullscreenIde] = useState(false);
  const [cursorPos, setCursorPos] = useState({ line: 1, column: 1 });
  const [unlockingHintIdx, setUnlockingHintIdx] = useState<number | null>(null);
  const [hintError, setHintError] = useState('');
  const [selfProtectionOn, setSelfProtectionOn] = useState(false);
  const [selfViolations, setSelfViolations] = useState(0);
  const [selfWarning, setSelfWarning] = useState('');
  const lastPracticeWarnAt = useRef<Record<string, number>>({});
  const lastPracticeHideAt = useRef<number>(0);

  // Resizable panel percentages on desktop
  const [leftWidthPct, setLeftWidthPct] = useState(44);
  const [editorHeightPct, setEditorHeightPct] = useState(58);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rightPaneRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!question) return;
    let initial = { ...question.starterCode };
    try {
      const saved = localStorage.getItem(getDraftKey(authUser?.id, question.id));
      if (saved) {
        initial = { ...initial, ...JSON.parse(saved) };
      }
    } catch {
      // ignore invalid draft JSON
    }
    setCodeByLang(initial);
    setCustomInput(question.sampleInput);
    setActiveCaseIdx(0);
    setDemoResult(null);
    setBottomTab('cases');
    setProblemTab('description');
    setHintError('');
  }, [question?.id, authUser?.id]);

  const recordPracticeViolation = (kind: string, message: string) => {
    const now = Date.now();
    if (now - (lastPracticeWarnAt.current[kind] ?? 0) < 500) return;
    lastPracticeWarnAt.current[kind] = now;
    setSelfViolations((c) => {
      const next = c + 1;
      setSelfWarning(`Protection Alert #${next}: ${message}`);
      return next;
    });
  };

  useEffect(() => {
    if (!selfProtectionOn) return;
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        lastPracticeHideAt.current = Date.now();
        recordPracticeViolation('TAB_SWITCH', 'Tab switching detected while Protection is ON.');
      }
    };
    const onBlur = () => {
      if (Date.now() - lastPracticeHideAt.current < 900) return;
      window.setTimeout(() => {
        if (Date.now() - lastPracticeHideAt.current < 900) return;
        if (document.visibilityState === 'visible' && !document.hasFocus()) {
          recordPracticeViolation('WINDOW_BLUR', 'Window focus lost while Protection is ON.');
        }
      }, 150);
    };
    const onCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      recordPracticeViolation('COPY_ATTEMPT', 'Copying is blocked while Protection is ON.');
    };
    const onPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      recordPracticeViolation('PASTE_ATTEMPT', 'Pasting is blocked while Protection is ON.');
    };
    const onCut = (e: ClipboardEvent) => {
      e.preventDefault();
      recordPracticeViolation('CUT_ATTEMPT', 'Cutting is blocked while Protection is ON.');
    };
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k === 'c') {
        e.preventDefault();
        recordPracticeViolation('COPY_ATTEMPT', 'Ctrl/Cmd+C is blocked while Protection is ON.');
      } else if (mod && k === 'v') {
        e.preventDefault();
        recordPracticeViolation('PASTE_ATTEMPT', 'Ctrl/Cmd+V is blocked while Protection is ON.');
      } else if (mod && k === 'x') {
        e.preventDefault();
        recordPracticeViolation('CUT_ATTEMPT', 'Ctrl/Cmd+X is blocked while Protection is ON.');
      } else if (e.key === 'F12' || (mod && e.shiftKey && k === 'i')) {
        e.preventDefault();
        recordPracticeViolation('RESTRICTED_SHORTCUT', 'Restricted shortcut blocked while Protection is ON.');
      }
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    document.addEventListener('copy', onCopy, true);
    document.addEventListener('paste', onPaste, true);
    document.addEventListener('cut', onCut, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('copy', onCopy, true);
      document.removeEventListener('paste', onPaste, true);
      document.removeEventListener('cut', onCut, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [selfProtectionOn]);

  if (!question) {
    return (
      <StudentLayout title="Problem Not Found">
        <EmptyState
          title="Coding problem not found"
          description="Return to the problem list to pick an available challenge."
          action={
            <PrimaryButton onClick={() => navigate('/student/problems')}>
              Browse Problems
            </PrimaryButton>
          }
        />
      </StudentLayout>
    );
  }

  const isSolved = solvedQuestionIds.has(question.id);
  const currentCode = codeByLang[language] ?? '';
  const currentTheme = editorSettings.theme ?? 'vs';
  const rewardPoints = DIFFICULTY_REWARD[question.difficulty];
  const hints = question.hints ?? [];

  const handleCodeChange = (next: string) => {
    setCodeByLang((prev) => {
      const updated = { ...prev, [language]: next };
      try {
        localStorage.setItem(
          getDraftKey(authUser?.id, question.id),
          JSON.stringify(updated)
        );
      } catch {
        // ignore storage quota errors
      }
      return updated;
    });
  };

  const handleResetCode = () => {
    setCodeByLang((prev) => {
      const updated = {
        ...prev,
        [language]: question.starterCode[language],
      };
      try {
        localStorage.setItem(
          getDraftKey(authUser?.id, question.id),
          JSON.stringify(updated)
        );
      } catch {
        // ignore
      }
      return updated;
    });
    setDemoResult(null);
  };

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(currentCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopySample = () => {
    navigator.clipboard?.writeText(question.sampleInput);
    setCopiedSample(true);
    setTimeout(() => setCopiedSample(false), 1800);
  };

  const handleUnlockHint = async (hintIndex: number) => {
    setHintError('');
    setUnlockingHintIdx(hintIndex);
    try {
      await unlockHint(question.id, hintIndex);
    } catch (err) {
      setHintError(err instanceof Error ? err.message : 'Unable to unlock hint.');
    } finally {
      setUnlockingHintIdx(null);
    }
  };

  const handleDemoRun = async () => {
    const selectedCase = question.testCases[activeCaseIdx] ?? question.testCases[0];
    const previewInput =
      bottomTab === 'custom' && customInput.trim()
        ? customInput
        : selectedCase?.input ?? question.sampleInput;

    setExecuting(true);
    try {
      const res = await runCode({
        questionId: question.id,
        language,
        code: currentCode,
        customInput: previewInput,
      });

      const expectedOut =
        bottomTab === 'custom'
          ? ''
          : (selectedCase?.expectedOutput ?? question.sampleOutput).trim();
      const actualOut = (res.stdout ?? '').trim();
      const matched =
        res.executed &&
        res.returncode === 0 &&
        expectedOut.length > 0 &&
        actualOut.replace(/\s+/g, ' ') === expectedOut.replace(/\s+/g, ' ');

      setDemoResult({
        mode: 'run',
        isLive: res.executed,
        title: matched
          ? `${res.title} • Matches Sample Output`
          : res.title,
        message: res.message,
        runtimeMs: res.runtimeMs,
        outputPreview: res.executed
          ? `Input Used:\n${previewInput || '(none)'}\n\nYour Output:\n${
              res.stdout || '(empty)'
            }${expectedOut ? `\n\nExpected Output:\n${expectedOut}` : ''}${
              res.stderr ? `\n\nErrors / Warnings:\n${res.stderr}` : ''
            }`
          : `Input Used:\n${previewInput}\n\nExpected Sample Output:\n${
              selectedCase?.expectedOutput ?? question.sampleOutput
            }`,
      });
    } catch (err) {
      setDemoResult({
        mode: 'run',
        title: 'Execution Error',
        message: err instanceof Error ? err.message : 'Failed to run code.',
      });
    } finally {
      setExecuting(false);
      setBottomTab('output');
      setMobileTab('console');
    }
  };

  const handleDemoSubmit = async () => {
    setExecuting(true);
    try {
      const res = await submitCode({
        question,
        language,
        code: currentCode,
      });
      const recorded = res.submission;

      setDemoResult({
        mode: 'submit',
        isLive: !recorded.isDemoSimulated,
        status: recorded.status,
        title:
          recorded.status === 'Accepted'
            ? 'Accepted! All Test Cases Passed'
            : `Submission Verdict: ${recorded.status}`,
        message: res.detailMessage,
        passedTestCases: recorded.passedTestCases,
        failedTestCases: res.failedTestCases ?? Math.max(0, recorded.totalTestCases - recorded.passedTestCases),
        totalTestCases: recorded.totalTestCases,
        testResults: res.testResults,
        runtimeMs: recorded.runtimeMs,
        memoryMb: recorded.memoryMb,
        pointsEarned: res.pointsEarned,
        totalScore: res.totalScore,
        outputPreview: res.outputPreview,
      });
    } catch (err) {
      setDemoResult({
        mode: 'submit',
        status: 'Runtime Error',
        title: 'Submission Failed',
        message: err instanceof Error ? err.message : 'Failed to submit code.',
      });
    } finally {
      setExecuting(false);
      setBottomTab('output');
      setMobileTab('console');
    }
  };

  // Drag handlers for desktop splitters
  const startHorizontalResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const onMove = (moveEvt: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((moveEvt.clientX - rect.left) / rect.width) * 100;
      setLeftWidthPct(Math.min(64, Math.max(28, pct)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startVerticalResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const onMove = (moveEvt: MouseEvent) => {
      if (!rightPaneRef.current) return;
      const rect = rightPaneRef.current.getBoundingClientRect();
      const pct = ((moveEvt.clientY - rect.top) / rect.height) * 100;
      setEditorHeightPct(Math.min(76, Math.max(30, pct)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const problemPanel = (
    <div className="flex h-full flex-col bg-white overflow-hidden">
      {/* Problem vs Hints Switcher */}
      <div className="flex items-center justify-between gap-2 border-b-2 border-black bg-[#FFF9E8] px-4 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setProblemTab('description')}
            className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1 text-xs font-extrabold cursor-pointer ${
              problemTab === 'description'
                ? 'border-black bg-[#FFA033] neo-shadow-sm'
                : 'border-transparent hover:border-black/40'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Problem</span>
          </button>
          <button
            type="button"
            onClick={() => setProblemTab('hints')}
            className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1 text-xs font-extrabold cursor-pointer ${
              problemTab === 'hints'
                ? 'border-black bg-[#FFD13B] neo-shadow-sm'
                : 'border-transparent hover:border-black/40'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>Hints ({hints.length})</span>
          </button>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-lg border-2 border-black bg-white px-2.5 py-1 text-xs font-extrabold">
          <Trophy className="w-3.5 h-3.5 text-[#FFA033]" />
          <span>{activeStudent.totalScore} pts</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {problemTab === 'description' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg border-2 border-black bg-[#FFF9E8] px-2.5 py-0.5 font-mono text-xs font-bold">
                  #{String(question.number).padStart(2, '0')}
                </span>
                <DifficultyBadge difficulty={question.difficulty} />
                {isSolved ? (
                  <span className="inline-flex items-center gap-1 rounded-full border-2 border-black bg-[#8EE3C3] px-2.5 py-0.5 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Solved
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border-2 border-black bg-[#C8B6F0] px-2.5 py-0.5 text-xs font-bold">
                    <Circle className="w-3.5 h-3.5" /> +{rewardPoints} pts reward
                  </span>
                )}
              </div>
              <span className="text-xs font-bold text-black/60">
                {question.acceptanceRate}% Acceptance
              </span>
            </div>

            <div>
              <h2 className="font-display text-2xl font-bold text-black">
                {question.title}
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {question.topics.map((t) => (
                  <span
                    key={t}
                    className="rounded-md border border-black bg-[#FFF9E8] px-2 py-0.5 text-[11px] font-bold"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="text-sm leading-relaxed text-black/85">
              {question.description}
            </div>

            {/* Examples */}
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-black">
                Examples
              </h3>
              {question.examples.map((ex, i) => (
                <div
                  key={i}
                  className="rounded-xl border-2 border-black bg-[#FFF9E8] p-3.5 space-y-1.5"
                >
                  <p className="text-xs font-extrabold text-black/70">
                    Example {i + 1}
                  </p>
                  <p className="font-mono text-xs">
                    <strong>Input:</strong> {ex.input}
                  </p>
                  <p className="font-mono text-xs">
                    <strong>Output:</strong> {ex.output}
                  </p>
                  {ex.explanation && (
                    <p className="text-xs text-black/75">
                      <strong>Explanation:</strong> {ex.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Constraints */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-black mb-2">
                Constraints
              </h3>
              <ul className="space-y-1.5">
                {question.constraints.map((c, i) => (
                  <li
                    key={i}
                    className="inline-block mr-2 mb-1 rounded-lg border border-black bg-[#FFF9E8] px-2.5 py-1 font-mono text-xs font-semibold"
                  >
                    {c}
                  </li>
                ))}
              </ul>
            </div>

            {/* Sample Input & Sample Output */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-extrabold uppercase text-black/70">
                    Sample Input
                  </span>
                  <button
                    type="button"
                    onClick={handleCopySample}
                    className="inline-flex items-center gap-1 rounded-md border border-black bg-white px-2 py-0.5 text-[10px] font-bold hover:bg-[#FFD13B] cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedSample ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="font-mono text-xs whitespace-pre-wrap break-words">
                  {question.sampleInput}
                </pre>
              </div>

              <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-3">
                <span className="block text-[11px] font-extrabold uppercase text-black/70 mb-1.5">
                  Sample Output
                </span>
                <pre className="font-mono text-xs whitespace-pre-wrap break-words">
                  {question.sampleOutput}
                </pre>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-black bg-[#FFF9E8] p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-black flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-[#FFA033]" />
                  Arena Hints &amp; Points
                </h3>
                <span className="rounded-lg border-2 border-black bg-[#FFD13B] px-2.5 py-0.5 text-xs font-extrabold">
                  Balance: {activeStudent.totalScore} pts
                </span>
              </div>
              <p className="text-xs font-medium text-black/75">
                Solve problems to earn Arena Points (<strong>+60 Easy</strong>,{' '}
                <strong>+100 Medium</strong>, <strong>+150 Hard</strong>). Spend your
                points below to unlock step-by-step hints!
              </p>
            </div>

            {hintError && (
              <div className="rounded-xl border-2 border-black bg-[#FFD13B] p-3 text-xs font-bold text-black">
                {hintError}
              </div>
            )}

            {hints.length === 0 ? (
              <div className="rounded-xl border-2 border-black bg-white p-4 text-xs font-semibold text-black/70">
                No hints available for this problem yet.
              </div>
            ) : (
              <div className="space-y-3">
                {hints.map((hint) => {
                  const canAfford = activeStudent.totalScore >= hint.cost;
                  const isUnlocking = unlockingHintIdx === hint.index;
                  return (
                    <div
                      key={hint.index}
                      className={`rounded-2xl border-2 border-black p-4 space-y-2.5 ${
                        hint.unlocked ? 'bg-[#8EE3C3]/35' : 'bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-black">
                          {hint.title}
                        </span>
                        {hint.unlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full border-2 border-black bg-[#8EE3C3] px-2.5 py-0.5 text-[11px] font-extrabold">
                            <Unlock className="w-3 h-3" /> Unlocked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border-2 border-black bg-[#FFF9E8] px-2.5 py-0.5 text-[11px] font-extrabold">
                            <Lock className="w-3 h-3" /> {hint.cost} pts
                          </span>
                        )}
                      </div>

                      {hint.unlocked && hint.content ? (
                        <p className="rounded-xl border-2 border-black bg-white p-3 text-xs leading-relaxed font-medium text-black/90">
                          {hint.content}
                        </p>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="text-xs font-medium text-black/65">
                            {canAfford
                              ? 'Unlock permanently for this problem'
                              : `Need ${hint.cost - activeStudent.totalScore} more pts to unlock`}
                          </span>
                          <PrimaryButton
                            size="sm"
                            disabled={!canAfford || isUnlocking}
                            onClick={() => void handleUnlockHint(hint.index)}
                            icon={<Unlock className="w-3.5 h-3.5" />}
                          >
                            {isUnlocking
                              ? 'Unlocking...'
                              : `Unlock Hint (${hint.cost} pts)`}
                          </PrimaryButton>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  const editorToolbar = (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black bg-[#FFF9E8] px-3 py-2">
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <label
          htmlFor="lang-select"
          className="text-xs font-extrabold uppercase text-black/70"
        >
          Lang:
        </label>
        <select
          id="lang-select"
          value={language}
          onChange={(e) => setLanguage(e.target.value as Language)}
          className="rounded-lg border-2 border-black bg-white px-2.5 py-1 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#FFA033] cursor-pointer"
        >
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        {/* Font size controls */}
        <div className="hidden sm:inline-flex items-center rounded-lg border-2 border-black bg-white overflow-hidden">
          <button
            type="button"
            onClick={() =>
              updateEditorSettings({
                fontSize: Math.max(11, editorSettings.fontSize - 1),
              })
            }
            title="Decrease font size"
            className="px-1.5 py-1 hover:bg-[#FFD13B] cursor-pointer border-r border-black/20"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="px-2 text-[11px] font-bold">
            {editorSettings.fontSize}px
          </span>
          <button
            type="button"
            onClick={() =>
              updateEditorSettings({
                fontSize: Math.min(22, editorSettings.fontSize + 1),
              })
            }
            title="Increase font size"
            className="px-1.5 py-1 hover:bg-[#FFD13B] cursor-pointer border-l border-black/20"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>

        {/* Light / Dark Theme toggle */}
        <button
          type="button"
          onClick={() =>
            updateEditorSettings({
              theme: currentTheme === 'vs-dark' ? 'vs' : 'vs-dark',
            })
          }
          title={
            currentTheme === 'vs-dark'
              ? 'Switch IDE to Light Theme'
              : 'Switch IDE to Dark Theme'
          }
          className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-white px-2 py-1 text-xs font-bold hover:bg-[#C8B6F0] cursor-pointer"
        >
          {currentTheme === 'vs-dark' ? (
            <Sun className="w-3.5 h-3.5" />
          ) : (
            <Moon className="w-3.5 h-3.5" />
          )}
          <span className="hidden xl:inline">
            {currentTheme === 'vs-dark' ? 'Light' : 'Dark'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleCopyCode}
          title="Copy code"
          className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-white px-2 py-1 text-xs font-bold hover:bg-[#8EE3C3] cursor-pointer"
        >
          {copiedCode ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span className="hidden xl:inline">{copiedCode ? 'Copied' : 'Copy'}</span>
        </button>

        <button
          type="button"
          onClick={handleResetCode}
          title="Reset to starter template"
          className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-white px-2 py-1 text-xs font-bold hover:bg-[#FFD13B] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Reset</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSelfProtectionOn((prev) => {
              const next = !prev;
              if (next) {
                setSelfViolations(0);
                setSelfWarning('');
              } else {
                setSelfWarning('');
              }
              return next;
            });
          }}
          title={
            selfProtectionOn
              ? 'Protection ON — click to turn off'
              : 'Turn on focus & clipboard protection'
          }
          className={`inline-flex items-center gap-1 rounded-lg border-2 border-black px-2 py-1 text-xs font-extrabold cursor-pointer ${
            selfProtectionOn
              ? 'bg-[#8EE3C3] hover:bg-[#FFD13B]'
              : 'bg-white hover:bg-[#8EE3C3]'
          }`}
        >
          {selfProtectionOn ? (
            <ShieldCheck className="w-3.5 h-3.5" />
          ) : (
            <ShieldOff className="w-3.5 h-3.5" />
          )}
          <span>
            {selfProtectionOn
              ? `Protection: ON${selfViolations > 0 ? ` (${selfViolations})` : ''}`
              : 'Protection: OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setIsFullscreenIde((v) => !v)}
          title={isFullscreenIde ? 'Restore split view' : 'Expand IDE'}
          className="hidden lg:inline-flex items-center gap-1 rounded-lg border-2 border-black bg-white px-2 py-1 text-xs font-bold hover:bg-[#FFD13B] cursor-pointer"
        >
          {isFullscreenIde ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      <div className="flex items-center gap-2">
        <SecondaryButton
          size="sm"
          variant="white"
          icon={<Play className="w-3.5 h-3.5" />}
          onClick={() => void handleDemoRun()}
          disabled={executing}
        >
          {executing ? 'Running...' : 'Run Code'}
        </SecondaryButton>
        <PrimaryButton
          size="sm"
          icon={<Send className="w-3.5 h-3.5" />}
          onClick={() => void handleDemoSubmit()}
          disabled={executing}
        >
          {executing ? 'Submitting...' : 'Submit'}
        </PrimaryButton>
      </div>
    </div>
  );

  const editorStatusBar = (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/20 bg-[#FFF9E8] px-3 py-1 text-[11px] font-semibold text-black/70">
      <div className="flex items-center gap-3">
        <span className="font-mono">
          Ln {cursorPos.line}, Col {cursorPos.column}
        </span>
        <span className="hidden sm:inline">• Ctrl+Space: Suggestions</span>
        <span className="hidden md:inline">• Ctrl+Enter: Run</span>
        <span className="hidden lg:inline">• Ctrl+Shift+Enter: Submit</span>
      </div>
      <span className="text-[10px] font-extrabold uppercase tracking-wider text-black/55">
        Draft Auto-Saved
      </span>
    </div>
  );

  const consolePanel = (
    <div className="flex h-full flex-col bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black bg-[#FFF9E8] px-3 py-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setBottomTab('cases')}
            className={`rounded-lg border-2 px-2.5 py-1 text-xs font-bold cursor-pointer ${
              bottomTab === 'cases'
                ? 'border-black bg-[#FFD13B]'
                : 'border-transparent hover:border-black/40'
            }`}
          >
            Test Cases
          </button>
          <button
            type="button"
            onClick={() => setBottomTab('custom')}
            className={`rounded-lg border-2 px-2.5 py-1 text-xs font-bold cursor-pointer ${
              bottomTab === 'custom'
                ? 'border-black bg-[#FFD13B]'
                : 'border-transparent hover:border-black/40'
            }`}
          >
            Custom Input
          </button>
          <button
            type="button"
            onClick={() => setBottomTab('output')}
            className={`rounded-lg border-2 px-2.5 py-1 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
              bottomTab === 'output'
                ? 'border-black bg-[#FFD13B]'
                : 'border-transparent hover:border-black/40'
            }`}
          >
            <span>Output &amp; Result</span>
            {demoResult && (
              <span className="h-2 w-2 rounded-full bg-black" aria-hidden="true" />
            )}
          </button>
        </div>

        <span className="text-[10px] font-extrabold uppercase tracking-wider text-black/60">
          PyArena Judge Console • Live Execution
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5">
        {bottomTab === 'cases' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {question.testCases.map((tc, i) => (
                <button
                  key={tc.id}
                  type="button"
                  onClick={() => setActiveCaseIdx(i)}
                  className={`rounded-lg border-2 border-black px-3 py-1 text-xs font-bold cursor-pointer ${
                    activeCaseIdx === i ? 'bg-[#8EE3C3]' : 'bg-[#FFF9E8]'
                  }`}
                >
                  Case {i + 1} {tc.isHidden ? '(Sample)' : ''}
                </button>
              ))}
            </div>

            {question.testCases[activeCaseIdx] && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-3">
                  <p className="text-[10px] font-extrabold uppercase text-black/60 mb-1">
                    Input
                  </p>
                  <pre className="font-mono text-xs whitespace-pre-wrap">
                    {question.testCases[activeCaseIdx].input}
                  </pre>
                </div>
                <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-3">
                  <p className="text-[10px] font-extrabold uppercase text-black/60 mb-1">
                    Expected Output
                  </p>
                  <pre className="font-mono text-xs whitespace-pre-wrap">
                    {question.testCases[activeCaseIdx].expectedOutput}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}

        {bottomTab === 'custom' && (
          <div className="space-y-2">
            <label className="text-xs font-bold text-black/75 block">
              Custom Input (stdin passed to your program on Run Code)
            </label>
            <textarea
              rows={4}
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="Enter sample stdin lines..."
              className="w-full rounded-xl border-2 border-black bg-[#FFF9E8] p-3 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
            />
          </div>
        )}

        {bottomTab === 'output' && <SubmissionResult result={demoResult} />}
      </div>
    </div>
  );

  return (
    <StudentLayout
      title={`#${String(question.number).padStart(2, '0')} ${question.title}`}
      subtitle="Interactive Coding IDE • Suggestions, Hints & Arena Points"
      fullBleed
      topbarActions={
        <div className="flex items-center gap-2">
          <SecondaryButton
            size="sm"
            icon={<ArrowLeft className="w-3.5 h-3.5" />}
            onClick={() => navigate('/student/problems')}
          >
            Problems
          </SecondaryButton>
          <div className="hidden sm:inline-flex items-center gap-1">
            <button
              type="button"
              disabled={currentIdx <= 0}
              onClick={() =>
                currentIdx > 0 &&
                navigate(`/student/problems/${published[currentIdx - 1].id}`)
              }
              className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFD13B] disabled:opacity-40 cursor-pointer"
              title="Previous Problem"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={currentIdx < 0 || currentIdx >= published.length - 1}
              onClick={() =>
                currentIdx >= 0 &&
                currentIdx < published.length - 1 &&
                navigate(`/student/problems/${published[currentIdx + 1].id}`)
              }
              className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFD13B] disabled:opacity-40 cursor-pointer"
              title="Next Problem"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      }
    >
      {/* Mobile & Tablet Tabbed Workspace */}
      <div className="flex flex-col h-[calc(100vh-65px)] lg:hidden">
        <div className="grid grid-cols-3 border-b-2 border-black bg-white">
          <button
            type="button"
            onClick={() => setMobileTab('problem')}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-extrabold border-r-2 border-black cursor-pointer ${
              mobileTab === 'problem' ? 'bg-[#FFA033]' : 'bg-[#FFF9E8]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Problem
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('editor')}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-extrabold border-r-2 border-black cursor-pointer ${
              mobileTab === 'editor' ? 'bg-[#FFA033]' : 'bg-[#FFF9E8]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            Code
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('console')}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-extrabold cursor-pointer ${
              mobileTab === 'console' ? 'bg-[#FFA033]' : 'bg-[#FFF9E8]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            Console
          </button>
        </div>

        <div className="flex-1 overflow-hidden">
          {selfWarning && (
            <div className="border-b-2 border-black bg-[#FFD13B] px-3 py-2 flex items-center justify-between gap-2 text-xs font-extrabold">
              <span>{selfWarning}</span>
              <button
                type="button"
                onClick={() => setSelfWarning('')}
                className="rounded border border-black bg-white p-0.5 cursor-pointer"
                aria-label="Dismiss protection alert"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
          {mobileTab === 'problem' && problemPanel}
          {mobileTab === 'editor' && (
            <div className="flex h-full flex-col">
              {editorToolbar}
              <div className="flex-1 min-h-[300px]">
                <MonacoCodeEditor
                  language={language}
                  value={currentCode}
                  onChange={handleCodeChange}
                  onRun={() => void handleDemoRun()}
                  onSubmit={() => void handleDemoSubmit()}
                  onCursorChange={(line, column) => setCursorPos({ line, column })}
                  proctoring={{
                    enabled: selfProtectionOn,
                    blockCopy: true,
                    blockPaste: true,
                    blockCut: true,
                    blockShortcuts: true,
                    onViolation: (type) => {
                      recordPracticeViolation(
                        type,
                        `${type.replace('_', ' ')} blocked while Protection is ON.`
                      );
                    },
                  }}
                />
              </div>
              {editorStatusBar}
            </div>
          )}
          {mobileTab === 'console' && (
            <div className="flex h-full flex-col">
              {editorToolbar}
              <div className="flex-1 overflow-hidden">{consolePanel}</div>
            </div>
          )}
        </div>
      </div>

      {/* Desktop Resizable Split Workspace */}
      <div
        ref={containerRef}
        className="hidden lg:flex h-[calc(100vh-65px)] w-full overflow-hidden"
      >
        {!isFullscreenIde && (
          <>
            {/* LEFT: Problem Statement & Hints */}
            <div
              style={{ width: `${leftWidthPct}%` }}
              className="h-full overflow-hidden border-r-2 border-black"
            >
              {problemPanel}
            </div>

            {/* Horizontal Resize Handle */}
            <div
              onMouseDown={startHorizontalResize}
              role="separator"
              aria-orientation="vertical"
              title="Drag to resize problem and editor panels"
              className="w-2 shrink-0 cursor-col-resize bg-[#FFF9E8] hover:bg-[#FFA033] transition-colors flex items-center justify-center border-r-2 border-black"
            >
              <div className="h-10 w-0.5 bg-black/40 rounded-full" />
            </div>
          </>
        )}

        {/* RIGHT: Editor + Console */}
        <div
          ref={rightPaneRef}
          style={{
            width: isFullscreenIde ? '100%' : `calc(${100 - leftWidthPct}% - 8px)`,
          }}
          className="flex h-full flex-col overflow-hidden"
        >
          {/* TOP RIGHT: Monaco Editor */}
          <div
            style={{ height: `${editorHeightPct}%` }}
            className="flex flex-col overflow-hidden"
          >
            {editorToolbar}
            {selfWarning && (
              <div className="border-b-2 border-black bg-[#FFD13B] px-3 py-1.5 flex items-center justify-between gap-2 text-xs font-extrabold">
                <span>{selfWarning}</span>
                <button
                  type="button"
                  onClick={() => setSelfWarning('')}
                  className="rounded border border-black bg-white p-0.5 cursor-pointer"
                  aria-label="Dismiss protection alert"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
            <div className="flex-1 min-h-0">
              <MonacoCodeEditor
                language={language}
                value={currentCode}
                onChange={handleCodeChange}
                onRun={() => void handleDemoRun()}
                onSubmit={() => void handleDemoSubmit()}
                onCursorChange={(line, column) => setCursorPos({ line, column })}
                proctoring={{
                  enabled: selfProtectionOn,
                  blockCopy: true,
                  blockPaste: true,
                  blockCut: true,
                  blockShortcuts: true,
                  onViolation: (type) => {
                    recordPracticeViolation(
                      type,
                      `${type.replace('_', ' ')} blocked while Protection is ON.`
                    );
                  },
                }}
              />
            </div>
            {editorStatusBar}
          </div>

          {/* Vertical Resize Handle */}
          <div
            onMouseDown={startVerticalResize}
            role="separator"
            aria-orientation="horizontal"
            title="Drag to resize editor and console"
            className="h-2 shrink-0 cursor-row-resize bg-[#FFF9E8] hover:bg-[#FFA033] transition-colors border-y-2 border-black flex items-center justify-center"
          >
            <div className="w-12 h-0.5 bg-black/40 rounded-full" />
          </div>

          {/* BOTTOM: Test Cases, Custom Input, Output & Result */}
          <div
            style={{ height: `calc(${100 - editorHeightPct}% - 8px)` }}
            className="overflow-hidden"
          >
            {consolePanel}
          </div>
        </div>
      </div>
    </StudentLayout>
  );
};
