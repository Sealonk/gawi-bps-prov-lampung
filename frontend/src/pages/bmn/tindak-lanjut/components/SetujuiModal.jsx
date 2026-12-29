import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import Input from '../../../../components/ui/Input';
import { JENIS, JENIS_BERBAST } from '../../../../constants/bmn';
import { setujuiPengajuan } from '../../../../services/bmn/tindakLanjutService';
import FormField from '../../shared/FormField';
import { useBmnAksi } from '../../shared/hooks/useBmn';
import CatatanModal from './CatatanModal';

const AKIBAT = {
  [JENIS.PEMINJAMAN]: (p) => `${p.jumlah} barang tercatat dipinjam ${p.pemohon_nama}. Lisensi yang menempel di perangkat ikut dipinjam.`,
  [JENIS.PENGEMBALIAN]: () => 'Kondisi barang diperbarui sesuai pengajuan dan barang tersedia kembali.',
  [JENIS.PENYERAHAN]: (p) => `Pemegang barang berubah menjadi ${p.target_pemegang_nama}.`,
  [JENIS.PENGADAAN]: () => 'Usulan dicatat untuk rencana pengadaan. Setelah barang datang, tekan Daftarkan Barang di halaman ini.',
};

const SetujuiModal = ({ pengajuan: p, label, onClose }) => {
  const [nomorBast, setNomorBast] = useState('');
  const { jalankan, proses, errors } = useBmnAksi((catatan) => setujuiPengajuan(p.id, { catatan, bast_nomor: nomorBast.trim() || null }), { onSuccess: onClose });
  return (
    <CatatanModal title={label} label="Catatan (opsional)" tombol={label} icon={<CheckCircle2 size={16} />} proses={proses} onKirim={jalankan} onClose={onClose}>
      <p className="text-sm text-gray-700 dark:text-gray-300">{AKIBAT[p.jenis_pengajuan](p)}</p>
      {JENIS_BERBAST.includes(p.jenis_pengajuan) && (
        <FormField label="Nomor BAST (opsional)" htmlFor="nomor-bast" error={errors.bast_nomor} hint="Dibuat otomatis bila dikosongkan.">
          <Input id="nomor-bast" maxLength={100} value={nomorBast} onChange={(e) => setNomorBast(e.target.value)} placeholder="BAST/1800/2026/0001" />
        </FormField>
      )}
    </CatatanModal>
  );
};

export default SetujuiModal;
