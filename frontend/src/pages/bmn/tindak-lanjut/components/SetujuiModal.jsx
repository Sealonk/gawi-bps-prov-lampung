import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { JENIS } from '../../../../constants/bmnDemo';
import { setujuiPengajuan } from '../../../../services/bmn/tindakLanjutService';
import { useBmnAksi } from '../../shared/hooks/useBmn';
import CatatanModal from './CatatanModal';

const AKIBAT = {
  [JENIS.PEMELIHARAAN]: () => 'Kondisi barang berubah menjadi Baik dan dapat dipakai kembali.',
  [JENIS.PEMINJAMAN]: (p) => `${p.jumlah} barang tercatat dipinjam ${p.pemohon_nama}. Lisensi yang menempel di perangkat ikut dipinjam.`,
  [JENIS.PENGEMBALIAN]: () => 'Kondisi barang diperbarui sesuai pengajuan dan barang tersedia kembali.',
  [JENIS.PENYERAHAN]: (p) => `Pemegang barang berubah menjadi ${p.target_pemegang_nama}.`,
  [JENIS.PENGADAAN]: () => 'Usulan dicatat untuk rencana pengadaan. Setelah barang datang, daftarkan lewat Data Master BMN.',
};

const SetujuiModal = ({ pengajuan: p, label, onClose }) => {
  const { jalankan, proses } = useBmnAksi((catatan) => setujuiPengajuan(p.id, catatan), { onSuccess: onClose });
  return (
    <CatatanModal title={label} label="Catatan (opsional)" tombol={label} icon={<CheckCircle2 size={16} />} proses={proses} onKirim={jalankan} onClose={onClose}>
      <p className="text-sm text-gray-700 dark:text-gray-300">{AKIBAT[p.jenis_pengajuan](p)}</p>
    </CatatanModal>
  );
};

export default SetujuiModal;
