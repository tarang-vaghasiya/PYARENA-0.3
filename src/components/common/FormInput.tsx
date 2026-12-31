import React from 'react';
import { cn } from '../../utils/helpers';

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export const FormInput: React.FC<FormInputProps> = ({
  label,
  error,
  hint,
  className,
  id,
  ...props
}) => {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-xs font-bold uppercase tracking-wider text-black">
        {label}
      </label>
      <input
        id={inputId}
        className={cn(
          'w-full rounded-xl border-2 border-black bg-white px-3.5 py-2.5 text-sm font-medium text-black placeholder:text-black/40 focus:outline-none focus:ring-2 focus:ring-[#FFA033]',
          error && 'border-red-600',
          className
        )}
        {...props}
      />
      {hint && !error && <p className="text-xs text-black/60">{hint}</p>}
      {error && <p className="text-xs font-semibold text-red-700">{error}</p>}
    </div>
  );
};
