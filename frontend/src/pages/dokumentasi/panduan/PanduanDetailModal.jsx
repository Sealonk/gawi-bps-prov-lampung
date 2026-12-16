import React from 'react';
import { Download, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { getCategoryColor } from './usePanduan';

/**
 * Modal Detail Baca Panduan
 * Menampilkan ringkasan dan rincian lengkap materi panduan sistem
 */
const PanduanDetailModal = ({
  selectedGuide,
  onClose,
  onDownload,
}) => {
  return (
    <Modal
      isOpen={!!selectedGuide}
      onClose={onClose}
      title="Detail Petunjuk & Panduan"
    >
      {selectedGuide && (
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-700">
            <div>
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase mb-2 ${getCategoryColor(selectedGuide.kategori)}`}>
                {selectedGuide.kategori}
              </span>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {selectedGuide.judul}
              </h2>
            </div>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-gray-800/80 rounded-xl border border-gray-200/80 dark:border-gray-700/80 text-sm leading-relaxed whitespace-pre-line text-gray-700 dark:text-gray-200">
            {selectedGuide.detail || selectedGuide.konten}
          </div>

          <div className="flex justify-between items-center pt-2">
            <span className="text-xs text-gray-500">
              Dibaca sebanyak {selectedGuide.view_count || 0} kali
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => onDownload(selectedGuide)}
                leftIcon={<Download size={16} />}
              >
                Unduh Dokumen
              </Button>
              <Button
                onClick={onClose}
                leftIcon={<X size={16} />}
              >
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default PanduanDetailModal;
