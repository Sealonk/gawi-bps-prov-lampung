import React from 'react';
import { Layers, Clock, ShieldCheck, AlertCircle, FileCheck } from 'lucide-react';

/**
 * LaporanStatusTabs Component
 * 
 * Baris tombol tab untuk memfilter status laporan perjalanan dinas.
 */
const LaporanStatusTabs = ({ filterStatus, onSelectStatus, summary = {} }) => {
  const tabs = [
    {
      key: '',
      label: 'Semua Laporan',
      count: summary.all || 0,
      icon: <Layers size={14} />,
      activeClass: 'bg-primary text-white shadow-xs',
      inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700',
      badgeActiveClass: 'bg-white/20 text-white',
      badgeInactiveClass: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
    },
    {
      key: 'submit',
      label: 'Diajukan',
      count: summary.submit || 0,
      icon: <Clock size={14} />,
      activeClass: 'bg-blue-600 text-white shadow-xs',
      inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-gray-200 dark:border-gray-700',
      badgeActiveClass: 'bg-white/20 text-white',
      badgeInactiveClass: 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
    },
    {
      key: 'approve',
      label: 'Disetujui',
      count: summary.approve || 0,
      icon: <ShieldCheck size={14} />,
      activeClass: 'bg-emerald-600 text-white shadow-xs',
      inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 border border-gray-200 dark:border-gray-700',
      badgeActiveClass: 'bg-white/20 text-white',
      badgeInactiveClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
    },
    {
      key: 'reject',
      label: 'Perlu Revisi',
      count: summary.reject || 0,
      icon: <AlertCircle size={14} />,
      activeClass: 'bg-red-600 text-white shadow-xs',
      inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 border border-gray-200 dark:border-gray-700',
      badgeActiveClass: 'bg-white/20 text-white',
      badgeInactiveClass: 'bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300'
    },
    {
      key: 'finish',
      label: 'Selesai',
      count: summary.finish || 0,
      icon: <FileCheck size={14} />,
      activeClass: 'bg-indigo-600 text-white shadow-xs',
      inactiveClass: 'text-gray-600 dark:text-gray-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 border border-gray-200 dark:border-gray-700',
      badgeActiveClass: 'bg-white/20 text-white',
      badgeInactiveClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
    }
  ];

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
      {tabs.map((tab) => {
        const isActive = filterStatus === tab.key;
        return (
          <button
            key={tab.key || 'all'}
            type="button"
            onClick={() => onSelectStatus(tab.key)}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              isActive ? tab.activeClass : tab.inactiveClass
            }`}
          >
            <span className="shrink-0">{tab.icon}</span>
            <span className="font-semibold">{tab.label}</span>
            <span
              className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold ${
                isActive ? tab.badgeActiveClass : tab.badgeInactiveClass
              }`}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default LaporanStatusTabs;
