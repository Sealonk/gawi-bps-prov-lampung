import React from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';

/**
 * InformasiRejectModal Component
 * 
 * Modal alasan penolakan persetujuan informasi.
 */
const InformasiRejectModal = ({
  isOpen,
  onClose,
  rejectReason,
  setRejectReason,
  onReject
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tolak Pengajuan Informasi"
      className="max-w-md"
    >
      <div className="space-y-4">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Masukkan alasan penolakan agar pembuat berita dapat merevisi informasinya.
        </p>

        <div>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={4}
            className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-800 dark:text-white"
            placeholder="Tuliskan alasan penolakan di sini..."
            required
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button intent="delete" onClick={onReject}>
            Tolak
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default InformasiRejectModal;
