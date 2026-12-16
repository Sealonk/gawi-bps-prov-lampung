import React from 'react';
import { Search, Plus } from 'lucide-react';
import { checkRole } from '../../utils/roleHelper';
import { SUPERADMIN_ROLES } from '../../constants/roles';
import Button from './Button';
import Input from './Input';
import Select from './Select';
import ActionDropdown from './ActionDropdown';

const TableToolbar = ({ 
  search, 
  onSearchChange, 
  filterSatkerId, 
  onFilterSatkerChange, 
  satuanKerjaList, 
  user, 
  actions,
  actionDropdownItems,
  actionDropdownLabel = "Aksi Lainnya",
  onAdd,
  addButtonLabel = "Tambah",
  searchPlaceholder = "Cari...",
  extraFilters 
}) => {
  return (
    <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
      <div className="flex flex-col md:flex-row gap-4 flex-1 w-full">
        {/* Search Input */}
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
          <Input
            type="text"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Satker Filter */}
        {satuanKerjaList && (
          <div className="w-full md:w-64">
            <Select
              value={filterSatkerId}
              onChange={(e) => onFilterSatkerChange(e.target.value)}
              disabled={!checkRole(user, SUPERADMIN_ROLES)}
            >
              <option value="">Semua Satuan Kerja</option>
              {satuanKerjaList.map(s => (
                <option key={s.id ?? s.kode} value={s.kode ?? s.id}>[{s.kode}] {s.nama}</option>
              ))}
            </Select>
          </div>
        )}

        {/* Extra Filters */}
        {extraFilters}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-start lg:justify-end">
        {onAdd && (
          <Button onClick={onAdd} leftIcon={<Plus size={18} />}>
            {addButtonLabel}
          </Button>
        )}
        {actionDropdownItems && actionDropdownItems.length > 0 && (
          <ActionDropdown items={actionDropdownItems} label={actionDropdownLabel} />
        )}
        {actions}
      </div>
    </div>
  );
};

export default TableToolbar;
