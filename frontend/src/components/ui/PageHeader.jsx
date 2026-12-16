import React from 'react';
import Breadcrumb from './Breadcrumb';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

const PageHeader = ({
  title,
  subtitle,
  icon,
  badge,
  extra,
  breadcrumbItems,
  breadcrumb,
  actions,
  children,
  className
}) => {
  return (
    <div
      className={twMerge(
        clsx(
          'relative overflow-hidden',
          'bg-gray-100 dark:bg-gray-800',
          'border border-gray-200 dark:border-gray-700',
          'rounded-2xl p-5 sm:p-6 mb-6 shadow-2xs backdrop-blur-xs',
          'flex flex-col sm:flex-row sm:items-center justify-between gap-4',
          className
        )
      )}
    >
      {/* Left Column: Icon + Title + Subtitle + Extra */}
      <div className="flex items-start gap-3.5 z-10 min-w-0">
        {icon && (
          <div className="size-11 sm:size-12 rounded-xl bg-white dark:bg-gray-700 text-primary dark:text-primary-light border border-gray-200 dark:border-gray-600 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
            {icon}
          </div>
        )}

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
              {title}
            </h1>
            {badge && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-200/90 text-gray-700 dark:bg-gray-700 dark:text-gray-200 border border-gray-300/80 dark:border-gray-600">
                {badge}
              </span>
            )}
          </div>

          {subtitle && (
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 font-medium leading-relaxed">
              {subtitle}
            </p>
          )}

          {extra && (
            <div className="mt-2">
              {extra}
            </div>
          )}

          {children && (
            <div className="mt-3">
              {children}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Breadcrumb / Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 z-10 shrink-0">
        {(breadcrumbItems || breadcrumb) && (
          <div className="bg-white/90 dark:bg-gray-900/60 backdrop-blur-xs px-3.5 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 shadow-2xs">
            {breadcrumb ? breadcrumb : <Breadcrumb items={breadcrumbItems} />}
          </div>
        )}

        {actions && (
          <div className="flex items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};

export default PageHeader;
