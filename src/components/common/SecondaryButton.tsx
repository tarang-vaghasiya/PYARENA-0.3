import React from 'react';
import { cn } from '../../utils/helpers';

interface SecondaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  icon?: React.ReactNode;
  variant?: 'white' | 'cream' | 'lilac' | 'mint' | 'danger';
}

export const SecondaryButton: React.FC<SecondaryButtonProps> = ({
  children,
  size = 'md',
  fullWidth = false,
  icon,
  variant = 'white',
  className,
  type = 'button',
  ...props
}) => {
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-6 py-3 text-base rounded-xl',
  };

  const variants = {
    white: 'bg-white hover:bg-[#FFF9E8]',
    cream: 'bg-[#FFF9E8] hover:bg-white',
    lilac: 'bg-[#C8B6F0] hover:bg-[#d8cbf5]',
    mint: 'bg-[#8EE3C3] hover:bg-[#a3ebd0]',
    danger: 'bg-[#FFD13B] hover:bg-[#ffbe3b]',
  };

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 border-2 border-black font-bold text-black neo-shadow-sm neo-btn cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        sizes[size],
        variants[variant],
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
