import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Lock, Send, Terminal } from 'lucide-react';
import type { SubmissionStatus, TestCaseResult } from '../../types';
import { PrimaryButton } from '../common/PrimaryButton';
import { StatusBadge } from '../common/StatusBadge';

export interface DemoExecutionBanner {
  mode: 'run' | 'submit';
  status?: SubmissionStatus | 'Executed';
  title: string;
  message: string;
  outputPreview?: string;
  passedTestCases?: number;
  failedTestCases?: number;
  totalTestCases?: number;
  testResults?: TestCaseResult[];
  runtimeMs?: number;
  memoryMb?: number;
  pointsEarned?: number;
  totalScore?: number;
  isLive?: boolean;
}

interface SubmissionResultProps {
  result: DemoExecutionBanner | null;
  onSubmitNow?: () => void;
  submitting?: boolean;
}

export const SubmissionResult: React.FC<SubmissionResultProps> = ({
  result,
  onSubmitNow,
  submitting = false,
}) => {
  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center py-6 text-center px-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-[#FFF9E8] mb-2">
          <Terminal className="w-5 h-5 text-black" />
        </div>
        <p className="text-sm font-bold text-black">No run yet</p>
        <p className="text-xs text-black/65 mt-1 max-w-md">
          Click <strong>Run Code</strong> to test against sample cases, or <strong>Submit</strong> to evaluate all test cases and earn Arena Points.
        </p>
      </div>
    );
  }

  const isAccepted = result.status === 'Accepted';
  const isExecuted = result.status === 'Executed';
  const isRun = result.mode === 'run';

  const bannerBg =
    isAccepted
      ? 'bg-[#8EE3C3]'
      : isExecuted || (isRun && !result.status)
      ? 'bg-[#C8B6F0]'
      : 'bg-[#FFD13B]';

  return (
    <div className="space-y-3">
      <div className={`rounded-xl border-2 border-black p-3.5 ${bannerBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isAccepted ? (
              <CheckCircle2 className="w-4 h-4 text-black shrink-0" />
            ) : isExecuted ? (
              <Info className="w-4 h-4 text-black shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-black shrink-0" />
            )}
            <span className="font-display text-sm font-bold text-black">
              {result.title}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {typeof result.runtimeMs === 'number' && result.runtimeMs > 0 && (
              <span className="rounded-md border border-black bg-white px-2 py-0.5 font-mono text-[10px] font-bold">
                {result.runtimeMs} ms
              </span>
            )}
            {result.status && <StatusBadge status={result.status} />}
          </div>
        </div>
        <p className="mt-1.5 text-xs font-semibold text-black/85">{result.message}</p>

        {isRun && isAccepted && onSubmitNow && (
          <div className="mt-2.5">
            <PrimaryButton
              size="sm"
              disabled={submitting}
              onClick={onSubmitNow}
              icon={<Send className="w-3.5 h-3.5" />}
            >
              {submitting ? 'Submitting...' : 'Submit Solution'}
            </PrimaryButton>
          </div>
        )}

        {typeof result.pointsEarned === 'number' && result.pointsEarned > 0 && (
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border-2 border-black bg-[#FFD13B] px-2.5 py-1 text-xs font-extrabold text-black">
            <span>+{result.pointsEarned} Arena Points Earned!</span>
            {typeof result.totalScore === 'number' && (
              <span className="opacity-80">• Total: {result.totalScore} pts</span>
            )}
          </div>
        )}
      </div>

      {typeof result.passedTestCases === 'number' &&
        typeof result.totalTestCases === 'number' && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-2.5">
              <p className="text-[10px] font-extrabold uppercase text-black/60">
                Passed
              </p>
              <p className="font-display text-base font-bold text-black">
                {result.passedTestCases} / {result.totalTestCases}
              </p>
            </div>
            <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-2.5">
              <p className="text-[10px] font-extrabold uppercase text-black/60">
                Failed
              </p>
              <p className="font-display text-base font-bold text-black">
                {result.failedTestCases ??
                  Math.max(0, result.totalTestCases - result.passedTestCases)}
              </p>
            </div>
            <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-2.5">
              <p className="text-[10px] font-extrabold uppercase text-black/60">
                Runtime
              </p>
              <p className="font-display text-base font-bold text-black">
                {result.runtimeMs ?? 0} ms
              </p>
            </div>
            <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-2.5">
              <p className="text-[10px] font-extrabold uppercase text-black/60">
                Memory
              </p>
              <p className="font-display text-base font-bold text-black">
                {result.memoryMb ?? 14.8} MB
              </p>
            </div>
          </div>
        )}

      {result.testResults && result.testResults.length > 0 && (
        <div className="rounded-xl border-2 border-black bg-white p-3 space-y-2">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-black/60">
            Test Case Breakdown ({result.testResults.length} evaluated)
          </p>
          <div className="space-y-2">
            {result.testResults.map((tc) => (
              <div
                key={tc.caseNumber}
                className={`rounded-lg border-2 border-black p-2.5 space-y-1.5 ${
                  tc.status === 'Accepted' ? 'bg-[#8EE3C3]/25' : 'bg-[#FFA033]/20'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold">
                    <span>Case #{tc.caseNumber}</span>
                    {tc.isHidden && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-black bg-[#FFF9E8] px-1.5 py-0.5 text-[10px] font-bold">
                        <Lock className="w-2.5 h-2.5" /> Hidden
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-black/65">
                      {tc.runtimeMs} ms
                    </span>
                    <StatusBadge status={tc.status} />
                  </div>
                </div>

                {tc.isHidden && tc.status !== 'Accepted' && (
                  <p className="text-[11px] font-medium text-black/70">
                    Hidden test case input and expected output are kept confidential.
                  </p>
                )}

                {!tc.isHidden && (
                  <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3 text-[11px] font-mono">
                    {tc.input !== undefined && (
                      <div className="rounded border border-black/30 bg-white p-1.5">
                        <p className="text-[9px] font-sans font-extrabold uppercase text-black/60">
                          Input
                        </p>
                        <pre className="whitespace-pre-wrap break-words">
                          {tc.input || '(empty)'}
                        </pre>
                      </div>
                    )}
                    {tc.expectedOutput !== undefined && (
                      <div className="rounded border border-black/30 bg-white p-1.5">
                        <p className="text-[9px] font-sans font-extrabold uppercase text-black/60">
                          Expected
                        </p>
                        <pre className="whitespace-pre-wrap break-words">
                          {tc.expectedOutput || '(empty)'}
                        </pre>
                      </div>
                    )}
                    {tc.actualOutput !== undefined && (
                      <div className="rounded border border-black/30 bg-white p-1.5">
                        <p className="text-[9px] font-sans font-extrabold uppercase text-black/60">
                          Output
                        </p>
                        <pre className="whitespace-pre-wrap break-words">
                          {tc.actualOutput || '(empty)'}
                        </pre>
                      </div>
                    )}
                    {tc.error && (
                      <div className="rounded border border-black/30 bg-white p-1.5 sm:col-span-3">
                        <p className="text-[9px] font-sans font-extrabold uppercase text-black/60">
                          Error
                        </p>
                        <pre className="whitespace-pre-wrap break-words">{tc.error}</pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {result.outputPreview && !(result.testResults && result.testResults.length > 0) && (
        <div className="rounded-xl border-2 border-black bg-white p-3">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-black/60 mb-1.5">
            Output
          </p>
          <pre className="font-mono text-xs text-black whitespace-pre-wrap break-words">
            {result.outputPreview}
          </pre>
        </div>
      )}
    </div>
  );
};
