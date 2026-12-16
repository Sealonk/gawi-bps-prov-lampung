import React from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';

/**
 * LaporanPelaksanaModal Component
 * 
 * Modal daftar pelaksana yang bertugas pada surat tugas terkait laporan.
 */
const LaporanPelaksanaModal = ({ isOpen, onClose, selectedLaporan, pelaksanaList = [] }) => {
  if (!selectedLaporan) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Daftar Pelaksana Surat Tugas"
      className="max-w-xl"
    >
      <div className="space-y-4">
        <div className="bg-gray-50 dark:bg-gray-750 p-3.5 rounded-xl border border-gray-100 dark:border-gray-700">
          <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Nomor Surat Tugas</p>
          <p className="text-sm font-bold text-gray-900 dark:text-white">
            {selectedLaporan.nomor_surat_tugas || selectedLaporan.surat_tugas?.no_surat || '-'}
          </p>
        </div>

        <div className="divide-y divide-gray-100 dark:divide-gray-700 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
          {pelaksanaList.map((p, idx) => (
            <div key={p.id || idx} className="p-3 flex items-center justify-between bg-white dark:bg-gray-800">
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {p.nama || p.pegawai?.nama || p.mitra?.nama || '-'}
                </p>
                <p className="text-xs text-gray-500">NIP/NIK: {p.nip_nik || '-'}</p>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                {p.tipe_pelaksana || 'Organik'}
              </span>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-2">
          <Button intent="neutral" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default LaporanPelaksanaModal;
