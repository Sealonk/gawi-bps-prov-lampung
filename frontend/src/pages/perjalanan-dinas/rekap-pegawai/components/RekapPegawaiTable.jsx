import React from 'react';
import PropTypes from 'prop-types';
import Pagination from '../../../../components/ui/Pagination';
import { formatCurrencyID } from '../../../../lib/dateUtils';
import { monthColumns } from '../hooks/useRekapPegawai';

/**
 * Tabel Data Rekapitulasi Perjalanan Dinas per Pegawai
 */
const RekapPegawaiTable = ({
  items,
  loading,
  pagination,
  handlePageChange,
  handleCellClick,
  totalPerBulan,
  summary
}) => {
  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs mb-5">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="bg-slate-100/90 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <th scope="col" className="px-3 py-3 text-center text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider w-12 border-r border-gray-200/60 dark:border-gray-700/60">
                No
              </th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider min-w-[200px] border-r border-gray-200 dark:border-gray-700 sticky left-0 z-20 bg-slate-100 dark:bg-gray-800">
                Nama Pegawai
              </th>
              {monthColumns.map((m) => (
                <th
                  key={m.key}
                  scope="col"
                  className="px-3 py-3 text-right text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider min-w-[90px] border-r border-gray-200/60 dark:border-gray-700/60"
                >
                  {m.label}
                </th>
              ))}
              <th scope="col" className="px-4 py-3 text-right text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider min-w-[120px] bg-slate-200/80 dark:bg-gray-750">
                Total Biaya
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
            {loading ? (
              <tr>
                <td colSpan={3 + monthColumns.length} className="px-6 py-12 text-center text-sm text-gray-500">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent mx-auto" />
                    <span className="text-xs text-gray-400">Memuat data rekapitulasi...</span>
                  </div>
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td
                  colSpan={3 + monthColumns.length}
                  className="px-4 py-10 text-center text-gray-500 dark:text-gray-400"
                >
                  Tidak ada data ditemukan
                </td>
              </tr>
            ) : (
              items.map((item, index) => {
                const bulanObj = item.bulan && typeof item.bulan === 'object' ? item.bulan : {};
                return (
                  <tr
                    key={item.pegawai_id || index}
                    className="odd:bg-white even:bg-slate-50/40 dark:odd:bg-gray-900 dark:even:bg-gray-850 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 transition-colors"
                  >
                    <td className="px-3 py-2.5 text-center text-gray-500 border-r border-gray-100 dark:border-gray-800">
                      {(pagination.page - 1) * pagination.limit + index + 1}
                    </td>
                    <td className="px-4 py-2.5 sticky left-0 z-10 bg-inherit border-r border-gray-200 dark:border-gray-700">
                      <div className="font-semibold text-gray-900 dark:text-white">
                        {item.pegawai_nama || '-'}
                      </div>
                      {item.pegawai_nip && (
                        <div className="text-[11px] text-gray-400">
                          {`NIP. ${item.pegawai_nip}`}
                        </div>
                      )}
                    </td>
                    {monthColumns.map((m) => {
                      const value = Number(bulanObj[m.key] || 0);
                      const hasValue = value > 0;
                      return (
                        <td
                          key={m.key}
                          className="px-2.5 py-2 text-right border-r border-gray-100 dark:border-gray-800"
                        >
                          {hasValue ? (
                            <button
                              type="button"
                              onClick={() => handleCellClick(item, m.key)}
                              className="inline-flex items-center justify-end px-1.5 py-0.5 rounded text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 dark:text-blue-300 dark:bg-blue-900/30 dark:hover:bg-blue-800/40 transition-colors cursor-pointer"
                              title="Klik untuk melihat rincian biaya"
                            >
                              {formatCurrencyID(value, true)}
                            </button>
                          ) : (
                            <span className="text-gray-300 dark:text-gray-600">-</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-4 py-2.5 text-right font-bold text-gray-900 dark:text-white bg-slate-100/50 dark:bg-gray-800/30">
                      {formatCurrencyID(Number(item.total_biaya || 0), true)}
                    </td>
                  </tr>
                );
              })
            )}
            {items.length > 0 && (
              <tr className="bg-slate-100 dark:bg-gray-800 font-bold border-t-2 border-slate-300 dark:border-gray-600">
                <td
                  className="px-4 py-3 text-xs font-bold text-slate-800 dark:text-white sticky left-0 z-10 bg-slate-100 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 uppercase"
                  colSpan={2}
                >
                  Total Per Bulan
                </td>
                {monthColumns.map((m) => (
                  <td
                    key={m.key}
                    className="px-3 py-3 text-right text-xs font-bold text-slate-800 dark:text-white border-r border-gray-200/60 dark:border-gray-700/60"
                  >
                    {formatCurrencyID(totalPerBulan[m.key] || 0, true)}
                  </td>
                ))}
                <td className="px-4 py-3 text-right text-xs font-bold text-primary dark:text-primary-light bg-slate-200/80 dark:bg-gray-750">
                  {formatCurrencyID(Number(summary.total_biaya || 0), true)}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        currentPage={pagination.page}
        totalCount={pagination.total}
        pageSize={pagination.limit}
        onPageChange={handlePageChange}
      />
    </>
  );
};

RekapPegawaiTable.propTypes = {
  items: PropTypes.array.isRequired,
  loading: PropTypes.bool.isRequired,
  pagination: PropTypes.object.isRequired,
  handlePageChange: PropTypes.func.isRequired,
  handleCellClick: PropTypes.func.isRequired,
  totalPerBulan: PropTypes.object.isRequired,
  summary: PropTypes.object.isRequired
};

export default RekapPegawaiTable;
