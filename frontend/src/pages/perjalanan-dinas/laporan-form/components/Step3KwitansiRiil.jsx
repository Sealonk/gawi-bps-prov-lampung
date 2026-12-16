import React from 'react';
import PropTypes from 'prop-types';
import Button from '../../../../components/ui/Button';
import PdfIcon from '../../../../components/ui/PdfIcon';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { formatCurrencyID } from '../../../../lib/dateUtils';

/**
 * Step 3: Rincian Biaya Riil (Kwitansi Riil per Pelaksana)
 */
const Step3KwitansiRiil = ({
    biayaItems,
    handleOpenBiayaModal,
    handleDeleteBiayaItem
}) => {
    const totalSemuaBiaya = biayaItems.reduce((acc, curr) => acc + (Number(curr.total) || 0), 0);

    return (
        <div className="space-y-6">
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                            Rincian Biaya per Pelaksana
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Masukkan kwitansi pengeluaran riil (tiket, penginapan, taksi) bagi masing-masing pelaksana yang berangkat.
                        </p>
                    </div>
                    <Button
                        type="button"
                        onClick={() => handleOpenBiayaModal(null)}
                        intent="submit"
                        leftIcon={<Plus size={16} />}
                    >
                        Tambah Biaya
                    </Button>
                </div>

                <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                    <table className="min-w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 uppercase text-xs border-b border-gray-100 dark:border-gray-700">
                            <tr>
                                <th className="px-4 py-3 text-left font-semibold">No</th>
                                <th className="px-4 py-3 text-left font-semibold">Pelaksana</th>
                                <th className="px-4 py-3 text-left font-semibold">Jenis Biaya</th>
                                <th className="px-4 py-3 text-right font-semibold">Jumlah</th>
                                <th className="px-4 py-3 text-right font-semibold">Satuan</th>
                                <th className="px-4 py-3 text-left font-semibold">Keterangan</th>
                                <th className="px-4 py-3 text-right font-semibold">Total</th>
                                <th className="px-4 py-3 text-center font-semibold">Bukti</th>
                                <th className="px-4 py-3 text-center font-semibold">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {biayaItems.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-4 py-6 text-center text-gray-500 dark:text-gray-400">
                                        Belum ada rincian biaya. Klik tombol &quot;Tambah Biaya&quot; untuk menambahkan bukti kwitansi riil.
                                    </td>
                                </tr>
                            ) : (
                                biayaItems.map((item, index) => {
                                    const hasFile = (item.files && item.files.length > 0) || (item.existingFiles && item.existingFiles.length > 0);
                                    return (
                                        <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors">
                                            <td className="px-4 py-3 text-gray-500 align-top">{`${index + 1}.`}</td>
                                            <td className="px-4 py-3 align-top font-medium text-gray-900 dark:text-white">
                                                {item.pelaksanaLabel}
                                            </td>
                                            <td className="px-4 py-3 align-top text-gray-800 dark:text-gray-200">
                                                {item.jenis}
                                            </td>
                                            <td className="px-4 py-3 align-top text-right text-gray-700 dark:text-gray-300">
                                                {item.jumlah || '-'}
                                            </td>
                                            <td className="px-4 py-3 align-top text-right text-gray-700 dark:text-gray-300">
                                                {item.satuan ? formatCurrencyID(Number(item.satuan)) : '-'}
                                            </td>
                                            <td className="px-4 py-3 align-top text-gray-600 dark:text-gray-400 max-w-xs truncate">
                                                {item.keterangan || '-'}
                                            </td>
                                            <td className="px-4 py-3 align-top text-right font-semibold text-gray-900 dark:text-white">
                                                {formatCurrencyID(Number(item.total || 0))}
                                            </td>
                                            <td className="px-4 py-3 align-top text-center">
                                                {hasFile ? (
                                                    <span className="inline-flex items-center gap-1 text-xs text-primary font-medium">
                                                        <PdfIcon size={16} /> Ada Bukti
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-gray-400 italic">Tidak ada</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 align-top text-center">
                                                <div className="flex items-center justify-center gap-1">
                                                    <Button
                                                        type="button"
                                                        intent="submit"
                                                        aria-label="Edit Biaya"
                                                        onClick={() => handleOpenBiayaModal(index)}
                                                        leftIcon={<Edit size={14} />}
                                                        className="px-2 py-1 text-xs"
                                                    />
                                                    <Button
                                                        type="button"
                                                        intent="delete"
                                                        aria-label="Hapus Biaya"
                                                        onClick={() => handleDeleteBiayaItem(item.id)}
                                                        leftIcon={<Trash2 size={14} />}
                                                        className="px-2 py-1 text-xs"
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                        {biayaItems.length > 0 && (
                            <tfoot className="bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
                                <tr>
                                    <td colSpan={6} className="px-4 py-3 text-right font-bold text-gray-700 dark:text-gray-300">
                                        Total Seluruh Biaya Riil:
                                    </td>
                                    <td className="px-4 py-3 text-right font-bold text-primary dark:text-primary-light">
                                        {formatCurrencyID(totalSemuaBiaya)}
                                    </td>
                                    <td colSpan={2}></td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
            </div>
        </div>
    );
};

Step3KwitansiRiil.propTypes = {
    biayaItems: PropTypes.array.isRequired,
    handleOpenBiayaModal: PropTypes.func.isRequired,
    handleDeleteBiayaItem: PropTypes.func.isRequired
};

export default Step3KwitansiRiil;
