import React from 'react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

export const Table = ({ className, ...props }) => {
  return (
    <table
      className={twMerge(clsx('w-full text-sm text-left', className))}
      {...props}
    />
  );
};

export const TableHead = ({ className, ...props }) => {
  return (
    <thead
      className={twMerge(
        clsx(
          'bg-gray-50 dark:bg-gray-800 text-text-muted uppercase text-xs border-b border-gray-100 dark:border-gray-700',
          className
        )
      )}
      {...props}
    />
  );
};

export const TableRow = ({ className, ...props }) => {
  return <tr className={twMerge(clsx(className))} {...props} />;
};

export const TableHeaderCell = ({ className, ...props }) => {
  return (
    <th
      className={twMerge(clsx('px-4 py-3 font-semibold tracking-wide', className))}
      {...props}
    />
  );
};

export const TableBody = ({ className, ...props }) => {
  return (
    <tbody
      className={twMerge(clsx('divide-y divide-gray-100 dark:divide-gray-700', className))}
      {...props}
    />
  );
};

export const TableCell = ({ className, ...props }) => {
  return (
    <td
      className={twMerge(clsx('px-4 py-3 align-top text-text-main dark:text-white', className))}
      {...props}
    />
  );
};

