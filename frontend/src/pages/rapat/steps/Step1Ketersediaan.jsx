import React from 'react';
import Button from '../../../components/ui/Button';
import Select from '../../../components/ui/Select';
import Input from '../../../components/ui/Input';
import { formatDateRange } from '../../../lib/dateUtils';

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

/**
 * Komponen Cek Ketersediaan Ruangan / Jadwal Rapat
 */
const Step1Ketersediaan = ({
  satkerId,
  availabilityMonth,
  setAvailabilityMonth,
  availabilityYear,
  setAvailabilityYear,
  availabilityResourceId,
  setAvailabilityResourceId,
  availabilityLoading,
  availabilityItems,
  resourceOptions,
  onRefresh,
}) => {
  return (
    <div className="rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/60 dark:bg-sky-900/10 p-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-gray-900 dark:text-white">Cek Ketersediaan</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            Lihat tanggal & waktu yang sudah di-booking sebelum memilih jadwal.
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={onRefresh}
          disabled={!satkerId || availabilityLoading}
          className="w-full md:w-auto"
        >
          {availabilityLoading ? 'Memuat...' : 'Refresh'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
        <div>
          <label className="block mb-1 text-xs font-medium">Bulan</label>
          <Select
            value={availabilityMonth}
            onChange={(e) => setAvailabilityMonth(e.target.value)}
          >
            {Array.from({ length: 12 }).map((_, idx) => {
              const m = idx + 1;
              return (
                <option key={m} value={String(m)}>
                  {NAMA_BULAN[idx]}
                </option>
              );
            })}
          </Select>
        </div>
        <div>
          <label className="block mb-1 text-xs font-medium">Tahun</label>
          <Input
            type="number"
            value={availabilityYear}
            onChange={(e) => setAvailabilityYear(e.target.value)}
            min="2020"
            max="2100"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block mb-1 text-xs font-medium">Ruangan (Opsional)</label>
          <Select
            value={availabilityResourceId}
            onChange={(e) => setAvailabilityResourceId(e.target.value)}
          >
            <option value="">Semua Ruangan</option>
            {resourceOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="mt-4">
        {availabilityItems.length === 0 ? (
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {availabilityLoading ? 'Memuat jadwal...' : 'Belum ada booking pada periode ini.'}
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="max-h-52 overflow-auto">
              <table className="w-full text-sm">
                <thead className="bg-white/80 dark:bg-gray-800 sticky top-0 border-b border-gray-200 dark:border-gray-700">
                  <tr className="text-left text-xs text-gray-500 dark:text-gray-400">
                    <th className="p-2">Tanggal</th>
                    <th className="p-2">Waktu</th>
                    <th className="p-2">Ruangan/Zoom</th>
                    <th className="p-2">Kegiatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                  {availabilityItems.map((item) => (
                    <tr key={item.id} className="text-xs">
                      <td className="p-2 font-medium">
                        {formatDateRange(item.tanggal, item.tanggal_selesai || item.tanggal)}
                      </td>
                      <td className="p-2 text-gray-600 dark:text-gray-300">
                        {String(item.waktu_mulai).slice(0, 5)} - {String(item.waktu_selesai).slice(0, 5)}
                      </td>
                      <td className="p-2 text-gray-600 dark:text-gray-300">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{[item.ruangan, item.zoom].filter(Boolean).join(' • ') || '-'}</span>
                          {item.jenis_rapat && (
                            <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                              {item.jenis_rapat}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-2 text-gray-700 dark:text-gray-200 truncate max-w-[200px]">
                        {item.nama_kegiatan}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Step1Ketersediaan;
