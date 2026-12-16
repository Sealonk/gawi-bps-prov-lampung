import React from 'react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';

/**
 * DashboardPelaksanaModal Component
 * 
 * Modal menampilkan rincian pelaksana perjalanan dinas suatu surat tugas.
 */
const DashboardPelaksanaModal = ({
  isOpen,
  onClose,
  selectedSuratTugas,
  pelaksanaList = [],
  loading = false,
}) => {
  if (!selectedSuratTugas) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Rincian Pelaksana Surat Tugas"
      className="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="bg-gray-50 dark:bg-gray-750 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
          <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Nomor Surat Tugas</p>
          <p className="text-base font-bold text-gray-900 dark:text-white mt-0.5">
            {selectedSuratTugas.nomorSurat || '-'}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
            {selectedSuratTugas.tujuanKegiatan}
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
            Daftar Pelaksana ({pelaksanaList.length} Orang)
          </p>

          {loading ? (
            <p className="text-sm text-gray-500 py-4 text-center">Memuat pelaksana...</p>
          ) : pelaksanaList.length === 0 ? (
            <p className="text-sm text-gray-500 py-4 text-center">Tidak ada data pelaksana terdaftar.</p>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-700 border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
              {pelaksanaList.map((p, idx) => {
                const nama = p.nama || p.pegawai?.nama || p.mitra?.nama || '-';
                const nipNik = p.nip_nik || p.pegawai?.nip_baru || p.mitra?.nik_nip || '-';
                const tipe = p.tipe_pelaksana || (p.mitra ? 'Mitra' : 'Organik');
                return (
                  <div key={p.id || idx} className="p-3 flex items-center justify-between bg-white dark:bg-gray-800">
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{nama}</p>
                      <p className="text-xs text-gray-500">NIP/NIK: {nipNik}</p>
                    </div>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                      {tipe}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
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

export default DashboardPelaksanaModal;
