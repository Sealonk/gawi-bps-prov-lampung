import React from "react";
import { Layers, Coins, FileText, FileCheck, Clock } from "lucide-react";

/**
 * SuratTugasStatusTabs Component
 * 
 * Segmented status pills untuk filter cepat berdasarkan ketersediaan anggaran & status E-TTD.
 */
const SuratTugasStatusTabs = ({ activeTab, onTabChange, summary = {} }) => {
  const tabs = [
    {
      key: "",
      label: "Semua",
      count: summary.total || 0,
      icon: <Layers size={14} />,
      activeClass: "bg-primary text-white shadow-xs",
      inactiveClass: "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700",
      badgeActiveClass: "bg-white/20 text-white",
      badgeInactiveClass: "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300",
    },
    {
      key: "ada_anggaran",
      label: "Ada Anggaran",
      count: summary.ada_anggaran || 0,
      icon: <Coins size={14} />,
      activeClass: "bg-emerald-600 text-white shadow-xs",
      inactiveClass: "text-gray-600 dark:text-gray-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 border border-gray-200 dark:border-gray-700",
      badgeActiveClass: "bg-white/20 text-white",
      badgeInactiveClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    },
    {
      key: "tanpa_anggaran",
      label: "Tanpa Anggaran",
      count: summary.tanpa_anggaran || 0,
      icon: <FileText size={14} />,
      activeClass: "bg-slate-700 text-white dark:bg-slate-600 shadow-xs",
      inactiveClass: "text-gray-600 dark:text-gray-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-gray-200 dark:border-gray-700",
      badgeActiveClass: "bg-white/20 text-white",
      badgeInactiveClass: "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300",
    },
    {
      key: "ada_file",
      label: "Sudah E-TTD",
      count: summary.ada_file || 0,
      icon: <FileCheck size={14} />,
      activeClass: "bg-blue-600 text-white shadow-xs",
      inactiveClass: "text-gray-600 dark:text-gray-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-gray-200 dark:border-gray-700",
      badgeActiveClass: "bg-white/20 text-white",
      badgeInactiveClass: "bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    },
    {
      key: "belum_file",
      label: "Belum E-TTD",
      count: summary.belum_file || 0,
      icon: <Clock size={14} />,
      activeClass: "bg-amber-600 text-white shadow-xs",
      inactiveClass: "text-gray-600 dark:text-gray-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 border border-gray-200 dark:border-gray-700",
      badgeActiveClass: "bg-white/20 text-white",
      badgeInactiveClass: "bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    },
  ];

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-4 border-b border-gray-100 dark:border-gray-800 scrollbar-none">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key || "all"}
            type="button"
            onClick={() => onTabChange(tab.key)}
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

export default SuratTugasStatusTabs;
