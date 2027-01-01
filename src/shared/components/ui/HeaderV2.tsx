import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { describeSyncStatus, useSyncStatus } from '../../hooks/useSyncStatus';
interface HeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export const Header = React.forwardRef<HTMLDivElement, HeaderProps>(
  ({ className, title, subtitle, actions, children, ...props }, _ref) => {
    const syncStatus = useSyncStatus();
    const friendlyStatus = describeSyncStatus(syncStatus.status, syncStatus.counts, syncStatus.online, syncStatus.photoError);

    return (
      <header
        className={cn(
          'sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur-md shadow-sm',
          className
        )}
        {...props}
      >
        <div className="px-4 py-3 sm:px-6 lg:px-8">
          {/* Main header content */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              {title && (
                <motion.h1
                  className="!mb-0 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  {title}
                </motion.h1>
              )}
              {subtitle && (
                <motion.p
                  className="mt-1 text-slate-600 text-sm sm:text-base"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.15 }}
                >
                  {subtitle}
                </motion.p>
              )}
            </div>

            {/* Actions */}
            {actions && (
              <motion.div
                className="flex items-center gap-2 flex-shrink-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                {actions}
              </motion.div>
            )}

            {/* Sync status indicator */}
            <button
              type="button"
              onClick={() => { if (!syncStatus.syncing) void syncStatus.syncNow(); }}
              disabled={syncStatus.syncing || !syncStatus.online}
              className="hidden sm:block max-w-[280px] text-right text-sm disabled:cursor-not-allowed"
              aria-label={`${friendlyStatus.label}. ${friendlyStatus.detail}`}
            >
              <span className="block font-semibold text-slate-800">{friendlyStatus.label}</span>
              <span className="block mt-0.5 text-xs text-slate-500">{friendlyStatus.detail}</span>
            </button>

            {children}
          </div>
        </div>
      </header>
    );
  }
);

Header.displayName = 'Header';

interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
}

export const PageContainer = React.forwardRef<HTMLDivElement, PageContainerProps>(
  ({ className, padded = true, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'w-full max-w-7xl mx-auto',
        padded && 'px-4 py-6 sm:px-6 lg:px-8 lg:py-8',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
);

PageContainer.displayName = 'PageContainer';