import React from 'react';
import PropTypes from 'prop-types';
import { ExternalLink, Download } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import Pagination from '../../../../components/ui/Pagination';
import { formatCurrencyID } from '../../../../lib/dateUtils';

/**
 * Tabel Data Rekapitulasi Perjalanan Dinas berdasarkan Akun
 */
const RekapAkunTable = ({
  items,
  loading,
  pagination,
  handlePageChange,
  summary,
  downloadingKodeAkun,
  handleDownloadZip,
  openFile,
  openBuktiFile,
  openingFile,
  getFileKey
}) => {
  const renderStatusBadge = (isComplete) => (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        isComplete
          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300'
          : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
      }`}
    >
      {isComplete ? 'Lengkap' : 'Belum'}
    </span>
  );

  const renderFileLink = (path) => {
    if (!path) return null;
    const key = String(path);
    return (
      <button
        type="button"
        onClick={() => openFile(path)}
        className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 text-xs mt-1 cursor-pointer disabled:opacity-50"
        disabled={openingFile === key}
        title="Lihat file"
      >
        {openingFile === key ? (
          <span className="animate-spin inline-block w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full" />
        ) : (
          <ExternalLink size={14} />
        )}
      </button>
    );
  };

  const renderBuktiLink = (bukti) => {
    if (!bukti) return null;
    const key = getFileKey(bukti);
    return (
      <button
        type="button"
        onClick={() => openBuktiFile(bukti)}
        className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 text-xs mt-1 cursor-pointer disabled:opacity-50"
        disabled={openingFile === key}
        title="Lihat bukti"
      >
        {openingFile === key ? (
          <span className="animate-spin inline-block w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full" />
        ) : (
          <ExternalLink size={14} />
        )}
      </button>
    );
  };

  const suratTugasList = (item) => {
    const list = item?.surat_tugas_list;
    return Array.isArray(list) ? list : [];
  };

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs mb-5">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="bg-slate-100/90 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <th scope="col" className="px-3 py-3 text-center text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider w-12 border-r border-gray-200/60 dark:border-gray-700/60">
                No
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider min-w-[180px] border-r border-gray-200/60 dark:border-gray-700/60">
                Kode Akun
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider min-w-[170px] border-r border-gray-200/60 dark:border-gray-700/60">
                Surat Tugas
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider min-w-[170px] border-r border-gray-200/60 dark:border-gray-700/60">
                Laporan
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider min-w-[180px] border-r border-gray-200/60 dark:border-gray-700/60">
                Rincian Biaya
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider min-w-[170px] border-r border-gray-200/60 dark:border-gray-700/60">
                Kwitansi
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider text-right min-w-[130px] border-r border-gray-200/60 dark:border-gray-700/60 bg-slate-200/60 dark:bg-gray-750">
                Total Biaya
              </th>
              <th scope="col" className="px-3 py-3 text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider text-center w-16">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
            {items.length === 0 ? (
              <tr>
                <td colSpan="8" className="px-6 py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent mx-auto" />
                      <span className="text-xs text-gray-400">Sedang memuat data rekapitulasi akun...</span>
                    </div>
                  ) : (
                    'Tidak ada data ditemukan'
                  )}
                </td>
              </tr>
            ) : (
              items.map((item, index) => {
                const kodeAkun = item.kode_akun || item.kode;
                return (
                  <tr
                    key={index}
                    className="odd:bg-white even:bg-slate-50/40 dark:odd:bg-gray-900 dark:even:bg-gray-850 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 transition-colors align-top"
                  >
                    <td className="px-3 py-2.5 text-center text-gray-500 border-r border-gray-100 dark:border-gray-800">
                      {(pagination.page - 1) * pagination.limit + index + 1}
                    </td>
                    <td className="px-4 py-2.5 border-r border-gray-100 dark:border-gray-800">
                      <div className="font-semibold text-gray-900 dark:text-white">{kodeAkun || '-'}</div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {item.satuan_kerja?.nama || item.satker_nama}
                      </div>
                      {Array.isArray(item.no_surat_list) && item.no_surat_list.length > 0 && (
                        <ul className="mt-1 space-y-0.5 text-[11px] text-indigo-600 dark:text-indigo-400">
                          {item.no_surat_list.map((no, i) => (
                            <li key={`${no}-${i}`}>{no}</li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="px-4 py-2.5 border-r border-gray-100 dark:border-gray-800">
                      {renderStatusBadge(!!item.surat_tugas_lengkap)}
                      {suratTugasList(item).length > 0 ? (
                        <ul className="mt-1.5 space-y-1 text-xs text-gray-700 dark:text-gray-200">
                          {suratTugasList(item).map((st, i) => (
                            <li key={`${st.surat_tugas_id || i}`} className="flex items-start justify-between gap-2">
                              <span className="truncate">{st.no_surat || '-'}</span>
                              <span className="shrink-0">{renderFileLink(st.surat_tugas_file_path)}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        renderFileLink(item.surat_tugas_file_path)
                      )}
                    </td>
                    <td className="px-4 py-2.5 border-r border-gray-100 dark:border-gray-800">
                      {renderStatusBadge(!!item.laporan_lengkap)}
                      {suratTugasList(item).length > 0 ? (
                        <ul className="mt-1.5 space-y-1 text-xs text-gray-700 dark:text-gray-200">
                          {suratTugasList(item).map((st, i) => (
                            <li key={`${st.laporan_slug || st.laporan_id || i}`} className="flex items-start justify-between gap-2">
                              <span className="truncate">{st.no_surat || '-'}</span>
                              <span className="shrink-0">{renderFileLink(st.laporan_file_path)}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        renderFileLink(item.laporan_file_path)
                      )}
                    </td>
                    <td className="px-4 py-2.5 border-r border-gray-100 dark:border-gray-800">
                      {renderStatusBadge(String(item.status_laporan || '').toLowerCase() === 'finish')}
                      {Array.isArray(item.biaya_items) && item.biaya_items.length > 0 && (
                        <ul className="mt-1.5 space-y-0.5 text-xs text-gray-700 dark:text-gray-200">
                          {item.biaya_items.map((b, i) => (
                            <li key={i}>
                              - {b.jenis_biaya?.replace(/Uang Harian Selama/gi, 'Uang Harian')}{' '}
                              {Array.isArray(b.bukti_files) &&
                                b.bukti_files.map((bukti, j) => (
                                  <span key={j} className="ml-1">{renderBuktiLink(bukti)}</span>
                                ))}
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="px-4 py-2.5 border-r border-gray-100 dark:border-gray-800">
                      {renderStatusBadge(!!item.kwitansi_lengkap || !!item.kwitansi_path)}
                      {suratTugasList(item).length > 0 ? (
                        <ul className="mt-1.5 space-y-1 text-xs text-gray-700 dark:text-gray-200">
                          {suratTugasList(item).map((st, i) => (
                            <li key={`${st.laporan_slug || st.laporan_id || i}-kw`} className="flex items-start justify-between gap-2">
                              <span className="truncate">{st.no_surat || '-'}</span>
                              <span className="shrink-0">{renderFileLink(st.kwitansi_path)}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        renderFileLink(item.kwitansi_path)
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-gray-900 dark:text-white border-r border-gray-100 dark:border-gray-800 bg-slate-100/50 dark:bg-gray-800/30">
                      {formatCurrencyID(item.total_biaya || 0, true)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <Button
                        leftIcon={<Download size={15} className={downloadingKodeAkun === kodeAkun ? 'animate-pulse' : ''} />}
                        className="rounded-full h-8 w-8 p-0 flex items-center justify-center mx-auto"
                        onClick={() => handleDownloadZip(item)}
                        disabled={downloadingKodeAkun === kodeAkun}
                        title="Download ZIP"
                      />
                    </td>
                  </tr>
                );
              })
            )}
            {items.length > 0 && (
              <tr className="bg-slate-100 dark:bg-gray-800 font-bold border-t-2 border-slate-300 dark:border-gray-600">
                <td colSpan="6" className="px-4 py-3 text-xs font-bold uppercase text-slate-800 dark:text-white border-r border-gray-200 dark:border-gray-700">
                  Total
                </td>
                <td className="px-4 py-3 text-right font-black text-xs text-emerald-700 dark:text-emerald-400 bg-slate-200/90 dark:bg-gray-700 border-r border-gray-200 dark:border-gray-700">
                  {formatCurrencyID(summary.total_biaya || 0, true)}
                </td>
                <td />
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

RekapAkunTable.propTypes = {
  items: PropTypes.array.isRequired,
  loading: PropTypes.bool.isRequired,
  pagination: PropTypes.object.isRequired,
  handlePageChange: PropTypes.func.isRequired,
  summary: PropTypes.object.isRequired,
  downloadingKodeAkun: PropTypes.string.isRequired,
  handleDownloadZip: PropTypes.func.isRequired,
  openFile: PropTypes.func.isRequired,
  openBuktiFile: PropTypes.func.isRequired,
  openingFile: PropTypes.string.isRequired,
  getFileKey: PropTypes.func.isRequired
};

export default RekapAkunTable;
