import React from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';

/**
 * InformasiDetailModal Component
 * 
 * Modal preview detail informasi/pengumuman.
 */
const InformasiDetailModal = ({ isOpen, onClose, item }) => {
  if (!item) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Rincian Informasi"
      className="max-w-2xl"
    >
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white leading-snug">
            {item.judul}
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mt-1">
            <span>Kategori: <strong className="text-gray-700 dark:text-gray-300">{item.kategori || '-'}</strong></span>
            <span>•</span>
            <span>Oleh: <strong className="text-gray-700 dark:text-gray-300">{item.pembuat_berita || item.creator?.name || '-'}</strong></span>
          </div>
        </div>

        {item.rejected_reason && (
          <div className="p-3 bg-red-50 text-red-800 dark:bg-red-900/30 dark:text-red-300 rounded-xl border border-red-200 text-xs">
            <strong>Alasan Penolakan:</strong> {item.rejected_reason}
          </div>
        )}

        <div 
          className="prose dark:prose-invert max-w-none text-sm text-gray-800 dark:text-gray-200 border-t border-b border-gray-100 dark:border-gray-700 py-4 max-h-[50vh] overflow-y-auto"
          dangerouslySetInnerHTML={{ __html: item.isi_berita || '' }}
        />

        {item.cloud_tags && item.cloud_tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {item.cloud_tags.map((t, idx) => (
              <span key={idx} className="px-2.5 py-0.5 rounded-full text-xs bg-gray-100 text-gray-700">
                #{t}
              </span>
            ))}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button intent="neutral" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default InformasiDetailModal;
