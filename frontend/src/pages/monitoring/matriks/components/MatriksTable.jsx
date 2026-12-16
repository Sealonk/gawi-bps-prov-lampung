import React from 'react';

export const MatriksTable = ({
  data,
  totals,
  loading,
  months,
  activeTab,
  pagination,
  onCellClick
}) => {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
      <table className="w-full text-xs text-left">
        <thead className="bg-gray-50 dark:bg-gray-800 text-text-muted uppercase border-b border-gray-100 dark:border-gray-700">
          <tr>
            <th className="px-3 py-3 w-10 text-center">No</th>
            <th className="px-4 py-3 min-w-[200px]">
              {activeTab === 'pegawai' ? 'Nama Pegawai' : 'Satuan Kerja'}
            </th>
            {months.map((m) => (
              <th key={m} className="px-2 py-3 text-center w-14">
                {m}
              </th>
            ))}
            <th className="px-3 py-3 text-center w-16 bg-primary-50/50 dark:bg-primary-950/20 text-primary-700 dark:text-primary-300 font-bold">
              Total
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={i} className="animate-pulse bg-white dark:bg-gray-800">
                <td className="px-3 py-2 text-center"><div className="h-4 w-4 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></td>
                <td className="px-4 py-2"><div className="h-4 w-40 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                {months.map((m) => (
                  <td key={m} className="px-2 py-2 text-center"><div className="h-4 w-6 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></td>
                ))}
                <td className="px-3 py-2 text-center"><div className="h-4 w-8 bg-gray-200 dark:bg-gray-700 rounded mx-auto" /></td>
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={14} className="px-6 py-12 text-center text-text-muted">
                Tidak ada data matriks ditemukan
              </td>
            </tr>
          ) : (
            data.map((row, idx) => (
              <tr key={row.id || idx} className="bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                <td className="px-3 py-2 text-center text-text-muted">
                  {(pagination.page - 1) * pagination.limit + idx + 1}
                </td>
                <td className="px-4 py-2 font-medium text-text-main truncate max-w-[240px]">
                  {row.name}
                </td>
                {months.map((_, mIdx) => {
                  const val = row.monthly?.[mIdx + 1] || 0;
                  return (
                    <td
                      key={mIdx}
                      onClick={() => onCellClick(row, mIdx)}
                      className={`px-2 py-2 text-center font-mono transition-colors ${
                        val > 0
                          ? 'cursor-pointer font-bold text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/40'
                          : 'text-gray-300 dark:text-gray-600'
                      }`}
                    >
                      {val > 0 ? val : '-'}
                    </td>
                  );
                })}
                <td
                  onClick={() => onCellClick(row, null, false, true)}
                  className={`px-3 py-2 text-center font-mono font-bold bg-primary-50/30 dark:bg-primary-950/10 ${
                    row.total > 0
                      ? 'cursor-pointer text-primary-700 dark:text-primary-300 hover:bg-primary-100/50'
                      : 'text-gray-300 dark:text-gray-600'
                  }`}
                >
                  {row.total || 0}
                </td>
              </tr>
            ))
          )}
        </tbody>
        {/* Total Baris Footer */}
        {Object.keys(totals).length > 0 && (
          <tfoot className="bg-gray-100/80 dark:bg-gray-800/80 font-bold border-t-2 border-primary-500/30">
            <tr>
              <td colSpan={2} className="px-4 py-2.5 text-right text-text-main">
                TOTAL KESELURUHAN:
              </td>
              {months.map((_, mIdx) => {
                const totalMonth = totals[mIdx + 1] || 0;
                return (
                  <td
                    key={mIdx}
                    onClick={() => onCellClick(null, mIdx, true)}
                    className={`px-2 py-2.5 text-center font-mono ${
                      totalMonth > 0
                        ? 'cursor-pointer text-primary-700 dark:text-primary-300 hover:bg-primary-100/50'
                        : 'text-text-muted'
                    }`}
                  >
                    {totalMonth > 0 ? totalMonth : '-'}
                  </td>
                );
              })}
              <td
                onClick={() => onCellClick(null, null, true, true)}
                className="px-3 py-2.5 text-center font-mono text-primary-700 dark:text-primary-300 bg-primary-100/50 dark:bg-primary-900/30 cursor-pointer"
              >
                {totals.all || 0}
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
};
