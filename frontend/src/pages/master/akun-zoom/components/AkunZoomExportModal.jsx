import React from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';

/**
 * Komponen Modal Konfigurasi Kolom Export Akun Zoom.
 */
const AkunZoomExportModal = ({
  isOpen,
  onClose,
  exportColumns,
  setExportColumns,
  onSubmit
}) => {
  const columnLabels = {
    nama_satuan_kerja: 'Satuan Kerja',
    nama_akun: 'Nama Akun',
    email_akun: 'Email Akun',
    deskripsi: 'Deskripsi',
    kapasitas: 'Kapasitas',
    jumlah_lisensi: 'Jumlah Lisensi',
    status: 'Status'
  };

  const handleSelectAll = (checked) => {
    const updated = {};
    Object.keys(exportColumns).forEach((key) => {
      updated[key] = checked;
    });
    setExportColumns(updated);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Pilih Kolom Export Excel">
      <div className="space-y-4">
        <p className="text-sm text-text-muted">
          Centang kolom yang ingin Anda sertakan dalam file unduhan Excel.
        </p>

        <div className="flex gap-2 mb-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handleSelectAll(true)}
          >
            Pilih Semua
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handleSelectAll(false)}
          >
            Hapus Semua
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1 border rounded-lg dark:border-gray-700">
          {Object.keys(exportColumns).map((key) => (
            <label
              key={key}
              className="flex items-center gap-2 p-2 hover:bg-gray-50 dark:hover:bg-gray-750 rounded cursor-pointer text-sm"
            >
              <input
                type="checkbox"
                checked={exportColumns[key]}
                onChange={(e) =>
                  setExportColumns({ ...exportColumns, [key]: e.target.checked })
                }
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-gray-700 dark:text-gray-300">
                {columnLabels[key] || key}
              </span>
            </label>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">close</span>}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type="button"
            intent="submit"
            leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">download</span>}
            onClick={onSubmit}
          >
            Unduh Excel
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default AkunZoomExportModal;
