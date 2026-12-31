import React from 'react';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import type { CodingQuestion } from '../../types';
import { cn } from '../../utils/helpers';
import { DifficultyBadge } from '../common/DifficultyBadge';
import { StatusBadge } from '../common/StatusBadge';

interface QuestionCardProps {
  question: CodingQuestion;
  isSolved?: boolean;
  onAction: () => void;
  actionLabel?: string;
  showStatus?: boolean;
  className?: string;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  isSolved = false,
  onAction,
  actionLabel = 'Solve',
  showStatus = false,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-2xl border-2 border-black bg-white p-5 neo-shadow neo-card-hover',
        className
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg border-2 border-black bg-[#FFF9E8] px-2 py-0.5 font-mono text-xs font-bold">
              #{String(question.number).padStart(2, '0')}
            </span>
            <DifficultyBadge difficulty={question.difficulty} />
          </div>

          {showStatus ? (
            <StatusBadge status={question.status} />
          ) : isSolved ? (
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-black bg-[#8EE3C3] px-2.5 py-0.5 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Solved
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-black bg-[#C8B6F0] px-2.5 py-0.5 text-xs font-bold">
              <Circle className="w-3.5 h-3.5" />
              Unsolved
            </span>
          )}
        </div>

        <h3 className="mt-3 font-display text-lg font-bold text-black leading-snug">
          {question.title}
        </h3>
        <p className="mt-1.5 text-xs font-medium text-black/70 line-clamp-2">
          {question.description}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {question.topics.slice(0, 3).map((t) => (
            <span
              key={t}
              className="rounded-md border border-black bg-[#FFF9E8] px-2 py-0.5 text-[11px] font-bold text-black/80"
            >
              {t}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-black/15 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-black/65">
          {question.acceptanceRate}% Demo Acceptance
        </span>
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-[#FFA033] px-3.5 py-1.5 text-xs font-extrabold text-black neo-shadow-sm neo-btn cursor-pointer"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
