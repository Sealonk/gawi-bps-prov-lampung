import React from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';

export const MatriksDetailModal = ({
  isOpen,
  onClose,
  selectedCell,
  detailLoading,
  detailData
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Detail Perjalanan Dinas - ${selectedCell?.name || ''}`}
      size="xl"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-text-muted pb-2 border-b border-border-light dark:border-border-dark">
          <span>Periode: <strong className="text-text-main">{selectedCell?.month} {selectedCell?.year}</strong></span>
          <span>Total Kegiatan: <strong className="text-text-main">{detailData.length}</strong></span>
        </div>

        {detailLoading ? (
          <div className="flex items-center justify-center p-8">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <span className="ml-3 text-sm text-text-muted">Memuat data detail...</span>
          </div>
        ) : detailData.length === 0 ? (
          <div className="p-8 text-center text-sm text-text-muted">
            Tidak ada rincian kegiatan ditemukan.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[60vh] rounded-lg border border-border-light dark:border-border-dark">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-gray-800 text-text-muted uppercase sticky top-0 border-b border-border-light dark:border-border-dark">
                <tr>
                  <th className="px-3 py-2 w-10 text-center">No</th>
                  <th className="px-3 py-2 w-48">No. Surat Tugas</th>
                  <th className="px-3 py-2">Tujuan / Kegiatan</th>
                  <th className="px-3 py-2 w-32">Lokasi</th>
                  <th className="px-3 py-2 w-36">Waktu Pelaksanaan</th>
                  <th className="px-3 py-2 w-48">Pelaksana</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-light dark:divide-border-dark">
                {detailData.map((row, idx) => (
                  <tr key={row.id || idx} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-3 py-2 text-center text-text-muted">{idx + 1}</td>
                    <td className="px-3 py-2 font-mono font-medium text-text-main">{row.no_surat}</td>
                    <td className="px-3 py-2 text-text-main">{row.tujuan}</td>
                    <td className="px-3 py-2 text-text-muted">{row.lokasi}</td>
                    <td className="px-3 py-2 text-text-muted">{row.waktu}</td>
                    <td className="px-3 py-2 text-text-muted">
                      {Array.isArray(row.pelaksana)
                        ? row.pelaksana
                            .map((p) => (typeof p === 'string' ? p : p?.nama || p?.name || ''))
                            .filter(Boolean)
                            .join(', ') || '-'
                        : row.pelaksana || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
};
