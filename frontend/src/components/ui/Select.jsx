import React from 'react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

const Select = ({ className, children, ...props }) => {
  const baseStyles =
    'w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm text-text-main dark:text-white focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-0 disabled:bg-gray-100 dark:disabled:bg-gray-700 disabled:cursor-not-allowed';

  return (
    <select
      className={twMerge(clsx(baseStyles, className))}
      {...props}
    >
      {children}
    </select>
  );
};

export default Select;

