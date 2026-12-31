import React from 'react';
import { cn } from '../../utils/helpers';

interface ProgressCardProps {
  title: string;
  completed: number;
  total: number;
  color?: 'mint' | 'orange' | 'yellow' | 'lilac';
  subtitle?: string;
  className?: string;
}

export const ProgressCard: React.FC<ProgressCardProps> = ({
  title,
  completed,
  total,
  color = 'mint',
  subtitle,
  className,
}) => {
  const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;

  const barColors = {
    mint: 'bg-[#8EE3C3]',
    orange: 'bg-[#FFA033]',
    yellow: 'bg-[#FFD13B]',
    lilac: 'bg-[#C8B6F0]',
  };

  return (
    <div
      className={cn(
        'rounded-2xl border-2 border-black bg-white p-5 neo-shadow-sm',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-base font-bold text-black">{title}</h3>
        <span className="rounded-full border-2 border-black bg-[#FFF9E8] px-2.5 py-0.5 text-xs font-extrabold">
          {completed}/{total} ({pct}%)
        </span>
      </div>
      {subtitle && <p className="mt-1 text-xs font-medium text-black/65">{subtitle}</p>}

      <div className="mt-4 h-3.5 w-full overflow-hidden rounded-full border-2 border-black bg-[#FFF9E8]">
        <div
          className={cn('h-full border-r-2 border-black transition-all duration-300', barColors[color])}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
