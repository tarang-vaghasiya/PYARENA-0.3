import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Terminal } from 'lucide-react';
import type { SubmissionStatus } from '../../types';
import { StatusBadge } from '../common/StatusBadge';

export interface DemoExecutionBanner {
  mode: 'run' | 'submit';
  status?: SubmissionStatus;
  title: string;
  message: string;
  outputPreview?: string;
  passedTestCases?: number;
  totalTestCases?: number;
  runtimeMs?: number;
  memoryMb?: number;
  pointsEarned?: number;
  totalScore?: number;
  isLive?: boolean;
}

interface SubmissionResultProps {
  result: DemoExecutionBanner | null;
}

export const SubmissionResult: React.FC<SubmissionResultProps> = ({ result }) => {
  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center py-6 text-center px-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-[#FFF9E8] mb-2">
          <Terminal className="w-5 h-5 text-black" />
        </div>
        <p className="text-sm font-bold text-black">No run yet</p>
        <p className="text-xs text-black/65 mt-1 max-w-md">
          Click <strong>Run Code</strong> to test against sample or custom input, or <strong>Submit</strong> to check all test cases and earn Arena Points.
        </p>
      </div>
    );
  }

  const isSuccess = result.mode === 'submit' && result.status === 'Accepted';
  const isRun = result.mode === 'run';

  const bannerBg = isRun
    ? 'bg-[#C8B6F0]'
    : isSuccess
    ? 'bg-[#8EE3C3]'
    : 'bg-[#FFD13B]';

  return (
    <div className="space-y-3">
      <div className={`rounded-xl border-2 border-black p-3.5 ${bannerBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isRun ? (
              <Info className="w-4 h-4 text-black shrink-0" />
            ) : isSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-black shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-black shrink-0" />
            )}
            <span className="font-display text-sm font-bold text-black">
              {result.title}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-md border-2 border-black bg-white px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
              {result.isLive ? 'LIVE RUNNER' : 'EVALUATED'}
            </span>
            {result.status && <StatusBadge status={result.status} />}
          </div>
        </div>
        <p className="mt-1.5 text-xs font-semibold text-black/85">{result.message}</p>
        {typeof result.pointsEarned === 'number' && result.pointsEarned > 0 && (
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border-2 border-black bg-[#FFD13B] px-2.5 py-1 text-xs font-extrabold text-black">
            <span>+{result.pointsEarned} Arena Points Earned!</span>
            {typeof result.totalScore === 'number' && (
              <span className="opacity-80">• Total: {result.totalScore} pts</span>
            )}
          </div>
        )}
      </div>

      {result.mode === 'submit' &&
        typeof result.passedTestCases === 'number' &&
        typeof result.totalTestCases === 'number' && (
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-2.5">
              <p className="text-[10px] font-extrabold uppercase text-black/60">
                Test Cases
              </p>
              <p className="font-display text-base font-bold text-black">
                {result.passedTestCases} / {result.totalTestCases}
              </p>
            </div>
            <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-2.5">
              <p className="text-[10px] font-extrabold uppercase text-black/60">
                Runtime
              </p>
              <p className="font-display text-base font-bold text-black">
                {result.runtimeMs ?? 32} ms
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

      {result.outputPreview && (
        <div className="rounded-xl border-2 border-black bg-white p-3">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-black/60 mb-1.5">
            Output &amp; Diagnostics
          </p>
          <pre className="font-mono text-xs text-black whitespace-pre-wrap break-words">
            {result.outputPreview}
          </pre>
        </div>
      )}
    </div>
  );
};
