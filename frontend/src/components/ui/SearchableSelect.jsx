import React, { useState, useEffect } from 'react';
import { ChevronDown, Search, Loader2 } from 'lucide-react';

const SearchableSelect = ({ options, value, onChange, placeholder, disabled, loading, labelKey = 'label', valueKey = 'value' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  
  const selectedOption = Array.isArray(options) ? options.find(opt => opt[valueKey] === value) : null;
  
  const filteredOptions = Array.isArray(options) ? options.filter(opt => {
    const label = opt[labelKey] ? String(opt[labelKey]) : '';
    return label.toLowerCase().includes(search.toLowerCase());
  }) : [];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.searchable-select-container')) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative searchable-select-container">
      <div 
        className={`w-full h-10 px-3 border rounded-lg flex justify-between items-center cursor-pointer transition-all ${
          disabled ? 'bg-gray-100 dark:bg-gray-700 cursor-not-allowed' : 'bg-white dark:bg-gray-800 hover:border-gray-400 dark:hover:border-gray-500'
        } ${isOpen ? 'ring-2 ring-primary border-transparent' : 'border-gray-300 dark:border-gray-600'}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span className={`text-sm truncate ${!selectedOption ? 'text-gray-400' : 'text-gray-900 dark:text-gray-200'}`}>
          {selectedOption ? selectedOption[labelKey] : placeholder}
        </span>
        <div className="flex items-center gap-2">
          {loading && <Loader2 size={16} className="text-gray-400 animate-spin" />}
          <ChevronDown size={16} className="text-gray-500" />
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-auto">
          {loading ? (
            <div className="px-3 py-6 text-sm text-gray-500 text-center flex flex-col items-center gap-2">
              <Loader2 size={24} className="text-primary animate-spin" />
              <span>Memuat data...</span>
            </div>
          ) : (
            <>
              <div className="p-2 sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
                <div className="relative">
                  <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    className="w-full h-10 pl-8 pr-2 text-sm border border-gray-200 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-text-main dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-0"
                    placeholder="Cari..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </div>
              {filteredOptions.length > 0 ? (
                filteredOptions.map((option) => (
                  <div
                    key={option[valueKey]}
                    className={`px-3 py-2 text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 ${
                      option[valueKey] === value ? 'bg-blue-50 text-primary dark:bg-blue-900/20' : 'text-gray-700 dark:text-gray-200'
                    }`}
                    onClick={() => {
                      onChange(option[valueKey]);
                      setIsOpen(false);
                      setSearch('');
                    }}
                  >
                    {option[labelKey]}
                  </div>
                ))
              ) : (
                <div className="px-3 py-2 text-sm text-gray-500 text-center">Tidak ada data</div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchableSelect;
