import React from 'react';
import PropTypes from 'prop-types';
import PdfIcon from '../../../../components/ui/PdfIcon';
import { formatCurrencyID } from '../../../../lib/dateUtils';

/**
 * Komponen sub-tampilan Tabel Rincian Biaya Laporan Perjalanan Dinas
 */
const LaporanRincianBiayaTable = ({ rincianBiaya }) => {
  const totalBiaya = rincianBiaya.reduce(
    (sum, item) => sum + (item.total || 0),
    0
  );

  return (
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Rincian Biaya</h3>
      <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
        {rincianBiaya.length === 0 ? (
          <div className="px-4 py-3 text-sm text-gray-500">
            Belum ada rincian biaya.
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800 text-sm text-gray-600 dark:text-gray-300">
              <tr>
                <th className="w-12 px-3 py-2 text-left font-semibold">No</th>
                <th className="px-3 py-2 text-left font-semibold">Pelaksana</th>
                <th className="px-3 py-2 text-left font-semibold">Jenis Biaya</th>
                <th className="px-3 py-2 text-right font-semibold">Jumlah</th>
                <th className="px-3 py-2 text-right font-semibold">Satuan</th>
                <th className="px-3 py-2 text-left font-semibold">Keterangan</th>
                <th className="px-3 py-2 text-right font-semibold">Biaya</th>
                <th className="px-3 py-2 text-left font-semibold">Bukti</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {rincianBiaya.map((item, index) => {
                const jenisLabel = item.jenis || '-';
                const keterangan = item.keterangan || '-';
                const existingFiles = Array.isArray(item.existingFiles) ? item.existingFiles : [];
                const hasExisting = existingFiles.length > 0;

                let firstUrl = '';
                if (hasExisting) {
                  const first = existingFiles[0];
                  if (typeof first === 'string') {
                    firstUrl = first;
                  } else if (first && typeof first === 'object') {
                    firstUrl = first.url || first.link || first.path || '';
                  }
                }

                return (
                  <tr key={item.id || index}>
                    <td className="px-3 py-2 align-top text-gray-500">{`${index + 1}.`}</td>
                    <td className="px-3 py-2 align-top text-gray-900 dark:text-white">
                      {item.pelaksanaLabel}
                    </td>
                    <td className="px-3 py-2 align-top text-gray-900 dark:text-white">
                      {jenisLabel}
                    </td>
                    <td className="px-3 py-2 align-top text-right text-gray-900 dark:text-white">
                      {item.jumlah != null && item.jumlah !== 0 ? item.jumlah : '-'}
                    </td>
                    <td className="px-3 py-2 align-top text-right text-gray-900 dark:text-white">
                      {item.satuan != null && item.satuan !== 0
                        ? formatCurrencyID(item.satuan, true)
                        : '-'}
                    </td>
                    <td className="px-3 py-2 align-top text-gray-900 dark:text-white">
                      {keterangan}
                    </td>
                    <td className="px-3 py-2 align-top text-right text-gray-900 dark:text-white">
                      {formatCurrencyID(item.total || 0, true)}
                    </td>
                    <td className="px-3 py-2 align-top text-gray-900 dark:text-white">
                      {hasExisting && firstUrl ? (
                        <a
                          href={firstUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-red-600 hover:text-red-700"
                          title="Lihat Bukti (PDF)"
                        >
                          <PdfIcon width={16} height={16} />
                          {existingFiles.length > 1 && (
                            <span className="text-xs">{`+${existingFiles.length - 1}`}</span>
                          )}
                        </a>
                      ) : (
                        <span className="text-gray-400 dark:text-gray-500">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50 dark:bg-gray-800">
                <td />
                <td />
                <td />
                <td className="px-3 py-2 text-right font-semibold text-gray-900 dark:text-white" colSpan={3}>
                  Total Biaya
                </td>
                <td className="px-3 py-2 align-top text-right font-semibold text-gray-900 dark:text-white">
                  {formatCurrencyID(totalBiaya || 0, true)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </div>
  );
};

LaporanRincianBiayaTable.propTypes = {
  rincianBiaya: PropTypes.array.isRequired
};

export default LaporanRincianBiayaTable;
