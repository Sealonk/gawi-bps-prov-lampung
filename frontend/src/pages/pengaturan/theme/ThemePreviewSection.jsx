import React from 'react';
import PropTypes from 'prop-types';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import { Sliders, Check, Clock, Calendar } from 'lucide-react';

/**
 * ThemePreviewSection Component
 * Menampilkan live interactive preview elemen UI dengan tema aktif
 */
const ThemePreviewSection = ({ currentColorConfig }) => {
    return (
        <Card className="p-6 space-y-6 overflow-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-2">
                    <Sliders size={20} className="text-primary" />
                    <div>
                        <h2 className="text-base font-bold text-gray-900 dark:text-white">
                            Pratinjau Komponen Langsung (Live Preview)
                        </h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Berikut adalah gambaran bagaimana tombol, badge status, form, dan kartu statistik tampil dengan tema aktif.
                        </p>
                    </div>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                    Live Interactive
                </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Component 1: Action Buttons */}
                <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700/60 bg-gray-50/50 dark:bg-gray-900/40 space-y-3">
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                        Tombol Aksi (Buttons)
                    </span>
                    <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="primary" className="text-xs" leftIcon={<Check size={14} />}>
                            Simpan Perubahan
                        </Button>
                        <Button type="button" variant="outline" className="text-xs">
                            Batal
                        </Button>
                        <Button type="button" variant="secondary" className="text-xs">
                            Kembali
                        </Button>
                    </div>
                    <p className="text-[11px] text-gray-400 dark:text-gray-500">
                        Tombol utama otomatis mengikuti warna tema <strong className="text-primary">{currentColorConfig.name}</strong>.
                    </p>
                </div>

                {/* Component 2: Status Badges */}
                <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700/60 bg-gray-50/50 dark:bg-gray-900/40 space-y-3">
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                        Badge Status & Tag
                    </span>
                    <div className="flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/15 text-primary border border-primary/30">
                            <span className="size-1.5 rounded-full bg-primary" />
                            Aktif / Diproses
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                            <Check size={12} />
                            Selesai
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                            <Clock size={12} />
                            Menunggu
                        </span>
                    </div>
                    <p className="text-[11px] text-gray-400 dark:text-gray-500">
                        Badge status aktif terkoordinasi rapi dengan palet warna pilihan.
                    </p>
                </div>

                {/* Component 3: Stat Card */}
                <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700/60 bg-gray-50/50 dark:bg-gray-900/40 space-y-3">
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                        Statistik & Metrik
                    </span>
                    <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-between shadow-sm">
                        <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Total Rapat Bulan Ini</p>
                            <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">42 Rapat</p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-primary/15 text-primary">
                            <Calendar size={20} />
                        </div>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 h-2 rounded-full overflow-hidden">
                        <div className="bg-primary h-full rounded-full w-3/4 transition-all duration-500" />
                    </div>
                </div>
            </div>
        </Card>
    );
};

ThemePreviewSection.propTypes = {
    currentColorConfig: PropTypes.object.isRequired
};

export default ThemePreviewSection;
