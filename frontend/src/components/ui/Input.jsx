import React from 'react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

const Input = ({ className, leftIcon = null, ...props }) => {
  const baseStyles =
    'w-full h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm text-text-main dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-0 disabled:bg-gray-100 dark:disabled:bg-gray-700 disabled:cursor-not-allowed';

  if (!leftIcon) {
    return <input className={twMerge(clsx(baseStyles, className))} {...props} />;
  }

  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-gray-400 dark:text-gray-500">
        {leftIcon}
      </span>
      <input className={twMerge(clsx(baseStyles, 'pl-9', className))} {...props} />
    </div>
  );
};

export default Input;

