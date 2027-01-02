import React from 'react';
import { cn } from '../../utils/helpers';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  const normalized = status.toLowerCase();

  let colorClass = 'bg-[#FFF9E8] text-black';
  if (
    normalized === 'active' ||
    normalized === 'published' ||
    normalized === 'accepted' ||
    normalized === 'executed' ||
    normalized === 'solved' ||
    normalized === 'submitted' ||
    normalized === 'in_progress'
  ) {
    colorClass = 'bg-[#8EE3C3] text-black';
  } else if (
    normalized === 'time limit exceeded' ||
    normalized === 'archived' ||
    normalized === 'draft' ||
    normalized === 'pending' ||
    normalized === 'warning' ||
    normalized === 'final_warning' ||
    normalized === 'attention'
  ) {
    colorClass = 'bg-[#FFD13B] text-black';
  } else if (normalized === 'blocked') {
    colorClass = 'bg-[#FF7A70] text-black';
  } else if (
    normalized === 'wrong answer' ||
    normalized === 'runtime error' ||
    normalized === 'compilation error' ||
    normalized === 'memory limit exceeded' ||
    normalized === 'execution error' ||
    normalized === 'terminated' ||
    normalized === 'closed' ||
    normalized === 'inactive'
  ) {
    colorClass = 'bg-[#FFA033] text-black';
  } else if (normalized === 'unsolved' || normalized === 'demo' || normalized === 'logged') {
    colorClass = 'bg-[#C8B6F0] text-black';
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border-2 border-black px-2.5 py-0.5 text-xs font-bold whitespace-nowrap',
        colorClass,
        className
      )}
    >
      {status}
    </span>
  );
};
