import React from 'react';
import { cn } from '../../utils/helpers';

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon: React.ReactNode;
  accent?: 'orange' | 'mint' | 'yellow' | 'lilac';
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  helper,
  icon,
  accent = 'orange',
  className,
}) => {
  const accentMap = {
    orange: 'bg-[#FFA033]',
    mint: 'bg-[#8EE3C3]',
    yellow: 'bg-[#FFD13B]',
    lilac: 'bg-[#C8B6F0]',
  };

  return (
    <div
      className={cn(
        'rounded-2xl border-2 border-black bg-white p-5 neo-shadow neo-card-hover',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-black/65">
            {label}
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-black">{value}</p>
        </div>
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-black',
            accentMap[accent]
          )}
        >
          {icon}
        </div>
      </div>
      {helper && (
        <p className="mt-3 text-xs font-semibold text-black/70 border-t border-black/10 pt-2.5">
          {helper}
        </p>
      )}
    </div>
  );
};
