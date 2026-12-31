import React from 'react';
import type { Difficulty } from '../../types';
import { cn } from '../../utils/helpers';

interface DifficultyBadgeProps {
  difficulty: Difficulty;
  className?: string;
}

export const DifficultyBadge: React.FC<DifficultyBadgeProps> = ({
  difficulty,
  className,
}) => {
  const styles: Record<Difficulty, string> = {
    Easy: 'bg-[#8EE3C3] text-black',
    Medium: 'bg-[#FFD13B] text-black',
    Hard: 'bg-[#FFA033] text-black',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border-2 border-black px-2.5 py-0.5 text-xs font-bold tracking-wide',
        styles[difficulty],
        className
      )}
    >
      {difficulty}
    </span>
  );
};
