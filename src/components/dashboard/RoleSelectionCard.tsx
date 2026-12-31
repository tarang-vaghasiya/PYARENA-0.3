import React from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '../../utils/helpers';

interface RoleSelectionCardProps {
  badge: string;
  title: string;
  description: string;
  buttonText: string;
  icon: React.ReactNode;
  accentBg: string;
  onSelect: () => void;
}

export const RoleSelectionCard: React.FC<RoleSelectionCardProps> = ({
  badge,
  title,
  description,
  buttonText,
  icon,
  accentBg,
  onSelect,
}) => {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className="group flex flex-col justify-between rounded-2xl border-2 border-black bg-white p-6 sm:p-7 neo-shadow-lg neo-card-hover cursor-pointer focus:outline-none focus:ring-4 focus:ring-[#FFA033]"
    >
      <div>
        <div className="flex items-center justify-between gap-3 mb-6">
          <div
            className={cn(
              'flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-black neo-shadow-sm transition-transform group-hover:-rotate-3',
              accentBg
            )}
          >
            {icon}
          </div>
          <span className="rounded-full border-2 border-black bg-[#FFF9E8] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-black">
            {badge}
          </span>
        </div>

        <h2 className="font-display text-2xl font-bold tracking-tight text-black">
          {title}
        </h2>
        <p className="mt-2.5 text-sm sm:text-base font-medium leading-relaxed text-black/75">
          {description}
        </p>
      </div>

      <div className="mt-8">
        <span className="inline-flex w-full items-center justify-between rounded-xl border-2 border-black bg-[#FFA033] px-5 py-3 text-sm font-extrabold text-black neo-shadow-sm transition-all group-hover:bg-[#ffb052]">
          <span>{buttonText}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </div>
  );
};
