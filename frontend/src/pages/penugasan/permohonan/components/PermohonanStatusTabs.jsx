import React from 'react';
import { Layers, Pencil, Clock, Star, AlertCircle, FileCheck } from 'lucide-react';

export const PermohonanStatusTabs = ({
  filterStatus,
  onSelectStatus,
  summary
}) => {
  const tabs = [
    {
      key: '',
      label: 'Semua',
      count: summary.total,
      icon: <Layers size={14} />,
      activeClass: 'bg-primary text-white shadow-xs',
      inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700',
      badgeActiveClass: 'bg-white/20 text-white',
      badgeInactiveClass: 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
    },
    {
      key: 'draft',
      label: 'Draft',
      count: summary.draft,
      icon: <Pencil size={14} />,
      activeClass: 'bg-slate-700 text-white dark:bg-slate-600 shadow-xs',
      inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-gray-200 dark:border-gray-700',
      badgeActiveClass: 'bg-white/20 text-white',
      badgeInactiveClass: 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
    },
    {
      key: 'submit',
      label: 'Menunggu Verifikasi',
      count: summary.submit,
      icon: <Clock size={14} />,
      activeClass: 'bg-blue-600 text-white shadow-xs',
      inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-gray-200 dark:border-gray-700',
      badgeActiveClass: 'bg-white/20 text-white',
      badgeInactiveClass: 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
    },
    {
      key: 'approve',
      label: 'Disetujui',
      count: summary.approve,
      icon: <Star size={14} />,
      activeClass: 'bg-emerald-600 text-white shadow-xs',
      inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 border border-gray-200 dark:border-gray-700',
      badgeActiveClass: 'bg-white/20 text-white',
      badgeInactiveClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
    },
    {
      key: 'reject',
      label: 'Ditolak',
      count: summary.reject,
      icon: <AlertCircle size={14} />,
      activeClass: 'bg-rose-600 text-white shadow-xs',
      inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 border border-gray-200 dark:border-gray-700',
      badgeActiveClass: 'bg-white/20 text-white',
      badgeInactiveClass: 'bg-rose-50 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
    },
    {
      key: 'created',
      label: 'Selesai (Surat Terbit)',
      count: summary.created,
      icon: <FileCheck size={14} />,
      activeClass: 'bg-purple-600 text-white shadow-xs',
      inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 border border-gray-200 dark:border-gray-700',
      badgeActiveClass: 'bg-white/20 text-white',
      badgeInactiveClass: 'bg-purple-50 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
    }
  ];

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-5 border-b border-gray-100 dark:border-gray-800 scrollbar-none">
      {tabs.map((tab) => {
        const isActive = filterStatus === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onSelectStatus(tab.key)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all shrink-0 cursor-pointer ${
              isActive ? tab.activeClass : tab.inactiveClass
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                isActive ? tab.badgeActiveClass : tab.badgeInactiveClass
              }`}
            >
              {tab.count || 0}
            </span>
          </button>
        );
      })}
    </div>
  );
};
