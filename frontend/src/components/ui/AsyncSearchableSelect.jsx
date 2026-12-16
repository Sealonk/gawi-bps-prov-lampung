import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Search, Loader2 } from 'lucide-react';

const AsyncSearchableSelect = ({ 
  loadOptions, 
  value, 
  onChange, 
  placeholder, 
  disabled, 
  labelKey = 'label', 
  valueKey = 'value',
  defaultOptions = [],
  initialLabel = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState(defaultOptions || []);
  const [loading, setLoading] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState(initialLabel);
  const debounceTimerRef = useRef(null);

  useEffect(() => {
    if (initialLabel) {
      setSelectedLabel(initialLabel);
    }
  }, [initialLabel]);

  useEffect(() => {
    if (!search && JSON.stringify(options) !== JSON.stringify(defaultOptions || [])) {
      setOptions(defaultOptions || []);
    }
  }, [defaultOptions, search, options]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.async-searchable-select-container')) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (searchTerm) => {
    setSearch(searchTerm);
    
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!searchTerm) {
        setOptions(defaultOptions || []);
        return;
    }

    setLoading(true);
    debounceTimerRef.current = setTimeout(async () => {
      try {
        const results = await loadOptions(searchTerm);
        setOptions(results || []);
      } catch (error) {
        console.error('Error fetching options:', error);
        setOptions([]);
      } finally {
        setLoading(false);
      }
    }, 500); // Debounce 500ms
  };

  return (
    <div className="relative async-searchable-select-container">
      <div 
        className={`w-full h-10 px-3 border rounded-lg flex justify-between items-center cursor-pointer transition-all ${
          disabled ? 'bg-gray-100 dark:bg-gray-700 cursor-not-allowed' : 'bg-white dark:bg-gray-800 hover:border-gray-400 dark:hover:border-gray-500'
        } ${isOpen ? 'ring-2 ring-primary border-transparent' : 'border-gray-300 dark:border-gray-600'}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span className={`text-sm truncate ${!value ? 'text-gray-400' : 'text-gray-900 dark:text-gray-200'}`}>
          {value ? (selectedLabel || 'Item terpilih') : placeholder}
        </span>
        <ChevronDown size={16} className="text-gray-500" />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-auto">
          <div className="p-2 sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
            <div className="relative">
              <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                className="w-full h-10 pl-8 pr-2 text-sm border border-gray-200 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-text-main dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-0"
                placeholder="Cari..."
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
              {loading && (
                 <Loader2 size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-primary animate-spin" />
              )}
            </div>
          </div>
          <div className="py-1">
            {options && options.length > 0 ? (
              options.map((option) => (
                <div
                  key={option[valueKey]}
                  className={`px-3 py-2 text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 ${
                    option[valueKey] === value ? 'bg-primary/10 text-primary' : 'text-gray-700 dark:text-gray-200'
                  }`}
                  onClick={() => {
                    onChange(option[valueKey], option);
                    setSelectedLabel(option[labelKey]);
                    setIsOpen(false);
                    setSearch('');
                  }}
                >
                  {option[labelKey]}
                </div>
              ))
            ) : (
              <div className="px-3 py-4 text-sm text-gray-500 text-center">
                Tidak ada data ditemukan
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AsyncSearchableSelect;
