import React from 'react';
import pyarenaLogo from '../../assets/pyarena-logo.jpg';
import { cn } from '../../utils/helpers';

interface PyArenaLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export const PyArenaLogo: React.FC<PyArenaLogoProps> = ({
  size = 'md',
  showTagline = false,
  className,
}) => {
  const iconSizes = {
    sm: 'w-8 h-8 text-lg',
    md: 'w-10 h-10 text-xl',
    lg: 'w-14 h-14 text-3xl',
  };

  const wordmarkSizes = {
    sm: 'text-xl',
    md: 'text-2xl',
    lg: 'text-4xl',
  };

  const taglineSizes = {
    sm: 'text-[9px]',
    md: 'text-[10px]',
    lg: 'text-xs',
  };

  return (
    <div className={cn('inline-flex items-center gap-3 select-none', className)}>
      {/* PyArena Logo */}
      <div
        className={cn(
          'relative flex items-center justify-center rounded-xl border-2 border-black bg-[#FEF8E2] overflow-hidden neo-shadow-sm shrink-0',
          iconSizes[size]
        )}
        aria-hidden="true"
      >
        <img
          src={pyarenaLogo}
          alt="PyArena Logo"
          className="w-full h-full object-contain"
        />
      </div>

      <div className="flex flex-col leading-none">
        <div
          className={cn(
            'font-display font-bold tracking-tight text-black flex items-baseline',
            wordmarkSizes[size]
          )}
        >
          <span>PyArena</span>
          <span className="text-[#FFA033] ml-0.5 leading-none">.</span>
        </div>
        {showTagline && (
          <span
            className={cn(
              'mt-1 font-bold tracking-[0.18em] text-black/75 uppercase',
              taglineSizes[size]
            )}
          >
            CODE • PRACTICE • COMPETE
          </span>
        )}
      </div>
    </div>
  );
};
