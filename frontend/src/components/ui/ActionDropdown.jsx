import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

const ActionDropdown = ({
  label = 'Aksi Lainnya',
  items = [],
  icon = null,
  className,
  buttonClassName,
  menuClassName,
  align = 'right'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const validItems = Array.isArray(items) ? items.filter(Boolean) : [];
  if (validItems.length === 0) return null;

  return (
    <div ref={containerRef} className={twMerge('relative inline-block text-left', className)}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        className={twMerge(
          clsx(
            'h-10 px-3.5 inline-flex items-center justify-center gap-2 rounded-lg font-medium text-sm transition-colors select-none focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1',
            'border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/80 shadow-xs cursor-pointer',
            buttonClassName
          )
        )}
      >
        {icon}
        <span>{label}</span>
        <ChevronDown
          size={16}
          className={clsx('text-gray-500 dark:text-gray-400 transition-transform duration-200 shrink-0', isOpen && 'rotate-180')}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-orientation="vertical"
          className={twMerge(
            clsx(
              'absolute mt-1.5 w-56 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg py-1.5 z-40 focus:outline-none animate-in fade-in zoom-in-95 duration-100',
              align === 'right' ? 'right-0' : 'left-0',
              menuClassName
            )
          )}
        >
          {validItems.map((item, index) => {
            if (item.divider) {
              return (
                <div
                  key={`divider-${index}`}
                  className="my-1 border-t border-gray-100 dark:border-gray-700/80"
                />
              );
            }

            const itemContent = (
              <>
                {item.icon && (
                  <span className={clsx('shrink-0 text-gray-500 dark:text-gray-400 group-hover:text-current', item.iconClassName)}>
                    {item.icon}
                  </span>
                )}
                <span className="truncate flex-1">{item.label}</span>
              </>
            );

            // Jika item bertindak sebagai file uploader
            if (item.isFileUpload) {
              return (
                <label
                  key={item.key || `item-${index}`}
                  className={clsx(
                    'group relative w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-left font-medium transition-colors cursor-pointer select-none',
                    item.disabled
                      ? 'opacity-50 cursor-not-allowed pointer-events-none'
                      : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700/70 hover:text-gray-900 dark:hover:text-white',
                    item.className
                  )}
                >
                  <input
                    type="file"
                    accept={item.fileAccept || '.xlsx, .xls'}
                    onChange={(e) => {
                      setIsOpen(false);
                      if (item.onFileChange) item.onFileChange(e);
                    }}
                    className="sr-only"
                    disabled={item.disabled}
                  />
                  {itemContent}
                </label>
              );
            }

            return (
              <button
                key={item.key || `item-${index}`}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={(e) => {
                  setIsOpen(false);
                  if (item.onClick) item.onClick(e);
                }}
                className={clsx(
                  'group w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-left font-medium transition-colors select-none cursor-pointer',
                  item.disabled
                    ? 'opacity-50 cursor-not-allowed'
                    : item.danger
                    ? 'text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20'
                    : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700/70 hover:text-gray-900 dark:hover:text-white',
                  item.className
                )}
              >
                {itemContent}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ActionDropdown;
