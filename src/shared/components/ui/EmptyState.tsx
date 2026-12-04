import React from 'react';
import { cn } from '../../utils/cn';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  illustration?: 'tree' | 'family' | 'photo' | 'document';
}

export const EmptyState = React.forwardRef<HTMLDivElement, EmptyStateProps>(
  ({ icon, title, description, action, className, illustration = 'tree' }, ref) => {
    const illustrations: Record<string, React.ReactNode> = {
      tree: (
        <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-200">
          <span className="text-3xl">🌳</span>
        </div>
      ),
      family: (
        <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center shadow-lg shadow-accent-200">
          <span className="text-3xl">👨‍👩‍👧‍👦</span>
        </div>
      ),
      photo: (
        <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-200">
          <span className="text-3xl">📸</span>
        </div>
      ),
      document: (
        <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-neutral-400 to-neutral-600 flex items-center justify-center shadow-lg shadow-neutral-200">
          <span className="text-3xl">📄</span>
        </div>
      ),
    };

    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col items-center justify-center text-center py-12 px-6 sm:py-16 sm:px-12',
          className
        )}
      >
        {icon || illustrations[illustration]}
        <h3 className="text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white mb-3 font-serif-titles">
          {title}
        </h3>
        {description && (
          <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 mb-8 max-w-md leading-relaxed">
            {description}
          </p>
        )}
        {action && <div className="flex justify-center">{action}</div>}
      </div>
    );
  }
);

EmptyState.displayName = 'EmptyState';