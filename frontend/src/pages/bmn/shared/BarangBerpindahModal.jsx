import React, { useState } from 'react';
import { ArrowLeftRight, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Select from '../../../components/ui/Select';
import { PERAN, RUANGAN_DEMO } from '../../../constants/bmnDemo';
import { laporkanPerpindahan } from '../../../services/bmn/perpindahanService';
import FormField, { Info, TextArea } from './FormField';
import { useBmnAksi, useBmnPeran } from './hooks/useBmn';

/** Laporan perpindahan permanen. Lokasi berubah setelah disetujui, atau langsung bila dicatat Admin BMN. */
const BarangBerpindahModal = ({ barang, metode = 'manual', onClose, onSelesai }) => {
  const [tujuan, setTujuan] = useState('');
  const [catatan, setCatatan] = useState('');
  const olehAdmin = useBmnPeran().peran === PERAN.ADMIN_BMN;
  const [setuju, setSetuju] = useState(false);
  const { jalankan, proses, errors } = useBmnAksi(
    () => laporkanPerpindahan(barang.id, { lokasi_ruangan: tujuan, catatan, metode }),
    { onSuccess: (data) => { onClose(); onSelesai?.(data); } }
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    jalankan();
  };

  return (
    <Modal isOpen onClose={onClose} title="Barang Berpindah" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <dl className="grid grid-cols-2 gap-3 rounded-xl bg-gray-50 dark:bg-gray-900/50 p-4">
          <Info label="Barang">{barang.nama_barang}</Info>
          <Info label="NUP">{barang.nup}</Info>
          <Info label="Lokasi sekarang">{barang.lokasi_ruangan}</Info>
          <Info label="Pemegang">{barang.nama_pengguna ?? 'Belum Ditetapkan'}</Info>
        </dl>

        <FormField label="Ruangan tujuan" required htmlFor="ruangan-tujuan" error={errors.lokasi_ruangan}>
          <Select id="ruangan-tujuan" required value={tujuan} onChange={(e) => setTujuan(e.target.value)}>
            <option value="">Pilih ruangan</option>
            {RUANGAN_DEMO.filter((r) => r !== barang.lokasi_ruangan).map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
        </FormField>

        <FormField label="Catatan" htmlFor="catatan-pindah">
          <TextArea id="catatan-pindah" rows={2} value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Misalnya: penataan ulang ruangan" />
        </FormField>

        <label className="flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
          <input type="checkbox" required checked={setuju} onChange={(e) => setSetuju(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-primary)]" />
          <span>Perpindahan ini permanen, lebih dari 1 bulan. Untuk pemakaian sementara, gunakan layanan Peminjaman.</span>
        </label>

        <p className="text-xs text-gray-500 dark:text-gray-400">
          {olehAdmin ? 'Lokasi langsung diperbarui.' : 'Lokasi berubah setelah disetujui Admin BMN.'} Pemegang tidak berubah.
        </p>

        <div className="flex justify-end gap-2">
          <Button type="button" intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Batal</Button>
          <Button type="submit" intent="submit" leftIcon={<ArrowLeftRight size={16} />} disabled={proses || !tujuan || !setuju}>
            {olehAdmin ? 'Pindahkan Barang' : 'Laporkan Perpindahan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default BarangBerpindahModal;
