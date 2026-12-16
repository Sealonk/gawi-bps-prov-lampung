import React from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';

export const PermohonanModals = ({
  isStatusCatatanOpen,
  onCloseStatusCatatan,
  statusCatatanTitle,
  statusCatatanText,
  isPelaksanaModalOpen,
  onClosePelaksanaModal,
  selectedPermohonan
}) => {
  return (
    <>
      {/* Modal Catatan Status */}
      <Modal
        isOpen={isStatusCatatanOpen}
        onClose={onCloseStatusCatatan}
        title={statusCatatanTitle}
      >
        <div className="space-y-4">
          <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
            {statusCatatanText || 'Tidak ada catatan.'}
          </div>
          <div className="flex justify-end">
            <Button variant="outline" onClick={onCloseStatusCatatan}>
              Tutup
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Daftar Pelaksana */}
      <Modal
        isOpen={isPelaksanaModalOpen}
        onClose={onClosePelaksanaModal}
        title={`Daftar Pelaksana - ${selectedPermohonan?.judul || ''}`}
        size="lg"
      >
        <div className="space-y-4">
          <div className="overflow-x-auto max-h-80 rounded-lg border border-gray-200 dark:border-gray-700">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 uppercase">
                <tr>
                  <th className="px-3 py-2 w-10 text-center">No</th>
                  <th className="px-3 py-2">Nama Pelaksana</th>
                  <th className="px-3 py-2 w-36">NIP / NIK</th>
                  <th className="px-3 py-2 w-28 text-center">Tipe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {selectedPermohonan?.pelaksanas && selectedPermohonan.pelaksanas.length > 0 ? (
                  selectedPermohonan.pelaksanas.map((p, idx) => (
                    <tr key={p.id || idx}>
                      <td className="px-3 py-2 text-center text-gray-500">{idx + 1}</td>
                      <td className="px-3 py-2 font-medium text-gray-900 dark:text-white">
                        {p.pegawai?.nama || p.mitra?.nama || p.nama || '-'}
                      </td>
                      <td className="px-3 py-2 font-mono text-gray-600 dark:text-gray-300">
                        {p.nip_nik || p.pegawai?.nip_baru || p.mitra?.nik_nip || '-'}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                          {p.tipe_pelaksana || 'Organik'}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                      Belum ada data pelaksana
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end">
            <Button variant="outline" onClick={onClosePelaksanaModal}>
              Tutup
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};
