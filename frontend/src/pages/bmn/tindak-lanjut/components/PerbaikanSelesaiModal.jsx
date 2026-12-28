import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { selesaikanPerbaikan, simpanNota } from '../../../../services/bmn/perbaikanService';
import BerkasUpload from '../../shared/BerkasUpload';
import { useBmnAksi } from '../../shared/hooks/useBmn';
import CatatanModal from './CatatanModal';

/** Mencatat perbaikan selesai beserta nota. Nominal biaya sengaja tidak diminta. */
const PerbaikanSelesaiModal = ({ pengajuan, onClose }) => {
  const [nota, setNota] = useState(null);
  const { jalankan, proses } = useBmnAksi((catatan) => selesaikanPerbaikan(pengajuan.id, { nota, catatan }), { onSuccess: onClose });
  return (
    <CatatanModal title="Perbaikan Selesai" label="Catatan (opsional)" tombol="Perbaikan Selesai" icon={<CheckCircle2 size={16} />} proses={proses} onKirim={jalankan} onClose={onClose}>
      <p className="text-sm text-gray-700 dark:text-gray-300">Barang kembali ke Admin BMN dulu, lalu diserahkan ke pemegangnya.</p>
      <BerkasUpload label="Nota perbaikan (opsional)" jenis="dokumen" value={nota} onChange={setNota} />
    </CatatanModal>
  );
};

/** Nota yang menyusul dapat diunggah selama barang belum diserahkan kembali. */
export const NotaPerbaikan = ({ pengajuan }) => {
  const { jalankan } = useBmnAksi((nota) => simpanNota(pengajuan.id, nota));
  return <BerkasUpload label="Nota perbaikan (opsional)" jenis="dokumen" value={pengajuan.nota_perbaikan} onChange={jalankan} />;
};

export default PerbaikanSelesaiModal;
