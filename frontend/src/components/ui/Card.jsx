import React from 'react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

const Card = ({ children, className }) => {
  return (
    <div className={twMerge(clsx("bg-surface-light dark:bg-surface-dark rounded-xl shadow-sm border border-border-light dark:border-border-dark p-6", className))}>
      {children}
    </div>
  );
};

export default Card;
