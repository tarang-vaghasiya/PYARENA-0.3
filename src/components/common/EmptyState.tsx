import React from 'react';
import { FolderOpen } from 'lucide-react';
import { cn } from '../../utils/helpers';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-black bg-white p-10 text-center',
        className
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-black bg-[#FFD13B]">
        {icon ?? <FolderOpen className="h-6 w-6 text-black" />}
      </div>
      <h3 className="font-display text-lg font-bold text-black">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-black/65">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
