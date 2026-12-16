import React from 'react';
import PropTypes from 'prop-types';
import { Search, Filter, FileSpreadsheet, X, Check } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Select from '../../../../components/ui/Select';
import ActionDropdown from '../../../../components/ui/ActionDropdown';
import { checkRole } from '../../../../utils/roleHelper';
import { ANY_ADMIN_ROLES } from '../../../../constants/roles';

const RESET_POK_FIELDS = {
  program: '',
  kegiatan: '',
  output: '',
  sub_output: '',
  komponen: '',
  sub_komponen: '',
  kode_akun: ''
};

/**
 * Filter toolbar & Modal Advanced Filter untuk Rekap Akun Perjalanan Dinas.
 */
const RekapAkunFilter = ({
  user,
  search,
  handleSearch,
  filters,
  setFilters,
  tempFilters,
  setTempFilters,
  satkerOptions,
  yearOptions,
  exportLoading,
  handleExport,
  isAdvancedOpen,
  setIsAdvancedOpen,
  handleOpenAdvanced,
  handleApplyAdvanced,
  pokData,
  programOptions,
  kegiatanOptions,
  outputOptions,
  subOutputOptions,
  komponenOptions,
  subKomponenOptions,
  akunOptions
}) => {
  const isAdvancedActive = Boolean(
    filters.program || filters.kegiatan || filters.output ||
    filters.sub_output || filters.komponen || filters.sub_komponen || filters.kode_akun
  );

  const handleResetAdvanced = () => {
    setFilters((prev) => ({ ...prev, ...RESET_POK_FIELDS }));
  };

  const pokCascadeFields = [
    {
      key: 'program', label: 'Program', placeholder: 'Semua Program',
      options: programOptions, disabled: pokData.length === 0,
      resetKeys: ['kegiatan', 'output', 'sub_output', 'komponen', 'sub_komponen', 'kode_akun']
    },
    {
      key: 'kegiatan', label: 'Kegiatan', placeholder: 'Semua Kegiatan',
      options: kegiatanOptions, disabled: !tempFilters.program,
      resetKeys: ['output', 'sub_output', 'komponen', 'sub_komponen', 'kode_akun']
    },
    {
      key: 'output', label: 'Output', placeholder: 'Semua Output',
      options: outputOptions, disabled: !tempFilters.kegiatan,
      resetKeys: ['sub_output', 'komponen', 'sub_komponen', 'kode_akun']
    },
    {
      key: 'sub_output', label: 'Sub Output', placeholder: 'Semua Sub Output',
      options: subOutputOptions, disabled: !tempFilters.output,
      resetKeys: ['komponen', 'sub_komponen', 'kode_akun']
    },
    {
      key: 'komponen', label: 'Komponen', placeholder: 'Semua Komponen',
      options: komponenOptions, disabled: !tempFilters.sub_output,
      resetKeys: ['sub_komponen', 'kode_akun']
    },
    {
      key: 'sub_komponen', label: 'Sub Komponen', placeholder: 'Semua Sub Komponen',
      options: subKomponenOptions, disabled: !tempFilters.komponen,
      resetKeys: ['kode_akun']
    },
    {
      key: 'kode_akun', label: 'Akun', placeholder: 'Semua Akun',
      options: akunOptions, disabled: !tempFilters.sub_komponen,
      resetKeys: [], fullWidth: true
    }
  ];

  const handleCascadeChange = (key, value, resetKeys) => {
    setTempFilters((prev) => {
      const next = { ...prev, [key]: value };
      resetKeys.forEach((rk) => { next[rk] = ''; });
      return next;
    });
  };

  return (
    <>
      <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs">
        <div className="flex flex-col xl:flex-row items-stretch xl:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 flex-1">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                Pencarian
              </label>
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                <input
                  type="text"
                  placeholder="Cari kode akun / satker..."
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
                onChange={(e) => setFilters((prev) => ({ ...prev, satuan_kerja_kode: e.target.value }))}
                disabled={!checkRole(user, ANY_ADMIN_ROLES)}
                className="w-full h-10 text-sm rounded-xl"
              >
                <option value="">Semua Satuan Kerja</option>
                {satkerOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                Tahun
              </label>
              <Select
                value={filters.tahun}
                onChange={(e) => setFilters((prev) => ({ ...prev, tahun: e.target.value }))}
                className="w-full h-10 text-sm rounded-xl"
              >
                <option value="">Semua Tahun</option>
                {yearOptions.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 pt-1 xl:pt-0">
            {isAdvancedActive && (
              <button
                type="button"
                onClick={handleResetAdvanced}
                className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition-colors shadow-2xs cursor-pointer"
                title="Klik untuk menghapus filter lanjutan"
              >
                <span>Filter Lanjutan Aktif</span>
                <span className="text-blue-500 hover:text-red-600 font-bold ml-1">×</span>
              </button>
            )}
            <ActionDropdown
              items={[
                {
                  key: 'advanced',
                  label: 'Advanced Search',
                  icon: <Filter size={16} className="text-blue-600" />,
                  onClick: handleOpenAdvanced
                },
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

      {/* Modal Filter Lanjutan POK */}
      <Modal
        isOpen={isAdvancedOpen}
        onClose={() => setIsAdvancedOpen(false)}
        title="Filter Lanjutan POK"
        className="max-w-4xl animate-modal-slide-up"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Satuan Kerja</label>
              <Select
                value={tempFilters.satuan_kerja_kode}
                onChange={(e) => setTempFilters((prev) => ({ ...prev, satuan_kerja_kode: e.target.value }))}
                disabled={!checkRole(user, ANY_ADMIN_ROLES)}
              >
                <option value="">Semua Satuan Kerja</option>
                {satkerOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Tahun</label>
              <Select
                value={tempFilters.tahun}
                onChange={(e) => setTempFilters((prev) => ({ ...prev, tahun: e.target.value }))}
              >
                <option value="">Semua Tahun</option>
                {yearOptions.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </Select>
            </div>

            {pokCascadeFields.map((field) => (
              <div key={field.key} className={field.fullWidth ? 'md:col-span-2' : ''}>
                <label className="block text-sm font-medium mb-1">{field.label}</label>
                <Select
                  value={tempFilters[field.key]}
                  onChange={(e) => handleCascadeChange(field.key, e.target.value, field.resetKeys)}
                  disabled={field.disabled}
                >
                  <option value="">{field.placeholder}</option>
                  {field.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </Select>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
            <Button variant="outline" leftIcon={<X size={16} />} onClick={() => setIsAdvancedOpen(false)}>
              Batal
            </Button>
            <Button leftIcon={<Check size={16} />} onClick={handleApplyAdvanced} className="bg-primary hover:bg-primary-dark text-white">
              Terapkan Filter
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

RekapAkunFilter.propTypes = {
  user: PropTypes.object,
  search: PropTypes.string.isRequired,
  handleSearch: PropTypes.func.isRequired,
  filters: PropTypes.object.isRequired,
  setFilters: PropTypes.func.isRequired,
  tempFilters: PropTypes.object.isRequired,
  setTempFilters: PropTypes.func.isRequired,
  satkerOptions: PropTypes.array.isRequired,
  yearOptions: PropTypes.array.isRequired,
  exportLoading: PropTypes.bool.isRequired,
  handleExport: PropTypes.func.isRequired,
  isAdvancedOpen: PropTypes.bool.isRequired,
  setIsAdvancedOpen: PropTypes.func.isRequired,
  handleOpenAdvanced: PropTypes.func.isRequired,
  handleApplyAdvanced: PropTypes.func.isRequired,
  pokData: PropTypes.array.isRequired,
  programOptions: PropTypes.array.isRequired,
  kegiatanOptions: PropTypes.array.isRequired,
  outputOptions: PropTypes.array.isRequired,
  subOutputOptions: PropTypes.array.isRequired,
  komponenOptions: PropTypes.array.isRequired,
  subKomponenOptions: PropTypes.array.isRequired,
  akunOptions: PropTypes.array.isRequired
};

export default RekapAkunFilter;
