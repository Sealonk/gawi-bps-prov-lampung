import React from 'react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';

/**
 * StandardDetailModal Component
 * 
 * Modal untuk menampilkan informasi lengkap entitas (Read-Only / Preview).
 * Memiliki animasi transisi dari bawah ke tengah (animate-modal-slide-up).
 * Standar baris kode file ini: 60 - 120 baris.
 * 
 * @param {boolean} isOpen - Status modal
 * @param {Function} onClose - Callback saat modal ditutup
 * @param {Object} item - Objek data yang ingin ditampilkan
 */
const StandardDetailModal = ({ isOpen, onClose, item }) => {
  if (!item) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Rincian Data Entitas"
      className="max-w-md"
    >
      <div className="space-y-4">
        {/* Ringkasan Informasi */}
        <div className="bg-gray-50 dark:bg-gray-750 p-4 rounded-xl border border-gray-100 dark:border-gray-700 space-y-3">
          <div>
            <span className="text-xs text-gray-500 uppercase tracking-wider block">
              Kode
            </span>
            <span className="font-mono text-sm font-semibold text-gray-900 dark:text-white">
              {item.kode || '-'}
            </span>
          </div>

          <div>
            <span className="text-xs text-gray-500 uppercase tracking-wider block">
              Nama Entitas
            </span>
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {item.nama || '-'}
            </span>
          </div>

          <div>
            <span className="text-xs text-gray-500 uppercase tracking-wider block">
              Satuan Kerja
            </span>
            <span className="text-sm text-gray-800 dark:text-gray-200">
              {item.satuanKerja?.nama || item.satuan_kerja_kode || '-'}
            </span>
          </div>

          <div>
            <span className="text-xs text-gray-500 uppercase tracking-wider block">
              Status
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 mt-1 rounded text-xs font-semibold ${
                item.status
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
              }`}
            >
              {item.status ? 'Aktif' : 'Non-Aktif'}
            </span>
          </div>
        </div>

        {/* Tombol Tutup */}
        <div className="flex justify-end pt-2">
          <Button
            intent="neutral"
            onClick={onClose}
          >
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default StandardDetailModal;
