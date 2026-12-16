import React from 'react';
import PropTypes from 'prop-types';
import { Search, FileSpreadsheet } from 'lucide-react';
import Select from '../../../../components/ui/Select';
import ActionDropdown from '../../../../components/ui/ActionDropdown';

/**
 * Filter toolbar untuk Rekap Pegawai Perjalanan Dinas
 */
const RekapPegawaiFilter = ({
  search,
  handleSearch,
  filters,
  setFilters,
  satkerOptions,
  yearOptions,
  exportLoading,
  handleExport
}) => {
  return (
    <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs">
      <div className="flex flex-col xl:flex-row items-stretch xl:items-end justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 flex-1">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
              Pencarian
            </label>
            <div className="relative">
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                size={16}
              />
              <input
                type="text"
                placeholder="Cari nama / NIP pegawai..."
                value={search}
                onChange={handleSearch}
                className="w-full h-10 pl-10 pr-4 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all placeholder:text-gray-400 shadow-2xs text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
              Satuan Kerja
            </label>
            <Select
              value={filters.satuan_kerja_kode}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  satuan_kerja_kode: e.target.value || ''
                }))
              }
              className="w-full h-10 text-sm rounded-xl"
            >
              <option value="">Semua Satuan Kerja</option>
              {satkerOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
              Tahun
            </label>
            <Select
              value={filters.tahun}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  tahun: e.target.value || ''
                }))
              }
              className="w-full h-10 text-sm rounded-xl"
            >
              <option value="">Semua Tahun</option>
              {yearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="shrink-0 pt-1 xl:pt-0">
          <ActionDropdown
            items={[
              {
                key: 'export',
                label: exportLoading ? 'Mengekspor Data...' : 'Export Data Excel',
                icon: <FileSpreadsheet size={16} className="text-amber-600" />,
                disabled: exportLoading,
                onClick: handleExport
              }
            ]}
          />
        </div>
      </div>
    </div>
  );
};

RekapPegawaiFilter.propTypes = {
  search: PropTypes.string.isRequired,
  handleSearch: PropTypes.func.isRequired,
  filters: PropTypes.object.isRequired,
  setFilters: PropTypes.func.isRequired,
  satkerOptions: PropTypes.array.isRequired,
  yearOptions: PropTypes.array.isRequired,
  exportLoading: PropTypes.bool.isRequired,
  handleExport: PropTypes.func.isRequired
};

export default RekapPegawaiFilter;
