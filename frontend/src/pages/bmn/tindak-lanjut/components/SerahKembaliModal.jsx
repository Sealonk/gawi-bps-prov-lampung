import React from 'react';
import { PackageCheck } from 'lucide-react';
import { GUDANG_BMN } from '../../../../constants/bmnDemo';
import { serahkanKembali } from '../../../../services/bmn/perbaikanService';
import { useBmnAksi } from '../../shared/hooks/useBmn';
import CatatanModal from './CatatanModal';

export const labelSerahKembali = (p) => (p.barangs[0]?.nama_pengguna ? 'Serahkan Kembali ke Pemegang' : 'Simpan ke Gudang BMN');

const SerahKembaliModal = ({ pengajuan: p, onClose }) => {
  const { jalankan, proses } = useBmnAksi((catatan) => serahkanKembali(p.id, catatan), { onSuccess: onClose });
  const penerima = p.barangs[0]?.nama_pengguna;
  return (
    <CatatanModal title={labelSerahKembali(p)} label="Catatan (opsional)" tombol={penerima ? 'Serahkan' : 'Simpan'} icon={<PackageCheck size={16} />} proses={proses} onKirim={jalankan} onClose={onClose}>
      <p className="text-sm text-gray-700 dark:text-gray-300">
        {penerima ? <>Barang diserahkan kembali ke <strong>{penerima}</strong>.</> : <>Barang belum punya pemegang, jadi disimpan di {GUDANG_BMN}.</>}{' '}
        Kondisi menjadi Baik. Tidak perlu BAST baru; catatan ini cukup.
      </p>
    </CatatanModal>
  );
};

export default SerahKembaliModal;
