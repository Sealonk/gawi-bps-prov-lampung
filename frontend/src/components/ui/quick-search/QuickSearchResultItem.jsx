import React from 'react';
import PropTypes from 'prop-types';

/**
 * QuickSearchResultItem Component
 * Menampilkan baris opsi hasil pencarian pada QuickSearchModal
 */
const QuickSearchResultItem = ({ item, isSelected, onMouseEnter, onClick }) => {
    return (
        <div
            onMouseEnter={onMouseEnter}
            onClick={onClick}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg cursor-pointer transition-all ${
                isSelected
                    ? 'bg-primary/10 text-primary dark:bg-primary/20'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
        >
            <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                    isSelected
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                }`}
            >
                <span className="material-symbols-outlined text-[20px]">
                    {item.icon || 'arrow_forward'}
                </span>
            </div>

            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm truncate">
                        {item.title}
                    </span>
                    {item.badge && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                            {item.badge}
                        </span>
                    )}
                </div>
                {item.description && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                        {item.description}
                    </p>
                )}
            </div>

            <span className="text-[11px] font-medium text-gray-400 dark:text-gray-500 flex-shrink-0 px-2 py-0.5 rounded bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                {item.category}
            </span>
        </div>
    );
};

QuickSearchResultItem.propTypes = {
    item: PropTypes.object.isRequired,
    isSelected: PropTypes.bool.isRequired,
    onMouseEnter: PropTypes.func.isRequired,
    onClick: PropTypes.func.isRequired
};

export default QuickSearchResultItem;
