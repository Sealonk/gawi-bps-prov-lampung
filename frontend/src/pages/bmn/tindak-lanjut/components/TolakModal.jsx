import React from 'react';
import { Ban } from 'lucide-react';
import { tolakPengajuan } from '../../../../services/bmn/tindakLanjutService';
import { useBmnAksi } from '../../shared/hooks/useBmn';
import CatatanModal from './CatatanModal';

const TolakModal = ({ pengajuan, onClose }) => {
  const { jalankan, proses } = useBmnAksi((alasan) => tolakPengajuan(pengajuan.id, alasan), { onSuccess: onClose });
  return (
    <CatatanModal title="Tolak Pengajuan" label="Alasan penolakan" wajib tombol="Tolak Pengajuan" intent="delete" icon={<Ban size={16} />} proses={proses} onKirim={jalankan} onClose={onClose}>
      <p className="text-sm text-gray-700 dark:text-gray-300">Pemohon akan melihat alasan ini pada detail pengajuan.</p>
    </CatatanModal>
  );
};

export default TolakModal;
