import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

const Pagination = ({ 
  currentPage, 
  totalPages, 
  totalItems, 
  itemsPerPage, 
  onPageChange,
  // Support passing pagination as an object
  pagination,
  // Support alternative prop names
  page,
  total,
  limit,
  className
}) => {
  // Determine actual values from multiple possible sources
  const activePage = Number(currentPage || page || pagination?.page || pagination?.currentPage || 1);
  const totalCount = Number(totalItems || total || pagination?.total || pagination?.totalItems || 0);
  const perPage = Number(itemsPerPage || limit || pagination?.limit || pagination?.itemsPerPage || 10);
  const lastPage = Number(totalPages || pagination?.lastPage || pagination?.totalPages || Math.ceil(totalCount / perPage) || 1);

  if (lastPage <= 0) return null;

  const startIndex = totalCount > 0 ? (activePage - 1) * perPage + 1 : 0;
  const endIndex = Math.min(activePage * perPage, totalCount);

  // Generate page numbers with standard ellipsis for better UX
  const getPageNumbers = () => {
    if (lastPage <= 7) {
      return Array.from({ length: lastPage }, (_, i) => i + 1);
    }

    if (activePage <= 4) {
      return [1, 2, 3, 4, 5, '...', lastPage];
    }

    if (activePage >= lastPage - 3) {
      return [1, '...', lastPage - 4, lastPage - 3, lastPage - 2, lastPage - 1, lastPage];
    }

    return [1, '...', activePage - 1, activePage, activePage + 1, '...', lastPage];
  };

  const pageItems = getPageNumbers();

  const baseBoxClass =
    'min-w-9 h-9 px-2 flex items-center justify-center rounded-lg text-sm font-medium transition-colors select-none focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1';

  return (
    <div className={twMerge(clsx('flex flex-col sm:flex-row items-center justify-between gap-4 mt-6', className))}>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Menampilkan <span className="font-medium text-gray-900 dark:text-white">{startIndex}</span> sampai{' '}
        <span className="font-medium text-gray-900 dark:text-white">{endIndex}</span> dari{' '}
        <span className="font-medium text-gray-900 dark:text-white">{totalCount}</span> data
      </p>

      <nav aria-label="Pagination Navigation" className="flex items-center gap-1 sm:gap-1.5">
        {/* Tombol Sebelumnya */}
        <button
          type="button"
          onClick={() => onPageChange(activePage - 1)}
          disabled={activePage <= 1}
          aria-label="Halaman sebelumnya"
          className={twMerge(
            baseBoxClass,
            'w-9 p-0 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white dark:disabled:hover:bg-gray-800'
          )}
        >
          <ChevronLeft size={18} />
        </button>

        {/* Nomor Halaman */}
        {pageItems.map((item, idx) => {
          if (item === '...') {
            return (
              <span
                key={`ellipsis-${idx}`}
                className="w-9 h-9 flex items-center justify-center text-sm font-semibold text-gray-400 dark:text-gray-500 select-none"
              >
                …
              </span>
            );
          }

          const pageNum = Number(item);
          const isActive = activePage === pageNum;

          return (
            <button
              key={`page-${pageNum}`}
              type="button"
              onClick={() => onPageChange(pageNum)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={`Halaman ${pageNum}`}
              className={twMerge(
                baseBoxClass,
                isActive
                  ? 'bg-primary text-white border border-primary shadow-xs font-semibold'
                  : 'border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white'
              )}
            >
              {pageNum}
            </button>
          );
        })}

        {/* Tombol Berikutnya */}
        <button
          type="button"
          onClick={() => onPageChange(activePage + 1)}
          disabled={activePage >= lastPage}
          aria-label="Halaman berikutnya"
          className={twMerge(
            baseBoxClass,
            'w-9 p-0 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white dark:disabled:hover:bg-gray-800'
          )}
        >
          <ChevronRight size={18} />
        </button>
      </nav>
    </div>
  );
};

export default Pagination;
