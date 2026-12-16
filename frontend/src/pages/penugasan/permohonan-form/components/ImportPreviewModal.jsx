import React from 'react';
import PropTypes from 'prop-types';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import { Check, X } from 'lucide-react';

/**
 * Modal Preview Import Pelaksana dari Excel
 * Memiliki animasi transisi bottom-to-center standar (animate-modal-slide-up)
 */
const ImportPreviewModal = ({ isOpen, onClose, importPreview, onConfirm }) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Preview Import Pelaksana"
      className="max-w-4xl animate-modal-slide-up"
    >
      {importPreview && (
        <div className="space-y-4">
          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
            <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Ringkasan</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div className="bg-white dark:bg-gray-700 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{importPreview.totalRows}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Total Baris</div>
              </div>
              <div className="bg-white dark:bg-gray-700 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">{importPreview.validCount}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Valid</div>
              </div>
              <div className="bg-white dark:bg-gray-700 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-red-600 dark:text-red-400">{importPreview.errorCount}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Error</div>
              </div>
              <div className="bg-white dark:bg-gray-700 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                  {importPreview.totalSuratTugas}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Surat Tugas</div>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto max-h-96 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-lg">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0">
                <tr>
                  <th className="px-3 py-2 text-center">No</th>
                  <th className="px-3 py-2">Kategori</th>
                  <th className="px-3 py-2">NIP/NIK</th>
                  <th className="px-3 py-2">Nama</th>
                  <th className="px-3 py-2">Lokasi</th>
                  <th className="px-3 py-2">Berangkat</th>
                  <th className="px-3 py-2">Pulang</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {importPreview.rows.map((row) => {
                  const isValid = row.errors.length === 0;
                  return (
                    <tr
                      key={row.rowIndex}
                      className={isValid ? 'bg-white dark:bg-gray-800' : 'bg-red-50 dark:bg-red-900/20'}
                    >
                      <td className="px-3 py-2 text-center">{row.rowIndex}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            row.kategori.toLowerCase() === 'mitra'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
                              : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                          }`}
                        >
                          {row.kategori}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-xs">{row.nips.join(', ')}</td>
                      <td className="px-3 py-2">{row.resolvedNames.join(', ') || '-'}</td>
                      <td className="px-3 py-2">{row.lokasiLabel}</td>
                      <td className="px-3 py-2">{row.tglBerangkat}</td>
                      <td className="px-3 py-2">{row.tglPulang}</td>
                      <td className="px-3 py-2">
                        {isValid ? (
                          <span className="text-green-600 dark:text-green-400 text-xs font-medium">Valid</span>
                        ) : (
                          <div className="text-xs text-red-600 dark:text-red-400">
                            {row.errors.map((err, i) => (
                              <div key={i}>{err}</div>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              leftIcon={<X size={16} />}
              onClick={onClose}
            >
              Tutup
            </Button>
            <Button
              type="button"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              leftIcon={<Check size={16} />}
              onClick={onConfirm}
              disabled={importPreview.validCount === 0}
            >
              Konfirmasi Import ({importPreview.validCount} surat tugas)
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

ImportPreviewModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  importPreview: PropTypes.object,
  onConfirm: PropTypes.func.isRequired
};

export default ImportPreviewModal;
