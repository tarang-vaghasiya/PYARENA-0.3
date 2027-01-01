import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Code2,
  Copy,
  FileText,
  Play,
  RotateCcw,
  Send,
  Terminal,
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

export const StudentProblemWorkspace: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    questions,
    solvedQuestionIds,
    editorSettings,
    runCode,
    submitCode,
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
  const [mobileTab, setMobileTab] = useState<'problem' | 'editor' | 'console'>('problem');
  const [demoResult, setDemoResult] = useState<DemoExecutionBanner | null>(null);
  const [executing, setExecuting] = useState(false);
  const [copiedSample, setCopiedSample] = useState(false);

  // Resizable panel percentages on desktop
  const [leftWidthPct, setLeftWidthPct] = useState(44);
  const [editorHeightPct, setEditorHeightPct] = useState(58);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rightPaneRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!question) return;
    setCodeByLang({ ...question.starterCode });
    setCustomInput(question.sampleInput);
    setActiveCaseIdx(0);
    setDemoResult(null);
    setBottomTab('cases');
  }, [question?.id]);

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

  const handleCodeChange = (next: string) => {
    setCodeByLang((prev) => ({ ...prev, [language]: next }));
  };

  const handleResetCode = () => {
    setCodeByLang((prev) => ({
      ...prev,
      [language]: question.starterCode[language],
    }));
    setDemoResult(null);
  };

  const handleCopySample = () => {
    navigator.clipboard?.writeText(question.sampleInput);
    setCopiedSample(true);
    setTimeout(() => setCopiedSample(false), 1800);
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

      setDemoResult({
        mode: 'run',
        isLive: res.executed,
        title: res.title,
        message: res.message,
        runtimeMs: res.runtimeMs,
        outputPreview: res.executed
          ? `Input Used:\n${previewInput || '(none)'}\n\nStdout:\n${
              res.stdout || '(empty)'
            }${res.stderr ? `\n\nStderr:\n${res.stderr}` : ''}`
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
            ? 'Accepted — Saved to MongoDB'
            : `Submission Verdict: ${recorded.status}`,
        message: res.detailMessage,
        passedTestCases: recorded.passedTestCases,
        totalTestCases: recorded.totalTestCases,
        runtimeMs: recorded.runtimeMs,
        memoryMb: recorded.memoryMb,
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
    <div className="h-full overflow-y-auto bg-white p-5 space-y-5">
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
              <Circle className="w-3.5 h-3.5" /> Unsolved
            </span>
          )}
        </div>
        <span className="text-xs font-bold text-black/60">
          {question.acceptanceRate}% Demo Acceptance
        </span>
      </div>

      <div>
        <h2 className="font-display text-2xl font-bold text-black">{question.title}</h2>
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
            <p className="text-xs font-extrabold text-black/70">Example {i + 1}</p>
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
    </div>
  );

  const editorToolbar = (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black bg-[#FFF9E8] px-3 py-2">
      <div className="flex items-center gap-2">
        <label htmlFor="lang-select" className="text-xs font-extrabold uppercase text-black/70">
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

        <button
          type="button"
          onClick={handleResetCode}
          title="Reset to starter template"
          className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-white px-2.5 py-1 text-xs font-bold hover:bg-[#FFD13B] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset</span>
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
            <span>Output & Result</span>
            {demoResult && (
              <span className="h-2 w-2 rounded-full bg-black" aria-hidden="true" />
            )}
          </button>
        </div>

        <span className="text-[10px] font-extrabold uppercase tracking-wider text-black/60">
          FastAPI Runner • MongoDB Submissions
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
              Custom Input (used in Demo Run Preview)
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
      subtitle="Interactive Coding Workspace • Frontend Demo (Monaco Editor)"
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
          {mobileTab === 'problem' && problemPanel}
          {mobileTab === 'editor' && (
            <div className="flex h-full flex-col">
              {editorToolbar}
              <div className="flex-1 min-h-[300px]">
                <MonacoCodeEditor
                  language={language}
                  value={currentCode}
                  onChange={handleCodeChange}
                />
              </div>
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
        {/* LEFT: Problem Statement */}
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

        {/* RIGHT: Editor + Console */}
        <div
          ref={rightPaneRef}
          style={{ width: `calc(${100 - leftWidthPct}% - 8px)` }}
          className="flex h-full flex-col overflow-hidden"
        >
          {/* TOP RIGHT: Monaco Editor */}
          <div
            style={{ height: `${editorHeightPct}%` }}
            className="flex flex-col overflow-hidden"
          >
            {editorToolbar}
            <div className="flex-1 min-h-0">
              <MonacoCodeEditor
                language={language}
                value={currentCode}
                onChange={handleCodeChange}
              />
            </div>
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
