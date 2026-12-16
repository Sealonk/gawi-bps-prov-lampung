import React from 'react';

const VARIANT_STYLES = {
  emerald: {
    active: 'bg-emerald-600 text-white shadow-xs',
    inactive:
      'text-gray-600 dark:text-gray-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 border border-gray-200 dark:border-gray-700',
    badgeInactive: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  teal: {
    active: 'bg-teal-600 text-white shadow-xs',
    inactive:
      'text-gray-600 dark:text-gray-300 hover:bg-teal-50 dark:hover:bg-teal-900/20 border border-gray-200 dark:border-gray-700',
    badgeInactive: 'bg-teal-50 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
  },
  blue: {
    active: 'bg-blue-600 text-white shadow-xs',
    inactive:
      'text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-gray-200 dark:border-gray-700',
    badgeInactive: 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  },
  indigo: {
    active: 'bg-indigo-600 text-white shadow-xs',
    inactive:
      'text-gray-600 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 border border-gray-200 dark:border-gray-700',
    badgeInactive: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
  },
  violet: {
    active: 'bg-violet-600 text-white shadow-xs',
    inactive:
      'text-gray-600 dark:text-gray-300 hover:bg-violet-50 dark:hover:bg-violet-900/20 border border-gray-200 dark:border-gray-700',
    badgeInactive: 'bg-violet-50 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
  },
  amber: {
    active: 'bg-amber-600 text-white shadow-xs',
    inactive:
      'text-gray-600 dark:text-gray-300 hover:bg-amber-50 dark:hover:bg-amber-900/20 border border-gray-200 dark:border-gray-700',
    badgeInactive: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  rose: {
    active: 'bg-rose-600 text-white shadow-xs',
    inactive:
      'text-gray-600 dark:text-gray-300 hover:bg-rose-50 dark:hover:bg-rose-900/20 border border-gray-200 dark:border-gray-700',
    badgeInactive: 'bg-rose-50 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  },
  slate: {
    active: 'bg-slate-700 text-white dark:bg-slate-600 shadow-xs',
    inactive:
      'text-gray-600 dark:text-gray-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-gray-200 dark:border-gray-700',
    badgeInactive: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  },
};

/**
 * Komponen standar baris pill statistik & filter cepat di atas toolbar tabel.
 *
 * @param {Object} props
 * @param {Array<{key: string, label: string, count?: number, icon?: React.ReactNode, variant?: string}>} props.items
 * @param {string} props.activeKey - Kunci tab yang sedang aktif
 * @param {(key: string) => void} props.onChange - Handler perubahan tab (opsional untuk pill info murni)
 * @param {string} props.className - Kelas CSS tambahan
 */
const SummaryPillTabs = ({ items = [], activeKey, onChange, className = '' }) => {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <div
      className={`flex flex-wrap items-center gap-2 pb-4 mb-4 border-b border-gray-100 dark:border-gray-700/70 ${className}`}
    >
      {items.map((tab) => {
        const style = VARIANT_STYLES[tab.variant] || VARIANT_STYLES.slate;
        const isActive = activeKey === tab.key;
        const clickable = typeof onChange === 'function' && !tab.readOnly;
        return (
          <button
            key={tab.key}
            type="button"
            disabled={!clickable}
            onClick={() => clickable && onChange(tab.key)}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 ${
              clickable ? 'cursor-pointer' : 'cursor-default'
            } ${isActive ? style.active : style.inactive}`}
          >
            {tab.icon && <span className="shrink-0">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count !== null && (
              <span
                className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  isActive ? 'bg-white/20 text-white' : style.badgeInactive
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default SummaryPillTabs;
