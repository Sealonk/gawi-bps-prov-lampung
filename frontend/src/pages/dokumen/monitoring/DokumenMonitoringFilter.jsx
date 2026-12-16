import React from 'react';
import PropTypes from 'prop-types';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';
import ActionDropdown from '../../../components/ui/ActionDropdown';
import { FileSpreadsheet, RefreshCw, Search } from 'lucide-react';
import { MONTHS } from './monitoringConstants';
import { showAlert } from '../../../lib/sweetalert';

/**
 * DokumenMonitoringFilter Component
 * Panel filter satuan kerja, tahun, dan bulan dokumen
 */
const DokumenMonitoringFilter = ({
  filterSatker,
  setFilterSatker,
  satuanKerjaList,
  filterTahun,
  setFilterTahun,
  yearOptions,
  filterBulan,
  setFilterBulan,
  onFetch
}) => {
  const handleGenerateLaporan = () => {
    showAlert.info({ title: 'Informasi', description: 'Fitur ini sedang dalam proses pengembangan.' });
  };

  return (
    <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs">
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
              Satuan Kerja
            </label>
            <Select
              value={filterSatker}
              onChange={(e) => setFilterSatker(e.target.value)}
              className="w-full h-10 text-sm rounded-xl"
            >
              <option value="">Semua Satuan Kerja</option>
              {satuanKerjaList.map((satker) => (
                <option key={satker.kode} value={satker.kode}>[{satker.kode}] {satker.nama}</option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
              Tahun
            </label>
            <Select
              value={filterTahun}
              onChange={(e) => setFilterTahun(parseInt(e.target.value, 10))}
              className="w-full h-10 text-sm rounded-xl"
            >
              {yearOptions.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
              Bulan
            </label>
            <Select
              value={filterBulan}
              onChange={(e) => setFilterBulan(e.target.value)}
              className="w-full h-10 text-sm rounded-xl"
            >
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={onFetch}
            className="h-10 px-5 text-sm rounded-xl"
            leftIcon={<Search size={16} />}
          >
            Tampilkan
          </Button>
          <ActionDropdown
            label="Aksi"
            items={[
              {
                key: 'generate',
                label: 'Generate Laporan',
                icon: <FileSpreadsheet size={16} className="text-emerald-600" />,
                onClick: handleGenerateLaporan
              },
              {
                key: 'refresh',
                label: 'Segarkan Data',
                icon: <RefreshCw size={16} className="text-blue-600" />,
                onClick: onFetch
              }
            ]}
          />
        </div>
      </div>
    </div>
  );
};

DokumenMonitoringFilter.propTypes = {
  filterSatker: PropTypes.string.isRequired,
  setFilterSatker: PropTypes.func.isRequired,
  satuanKerjaList: PropTypes.array.isRequired,
  filterTahun: PropTypes.number.isRequired,
  setFilterTahun: PropTypes.func.isRequired,
  yearOptions: PropTypes.array.isRequired,
  filterBulan: PropTypes.string.isRequired,
  setFilterBulan: PropTypes.func.isRequired,
  onFetch: PropTypes.func.isRequired
};

export default DokumenMonitoringFilter;
