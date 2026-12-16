import React from 'react';
import PropTypes from 'prop-types';
import Card from '../../../components/ui/Card';
import { Sun, Moon, Monitor, Layers, Check } from 'lucide-react';
import { THEME_MODE_OPTIONS, SIDEBAR_STYLE_OPTIONS } from '../../../contexts/ThemeContext';

/**
 * ThemeModeSelector Component
 * Pengaturan mode pencahayaan (light/dark/auto) dan varian warna sidebar
 */
const ThemeModeSelector = ({
    mode,
    sidebarStyle,
    currentColorConfig,
    onSelectMode,
    onSelectSidebar
}) => {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Section: Mode Tampilan */}
            <Card className="p-6 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
                    <Sun size={20} className="text-amber-500" />
                    <div>
                        <h2 className="text-base font-bold text-gray-900 dark:text-white">
                            Mode Pencahayaan
                        </h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Pilih mode pencahayaan untuk area konten utama aplikasi.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {THEME_MODE_OPTIONS.map((item) => {
                        const isSelected = mode === item.id;
                        const IconComponent =
                            item.id === 'light' ? Sun : item.id === 'dark' ? Moon : Monitor;

                        return (
                            <div
                                key={item.id}
                                onClick={() => onSelectMode(item.id, item.name)}
                                className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                                    isSelected
                                        ? 'border-primary ring-2 ring-primary/20 bg-primary/5 dark:bg-primary/10 shadow-sm'
                                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-white dark:bg-gray-800'
                                }`}
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <div
                                            className={`p-2 rounded-lg ${
                                                isSelected
                                                    ? 'bg-primary text-white'
                                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                                            }`}
                                        >
                                            <IconComponent size={18} />
                                        </div>
                                        {isSelected && (
                                            <div className="size-5 rounded-full bg-primary text-white flex items-center justify-center">
                                                <Check size={12} className="stroke-[3]" />
                                            </div>
                                        )}
                                    </div>
                                    <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
                                        {item.name}
                                    </h3>
                                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                                        {item.desc}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </Card>

            {/* Section: Gaya Sidebar */}
            <Card className="p-6 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
                    <Layers size={20} className="text-primary" />
                    <div>
                        <h2 className="text-base font-bold text-gray-900 dark:text-white">
                            Gaya Sidebar Gelap
                        </h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Sidebar GAWI dibuat gelap secara default. Anda dapat memilih nuansa gelap favorit.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {SIDEBAR_STYLE_OPTIONS.map((style) => {
                        const isSelected = sidebarStyle === style.id;

                        return (
                            <div
                                key={style.id}
                                onClick={() => onSelectSidebar(style.id, style.name)}
                                className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                                    isSelected
                                        ? 'border-primary ring-2 ring-primary/20 bg-primary/5 dark:bg-primary/10 shadow-sm'
                                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-white dark:bg-gray-800'
                                }`}
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <div
                                            className="size-8 rounded-lg shadow-inner border border-white/20 flex items-center justify-center"
                                            style={{ backgroundColor: style.bg }}
                                        >
                                            <span
                                                className="size-2.5 rounded-full"
                                                style={{ backgroundColor: currentColorConfig.primaryColor }}
                                            />
                                        </div>
                                        {isSelected && (
                                            <div className="size-5 rounded-full bg-primary text-white flex items-center justify-center">
                                                <Check size={12} className="stroke-[3]" />
                                            </div>
                                        )}
                                    </div>
                                    <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
                                        {style.name}
                                    </h3>
                                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                                        {style.desc}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </Card>
        </div>
    );
};

ThemeModeSelector.propTypes = {
    mode: PropTypes.string.isRequired,
    sidebarStyle: PropTypes.string.isRequired,
    currentColorConfig: PropTypes.object.isRequired,
    onSelectMode: PropTypes.func.isRequired,
    onSelectSidebar: PropTypes.func.isRequired
};

export default ThemeModeSelector;
