import React, { useState } from 'react';
import PropTypes from 'prop-types';
import Button from '../../../../components/ui/Button';
import { ChevronUp, ChevronDown } from 'lucide-react';

/**
 * PermissionAccordion Component
 * Mengelompokkan checkbox permissions berdasarkan modul/fitur
 */
const PermissionAccordion = ({ title, permissions, selectedPermissions, onToggle }) => {
    const [isOpen, setIsOpen] = useState(false);
    const someSelected = permissions.some(p => selectedPermissions.includes(p.id));

    return (
        <div className="border-b border-gray-200 dark:border-gray-700 last:border-b-0">
            <Button
                type="button"
                intent="neutral"
                leftIcon={null}
                className="w-full px-4 justify-between bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                onClick={() => setIsOpen(!isOpen)}
            >
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-200 capitalize">
                        {title.replace(/\./g, ' ')}
                    </span>
                    {someSelected && (
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                            {permissions.filter(p => selectedPermissions.includes(p.id)).length} terpilih
                        </span>
                    )}
                </div>
                {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </Button>

            {isOpen && (
                <div className="p-4 bg-white dark:bg-gray-900 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {permissions.map((p) => (
                        <label key={p.id} className="flex items-start gap-2 cursor-pointer group select-none">
                            <input
                                type="checkbox"
                                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-gray-600 dark:bg-gray-700 mt-0.5 cursor-pointer"
                                checked={selectedPermissions.includes(p.id)}
                                onChange={() => onToggle(p.id)}
                            />
                            <span className="text-sm text-gray-600 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                                {p.name}
                            </span>
                        </label>
                    ))}
                </div>
            )}
        </div>
    );
};

PermissionAccordion.propTypes = {
    title: PropTypes.string.isRequired,
    permissions: PropTypes.array.isRequired,
    selectedPermissions: PropTypes.array.isRequired,
    onToggle: PropTypes.func.isRequired
};

export default PermissionAccordion;
