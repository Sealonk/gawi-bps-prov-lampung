import React from 'react';
import { Layers, CheckCircle2, UserX, Plane, FileText, Users, CalendarCheck } from 'lucide-react';

/**
 * Baris pill statistik & filter cepat pada halaman Aktivitas Pegawai.
 * Memudahkan pemantauan jumlah pegawai dengan aktivitas, tanpa aktivitas, maupun per jenis.
 */
const AktivitasStatsTabs = ({ summary, activeFilter, onChange }) => {
    const s = summary || {};
    const tabs = [
        {
            key: 'all',
            label: 'Semua',
            count: s.total ?? 0,
            icon: <Layers size={14} />,
            activeClass: 'bg-emerald-600 text-white shadow-xs',
            inactiveClass:
                'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700',
            badgeActiveClass: 'bg-white/20 text-white',
            badgeInactiveClass: 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300',
        },
        {
            key: 'ada_aktivitas',
            label: 'Ada Aktivitas',
            count: s.ada_aktivitas ?? 0,
            icon: <CheckCircle2 size={14} />,
            activeClass: 'bg-teal-600 text-white shadow-xs',
            inactiveClass:
                'text-gray-600 dark:text-gray-300 hover:bg-teal-50 dark:hover:bg-teal-900/20 border border-gray-200 dark:border-gray-700',
            badgeActiveClass: 'bg-white/20 text-white',
            badgeInactiveClass: 'bg-teal-50 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
        },
        {
            key: 'tanpa_aktivitas',
            label: 'Tanpa Aktivitas',
            count: s.tanpa_aktivitas ?? 0,
            icon: <UserX size={14} />,
            activeClass: 'bg-rose-600 text-white shadow-xs',
            inactiveClass:
                'text-gray-600 dark:text-gray-300 hover:bg-rose-50 dark:hover:bg-rose-900/20 border border-gray-200 dark:border-gray-700',
            badgeActiveClass: 'bg-white/20 text-white',
            badgeInactiveClass: 'bg-rose-50 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
        },
        {
            key: 'perjalanan_dinas',
            label: 'Perjalanan Dinas',
            count: s.perjalanan_dinas ?? 0,
            icon: <Plane size={14} />,
            activeClass: 'bg-blue-600 text-white shadow-xs',
            inactiveClass:
                'text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-gray-200 dark:border-gray-700',
            badgeActiveClass: 'bg-white/20 text-white',
            badgeInactiveClass: 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
        },
        {
            key: 'penugasan',
            label: 'Penugasan',
            count: s.penugasan ?? 0,
            icon: <FileText size={14} />,
            activeClass: 'bg-violet-600 text-white shadow-xs',
            inactiveClass:
                'text-gray-600 dark:text-gray-300 hover:bg-violet-50 dark:hover:bg-violet-900/20 border border-gray-200 dark:border-gray-700',
            badgeActiveClass: 'bg-white/20 text-white',
            badgeInactiveClass: 'bg-violet-50 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
        },
        {
            key: 'rapat',
            label: 'Rapat',
            count: s.rapat ?? 0,
            icon: <Users size={14} />,
            activeClass: 'bg-amber-600 text-white shadow-xs',
            inactiveClass:
                'text-gray-600 dark:text-gray-300 hover:bg-amber-50 dark:hover:bg-amber-900/20 border border-gray-200 dark:border-gray-700',
            badgeActiveClass: 'bg-white/20 text-white',
            badgeInactiveClass: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
        },
        {
            key: 'kegiatan',
            label: 'Kegiatan',
            count: s.kegiatan ?? 0,
            icon: <CalendarCheck size={14} />,
            activeClass: 'bg-indigo-600 text-white shadow-xs',
            inactiveClass:
                'text-gray-600 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 border border-gray-200 dark:border-gray-700',
            badgeActiveClass: 'bg-white/20 text-white',
            badgeInactiveClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
        },
    ];

    return (
        <div className="flex flex-wrap items-center gap-2 pb-4 mb-4 border-b border-gray-100 dark:border-gray-700/70">
            {tabs.map((tab) => {
                const isActive = (activeFilter || 'all') === tab.key;
                return (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => onChange(tab.key)}
                        className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                            isActive ? tab.activeClass : tab.inactiveClass
                        }`}
                    >
                        <span className="shrink-0">{tab.icon}</span>
                        <span>{tab.label}</span>
                        <span
                            className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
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

export default AktivitasStatsTabs;
