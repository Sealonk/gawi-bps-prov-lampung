import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search, X } from 'lucide-react';

/**
 * Komponen dropdown multi-pilihan dengan pencarian.
 * Menu dropdown dirender melalui React Portal (position: fixed) agar tidak
 * terpotong atau menimbulkan scrollbar ganda saat berada di dalam Modal.
 */
const MultiSelect = ({
  options,
  value = [],
  onChange,
  placeholder,
  disabled,
  labelKey = 'label',
  valueKey = 'value',
  onSearchChange
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [allOptions, setAllOptions] = useState([]);
  const [dropdownStyle, setDropdownStyle] = useState({});
  const containerRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setAllOptions((prev) => {
      const map = new Map();
      prev.forEach((o) => map.set(String(o[valueKey]), o));
      options.forEach((o) => map.set(String(o[valueKey]), o));
      return Array.from(map.values());
    });
  }, [options, valueKey]);

  const valueSet = new Set((value || []).map((v) => String(v)));
  const selectedOptions = allOptions.filter((opt) => valueSet.has(String(opt[valueKey])));

  const filteredOptions = options.filter(
    (opt) =>
      (!onSearchChange
        ? opt[labelKey].toLowerCase().includes(search.toLowerCase())
        : true) && !valueSet.has(String(opt[valueKey]))
  );

  const updateDropdownPosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(140, Math.min(240, openUpward ? spaceAbove : spaceBelow));

    setDropdownStyle({
      position: 'fixed',
      left: rect.left,
      width: rect.width,
      top: openUpward ? undefined : rect.bottom + 4,
      bottom: openUpward ? window.innerHeight - rect.top + 4 : undefined,
      maxHeight,
      zIndex: 9999,
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updateDropdownPosition();

    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    window.addEventListener('resize', updateDropdownPosition);
    window.addEventListener('scroll', updateDropdownPosition, true);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('resize', updateDropdownPosition);
      window.removeEventListener('scroll', updateDropdownPosition, true);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, updateDropdownPosition]);

  const handleRemove = (val, e) => {
    e.stopPropagation();
    onChange(value.filter((v) => String(v) !== String(val)));
  };

  const handleSelect = (val) => {
    onChange([...value, val]);
    setSearch('');
  };

  const handleSearchInputChange = (e) => {
    const term = e.target.value;
    setSearch(term);
    if (onSearchChange) {
      onSearchChange(term);
    }
  };

  const dropdownMenu = isOpen
    ? createPortal(
        <div
          ref={dropdownRef}
          style={dropdownStyle}
          className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl overflow-y-auto"
        >
          <div className="p-2 sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                className="w-full h-9 pl-8 pr-2 text-sm border border-gray-200 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-text-main dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-0"
                placeholder="Cari..."
                value={search}
                onChange={handleSearchInputChange}
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option) => (
              <div
                key={option[valueKey]}
                className="px-3 py-2 text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200"
                onClick={() => handleSelect(option[valueKey])}
              >
                {option[labelKey]}
              </div>
            ))
          ) : (
            <div className="px-3 py-2 text-sm text-gray-500 text-center">Tidak ada data</div>
          )}
        </div>,
        document.body
      )
    : null;

  return (
    <div className="relative" ref={containerRef}>
      <div
        className={`w-full min-h-10 h-auto py-1.5 px-3 border rounded-lg flex justify-between items-center cursor-pointer transition-all ${
          disabled
            ? 'bg-gray-100 dark:bg-gray-700 cursor-not-allowed'
            : 'bg-white dark:bg-gray-800 hover:border-gray-400 dark:hover:border-gray-500'
        } ${isOpen ? 'ring-2 ring-primary border-transparent' : 'border-gray-300 dark:border-gray-600'}`}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
      >
        <div className="flex flex-wrap gap-1.5 flex-1">
          {selectedOptions.length > 0 ? (
            selectedOptions.map((opt) => (
              <span
                key={opt[valueKey]}
                className="bg-primary/10 text-primary text-xs font-medium px-2 py-0.5 rounded flex items-center gap-1 transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                {opt[labelKey]}
                {!disabled && (
                  <X
                    size={12}
                    className="cursor-pointer hover:text-primary-dark"
                    onClick={(e) => handleRemove(opt[valueKey], e)}
                  />
                )}
              </span>
            ))
          ) : (
            <span className="text-gray-400 text-sm">{placeholder}</span>
          )}
        </div>
        <ChevronDown size={16} className={`text-gray-500 ml-2 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {dropdownMenu}
    </div>
  );
};

export default MultiSelect;
