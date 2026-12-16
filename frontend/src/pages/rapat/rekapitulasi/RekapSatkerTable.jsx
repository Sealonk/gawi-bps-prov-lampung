import React from 'react';
import { months } from './useRapatRekapitulasi';

/**
 * Komponen Tabel Rekapitulasi Rapat Satker
 * Menampilkan rincian rapat online, offline, hybrid per bulan
 */
const RekapSatkerTable = ({
  dataSatker,
  filters,
}) => {
  const types = ['online', 'offline', 'hybrid'];
  const filteredTypes = filters.jenis_rapat ? [filters.jenis_rapat] : types;

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs mb-5">
      <table className="w-full text-sm text-left border-collapse">
        <thead>
          <tr className="bg-slate-100/90 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <th scope="col" className="px-4 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider sticky left-0 bg-slate-100 dark:bg-gray-800 z-10 w-56 border-r border-gray-200 dark:border-gray-700">
              Jenis Rapat
            </th>
            {months.map((m) => (
              <th key={m} scope="col" className="px-2.5 py-3 text-center text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider border-r border-gray-200/60 dark:border-gray-700/60 min-w-[75px]">
                {m.substring(0, 3)}
              </th>
            ))}
            <th scope="col" className="px-4 py-3 text-center text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider bg-slate-200/80 dark:bg-gray-750 min-w-[90px]">
              Total
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
          {filteredTypes.map((type) => {
            let rowTotal = 0;
            return (
              <tr key={type} className="odd:bg-white even:bg-slate-50/40 dark:odd:bg-gray-900 dark:even:bg-gray-850 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 transition-colors">
                <td className="px-4 py-2.5 font-semibold text-gray-900 dark:text-white sticky left-0 bg-inherit z-10 border-r border-gray-200 dark:border-gray-700 capitalize">
                  {type}
                </td>
                {months.map((_, i) => {
                  const m = i + 1;
                  const val = dataSatker.find((d) => d.jenis_rapat === type && d.bulan === m)?.jumlah || 0;
                  rowTotal += val;
                  return (
                    <td key={m} className="px-2.5 py-2.5 text-center border-r border-gray-100 dark:border-gray-800">
                      {val > 0 ? (
                        <span className="inline-flex items-center justify-center min-w-[28px] h-6 px-1.5 rounded-md font-semibold text-xs text-blue-700 bg-blue-50 dark:text-blue-300 dark:bg-blue-900/30">
                          {val}
                        </span>
                      ) : (
                        <span className="text-gray-300 dark:text-gray-600">-</span>
                      )}
                    </td>
                  );
                })}
                <td className="px-4 py-2.5 text-center font-bold text-gray-900 dark:text-white bg-slate-100/50 dark:bg-gray-800/30">
                  {rowTotal > 0 ? (
                    <span className="inline-flex items-center justify-center min-w-[32px] h-6 px-2 rounded-md font-bold text-xs text-slate-800 bg-slate-200 dark:text-gray-100 dark:bg-gray-700">
                      {rowTotal}
                    </span>
                  ) : (
                    '0'
                  )}
                </td>
              </tr>
            );
          })}
          <tr className="bg-slate-100 dark:bg-gray-800 font-bold border-t-2 border-slate-300 dark:border-gray-600">
            <td className="px-4 py-3 text-xs font-bold text-slate-800 dark:text-white sticky left-0 bg-slate-100 dark:bg-gray-800 z-10 border-r border-gray-200 dark:border-gray-700 uppercase">
              TOTAL
            </td>
            {months.map((_, i) => {
              const m = i + 1;
              const colTotal = dataSatker
                .filter((d) => d.bulan === m && (!filters.jenis_rapat || d.jenis_rapat === filters.jenis_rapat))
                .reduce((sum, d) => sum + d.jumlah, 0);
              return (
                <td key={m} className="px-2.5 py-3 text-center text-xs font-bold text-slate-900 dark:text-white border-r border-gray-200/60 dark:border-gray-700">
                  {colTotal}
                </td>
              );
            })}
            <td className="px-4 py-3 text-center font-black text-xs text-emerald-700 dark:text-emerald-400 bg-slate-200/90 dark:bg-gray-700">
              {dataSatker
                .filter((d) => !filters.jenis_rapat || d.jenis_rapat === filters.jenis_rapat)
                .reduce((sum, d) => sum + d.jumlah, 0)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default RekapSatkerTable;
