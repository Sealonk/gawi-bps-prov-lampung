import React from 'react';
import PropTypes from 'prop-types';
import { Check, X, Pencil, Trash2, Plus } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import PdfIcon from '../../../../components/ui/PdfIcon';
import { formatCurrencyID } from '../../../../lib/dateUtils';

const isDprEligible = (jenis = '') => {
  const lower = String(jenis).toLowerCase();
  return lower.includes('transport') || lower.includes('tol');
};

const isUangRepresentatifItem = (jenis = '') =>
  String(jenis).toLowerCase().includes('representatif');

/**
 * Tabel Rincian Biaya per Pelaksana (Reguler & Tambahan)
 */
const RincianBiayaItemsTable = ({
  isViewMode,
  canApprove,
  isApproved,
  canEditRincian,
  canManageUangRepresentatif = false,
  regulerRincianList,
  totalRincianReguler,
  combinedTambahanList,
  totalRincianTambahan,
  toggleStatus,
  toggleDpr,
  handleDeleteBackendRincian,
  handleEditBackendRincian,
  handleEditNewRincian,
  openBuktiPdf,
  onOpenCreateModal
}) => {
  return (
    <div className="space-y-6">
      {/* Tabel Rincian Biaya Reguler */}
      <div className="space-y-2">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">
          Rincian Biaya Pokok / Reguler
        </h3>
        <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
          {regulerRincianList.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-500">
              Belum ada rincian biaya pokok.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                <tr>
                  <th className="w-10 px-3 py-2 text-left font-semibold">No</th>
                  <th className="px-3 py-2 text-left font-semibold">Pelaksana</th>
                  <th className="px-3 py-2 text-left font-semibold">Jenis Biaya</th>
                  <th className="px-3 py-2 text-right font-semibold">Jumlah</th>
                  <th className="px-3 py-2 text-right font-semibold">Satuan</th>
                  <th className="px-3 py-2 text-left font-semibold">Keterangan</th>
                  <th className="px-3 py-2 text-right font-semibold">Biaya</th>
                  <th className="px-3 py-2 text-center font-semibold">Bukti</th>
                  <th className="px-3 py-2 text-center font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {regulerRincianList.map((item, index) => (
                  <tr key={item.id || index}>
                    <td className="px-3 py-2 align-top text-gray-500">{index + 1}</td>
                    <td className="px-3 py-2 align-top text-gray-900 dark:text-white">{item.pelaksana}</td>
                    <td className="px-3 py-2 align-top text-gray-900 dark:text-white">
                      <div className="flex flex-col gap-1">
                        <span>{item.jenis || '-'}</span>
                        {isDprEligible(item.jenis) && (
                          canEditRincian && !isViewMode ? (
                            <label className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                              <input
                                type="checkbox"
                                checked={!!item.is_dpr}
                                onChange={(e) => toggleDpr?.(item.id, e.target.checked)}
                                className="h-3.5 w-3.5 rounded border-amber-400 text-primary focus:ring-primary"
                              />
                              <span>Masuk DPR</span>
                            </label>
                          ) : item.is_dpr ? (
                            <span className="inline-flex w-fit items-center rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                              Masuk DPR
                            </span>
                          ) : null
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2 align-top text-right text-gray-800 dark:text-gray-100">
                      {item.jumlah != null && item.jumlah !== 0 ? item.jumlah : '-'}
                    </td>
                    <td className="px-3 py-2 align-top text-right text-gray-800 dark:text-gray-100">
                      {item.satuan != null && item.satuan !== 0 ? formatCurrencyID(item.satuan, true) : '-'}
                    </td>
                    <td className="px-3 py-2 align-top text-gray-800 dark:text-gray-100">{item.keterangan || '-'}</td>
                    <td className="px-3 py-2 align-top text-right text-gray-900 dark:text-white">
                      {formatCurrencyID(item.total || 0, true)}
                    </td>
                    <td className="px-3 py-2 align-top text-center">
                      {item.bukti_url ? (
                        <button
                          type="button"
                          className="inline-flex items-center justify-center text-indigo-600 hover:text-indigo-700 cursor-pointer"
                          title="Lihat File Bukti"
                          onClick={() => openBuktiPdf(item.bukti_url)}
                        >
                          <PdfIcon width={20} height={20} />
                        </button>
                      ) : (
                        <span className="text-xs text-gray-500">Tidak ada</span>
                      )}
                    </td>
                    <td className="px-3 py-2 align-top text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {!isViewMode && canApprove && !isApproved ? (
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              className="rounded-full h-7 w-7 p-0 flex items-center justify-center bg-green-50 text-green-700 hover:bg-green-100"
                              onClick={() => toggleStatus(index, true)}
                              leftIcon={<Check size={14} />}
                              title="Approve"
                            />
                            <Button
                              type="button"
                              className="rounded-full h-7 w-7 p-0 flex items-center justify-center bg-red-50 text-red-700 hover:bg-red-100"
                              onClick={() => toggleStatus(index, false)}
                              leftIcon={<X size={14} />}
                              title="Reject"
                            />
                          </div>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                              item.status ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {item.status ? 'Approved' : 'Belum'}
                          </span>
                        )}
                        {!isViewMode && canEditRincian && (!isUangRepresentatifItem(item.jenis) || canManageUangRepresentatif) && (
                          <>
                            <Button
                              type="button"
                              className="rounded-full h-7 w-7 p-0 flex items-center justify-center text-gray-500 hover:text-red-600"
                              title="Hapus"
                              leftIcon={<Trash2 size={14} />}
                              onClick={() => handleDeleteBackendRincian(item.id)}
                            />
                            <Button
                              type="button"
                              className="rounded-full h-7 w-7 p-0 flex items-center justify-center text-gray-500 hover:text-primary"
                              title="Edit"
                              leftIcon={<Pencil size={14} />}
                              onClick={() => handleEditBackendRincian(item.id)}
                            />
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                <tr className="bg-gray-50 dark:bg-gray-800/70 font-semibold">
                  <td className="px-3 py-2 text-right" colSpan={6}>
                    Total Biaya Pokok
                  </td>
                  <td className="px-3 py-2 text-right text-primary">
                    {formatCurrencyID(totalRincianReguler, true)}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Tabel Rincian Biaya Tambahan */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">
            Rincian Biaya Tambahan (Translok / Uang Harian / Penginapan 30%)
          </h3>
          {!isViewMode && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Plus size={16} />}
              onClick={onOpenCreateModal}
            >
              Tambah Biaya
            </Button>
          )}
        </div>

        <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
          {combinedTambahanList.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-500">
              Belum ada rincian biaya tambahan.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                <tr>
                  <th className="w-10 px-3 py-2 text-left font-semibold">No</th>
                  <th className="px-3 py-2 text-left font-semibold">Pelaksana</th>
                  <th className="px-3 py-2 text-left font-semibold">Jenis Biaya</th>
                  <th className="px-3 py-2 text-right font-semibold">Jumlah</th>
                  <th className="px-3 py-2 text-right font-semibold">Satuan</th>
                  <th className="px-3 py-2 text-right font-semibold">Total</th>
                  <th className="px-3 py-2 text-center font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {combinedTambahanList.map((item, index) => (
                  <tr key={item.id || index}>
                    <td className="px-3 py-2 text-gray-500">{index + 1}</td>
                    <td className="px-3 py-2 text-gray-900 dark:text-white">{item.pelaksanaNama}</td>
                    <td className="px-3 py-2 text-gray-900 dark:text-white">
                      <div className="flex flex-col gap-1">
                        <span>{item.jenis}</span>
                        {(isDprEligible(item.jenis) || item.is_dpr) && (
                          canEditRincian && !isViewMode && item.source === 'backend' ? (
                            <label className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                              <input
                                type="checkbox"
                                checked={!!item.is_dpr}
                                onChange={(e) => toggleDpr?.(item.id, e.target.checked)}
                                className="h-3.5 w-3.5 rounded border-amber-400 text-primary focus:ring-primary"
                              />
                              <span>Masuk DPR</span>
                            </label>
                          ) : item.is_dpr ? (
                            <span className="inline-flex w-fit items-center rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                              Masuk DPR
                            </span>
                          ) : null
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right">{item.quantity || '-'}</td>
                    <td className="px-3 py-2 text-right">{formatCurrencyID(item.unitAmount || 0, true)}</td>
                    <td className="px-3 py-2 text-right font-medium text-gray-900 dark:text-white">
                      {formatCurrencyID(item.total || 0, true)}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {!isViewMode && (!isUangRepresentatifItem(item.jenis) || canManageUangRepresentatif) && (
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            type="button"
                            className="rounded-full h-7 w-7 p-0 flex items-center justify-center text-gray-500 hover:text-primary"
                            leftIcon={<Pencil size={14} />}
                            onClick={() =>
                              item.source === 'backend'
                                ? handleEditBackendRincian(item.id)
                                : handleEditNewRincian(item.id)
                            }
                            title="Edit"
                          />
                          {item.source === 'backend' && (
                            <Button
                              type="button"
                              className="rounded-full h-7 w-7 p-0 flex items-center justify-center text-gray-500 hover:text-red-600"
                              leftIcon={<Trash2 size={14} />}
                              onClick={() => handleDeleteBackendRincian(item.id)}
                              title="Hapus"
                            />
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                <tr className="bg-gray-50 dark:bg-gray-800/70 font-semibold">
                  <td className="px-3 py-2 text-right" colSpan={5}>
                    Total Biaya Tambahan
                  </td>
                  <td className="px-3 py-2 text-right text-primary">
                    {formatCurrencyID(totalRincianTambahan, true)}
                  </td>
                  <td />
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

RincianBiayaItemsTable.propTypes = {
  isViewMode: PropTypes.bool.isRequired,
  canApprove: PropTypes.bool.isRequired,
  isApproved: PropTypes.bool.isRequired,
  canEditRincian: PropTypes.bool.isRequired,
  canManageUangRepresentatif: PropTypes.bool,
  regulerRincianList: PropTypes.array.isRequired,
  totalRincianReguler: PropTypes.number.isRequired,
  combinedTambahanList: PropTypes.array.isRequired,
  totalRincianTambahan: PropTypes.number.isRequired,
  toggleStatus: PropTypes.func.isRequired,
  handleDeleteBackendRincian: PropTypes.func.isRequired,
  handleEditBackendRincian: PropTypes.func.isRequired,
  handleEditNewRincian: PropTypes.func.isRequired,
  openBuktiPdf: PropTypes.func.isRequired,
  onOpenCreateModal: PropTypes.func.isRequired
};

export default RincianBiayaItemsTable;
