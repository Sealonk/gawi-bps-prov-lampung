import React from 'react';
import PropTypes from 'prop-types';
import { Sparkles, Check } from 'lucide-react';
import { THEME_COLOR_OPTIONS } from '../../../contexts/ThemeContext';

/**
 * ThemeColorSelector Component
 * Grid pemilihan palet warna tema global
 */
const ThemeColorSelector = ({ colorTheme, currentColorConfig, onSelectColor }) => {
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Sparkles size={18} className="text-primary" />
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                        Pilihan Kombinasi Warna
                    </h2>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                    Tema aktif: <strong className="text-primary font-semibold">{currentColorConfig.name}</strong>
                </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {THEME_COLOR_OPTIONS.map((theme) => {
                    const isSelected = colorTheme === theme.id;

                    return (
                        <div
                            key={theme.id}
                            onClick={() => onSelectColor(theme.id, theme.name)}
                            className={`group relative p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer bg-white dark:bg-gray-800/90 hover:shadow-lg ${
                                isSelected
                                    ? 'border-primary ring-2 ring-primary/20 shadow-md transform -translate-y-0.5'
                                    : 'border-gray-200 dark:border-gray-700/80 hover:border-gray-300 dark:hover:border-gray-600'
                            }`}
                        >
                            <div
                                className="h-20 rounded-xl p-3 flex flex-col justify-between mb-3 shadow-inner relative overflow-hidden"
                                style={{
                                    background: `linear-gradient(135deg, ${theme.primaryColor} 0%, ${theme.hoverColor} 60%, ${theme.accentColor} 100%)`
                                }}
                            >
                                <div className="flex items-center justify-between text-white">
                                    <span className="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/25 backdrop-blur-sm">
                                        {theme.badge}
                                    </span>
                                    {isSelected ? (
                                        <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-gray-900 shadow">
                                            <Check size={12} className="stroke-[3]" />
                                            Aktif
                                        </span>
                                    ) : (
                                        <div className="size-5 rounded-full bg-white/20 group-hover:bg-white/40 flex items-center justify-center transition-colors">
                                            <Check size={12} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center gap-1.5 self-end">
                                    {theme.swatches.map((color, idx) => (
                                        <span
                                            key={idx}
                                            className="size-3.5 rounded-full border border-white/40 shadow-sm"
                                            style={{ backgroundColor: color }}
                                        />
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <h3 className="font-bold text-gray-900 dark:text-white text-base group-hover:text-primary transition-colors">
                                    {theme.name}
                                </h3>
                                <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 leading-relaxed">
                                    {theme.description}
                                </p>
                            </div>

                            <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700/60 flex items-center justify-between">
                                <span className="text-[11px] font-mono text-gray-400">
                                    {theme.primaryColor}
                                </span>
                                <span
                                    className={`text-xs font-semibold px-2.5 py-1 rounded-md transition-colors ${
                                        isSelected
                                            ? 'bg-primary text-white'
                                            : 'text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 group-hover:bg-primary/10 group-hover:text-primary'
                                    }`}
                                >
                                    {isSelected ? 'Terpilih' : 'Gunakan'}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

ThemeColorSelector.propTypes = {
    colorTheme: PropTypes.string.isRequired,
    currentColorConfig: PropTypes.object.isRequired,
    onSelectColor: PropTypes.func.isRequired
};

export default ThemeColorSelector;
