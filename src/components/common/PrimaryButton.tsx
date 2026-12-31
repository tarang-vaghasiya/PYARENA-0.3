import React from 'react';
import { cn } from '../../utils/helpers';

interface PrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  icon?: React.ReactNode;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  children,
  size = 'md',
  fullWidth = false,
  icon,
  className,
  type = 'button',
  ...props
}) => {
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-6 py-3 text-base rounded-xl',
  };

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 border-2 border-black bg-[#FFA033] font-bold text-black neo-shadow-sm neo-btn cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        sizes[size],
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
};
