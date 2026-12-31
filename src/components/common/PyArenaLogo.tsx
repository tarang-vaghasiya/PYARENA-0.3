import React from 'react';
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
      {/* Stylized Bold Orange P with Black Outline */}
      <div
        className={cn(
          'relative flex items-center justify-center rounded-xl border-2 border-black bg-[#FFA033] font-display font-extrabold text-black neo-shadow-sm shrink-0',
          iconSizes[size]
        )}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 36 36"
          className="w-[70%] h-[70%]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M9 30V6H20.5C25.5 6 28.5 8.8 28.5 13.5C28.5 18.2 25.5 21 20.5 21H14.5V30H9Z"
            fill="#FFF9E8"
            stroke="#000000"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M14.5 11.2V16H19.8C21.8 16 23 15 23 13.6C23 12.2 21.8 11.2 19.8 11.2H14.5Z"
            fill="#FFA033"
            stroke="#000000"
            strokeWidth="2"
          />
        </svg>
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
