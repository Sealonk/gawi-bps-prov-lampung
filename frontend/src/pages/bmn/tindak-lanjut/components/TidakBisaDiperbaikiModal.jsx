import React from 'react';
import { AlertTriangle, Wrench } from 'lucide-react';
import { tandaiTidakBisaDiperbaiki } from '../../../../services/bmn/perbaikanService';
import { useBmnAksi } from '../../shared/hooks/useBmn';
import CatatanModal from './CatatanModal';

const TidakBisaDiperbaikiModal = ({ pengajuan, onClose }) => {
  const { jalankan, proses } = useBmnAksi((alasan) => tandaiTidakBisaDiperbaiki(pengajuan.id, alasan), { onSuccess: onClose });
  return (
    <CatatanModal title="Tidak Bisa Diperbaiki" label="Alasan" wajib tombol="Ubah ke Rusak Berat" intent="delete" icon={<Wrench size={16} />} proses={proses} onKirim={jalankan} onClose={onClose}>
      <div className="flex items-start gap-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
        <AlertTriangle size={18} className="shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p><strong>Barang tidak otomatis dihapuskan.</strong> Kondisinya berubah menjadi Rusak Berat dan pengajuan ini selesai.</p>
          <p>Pemegang dipindahkan ke Admin BMN (Gudang BMN), dan barang muncul di halaman Penampungan / Usulan pada menu Penghapusan BMN.</p>
        </div>
      </div>
    </CatatanModal>
  );
};

export default TidakBisaDiperbaikiModal;
