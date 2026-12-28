import React, { useState } from 'react';
import { CalendarDays, CalendarRange, Lock, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import { toIsoDate } from '../../../../lib/dateUtils';
import { buatSnapshot } from '../../../../services/bmn/dbrService';
import FormField from '../../shared/FormField';
import NavHalaman from '../../shared/NavHalaman';
import { useBmnAksi } from '../../shared/hooks/useBmn';
import { labelPeriode, pilihanTriwulan } from '../periode';

const JENIS_PERIODE = [
  { key: 'triwulan', label: 'Triwulan', Ikon: CalendarRange },
  { key: 'bulan', label: 'Bulan', Ikon: CalendarDays },
];

/** Mengunci daftar barang ruangan untuk satu triwulan, atau satu bulan sebagai periode custom. */
const BuatSnapshotModal = ({ ruangan, total, onClose }) => {
  const bulanIni = toIsoDate().slice(0, 7);
  const triwulan = pilihanTriwulan();
  const [jenis, setJenis] = useState('triwulan');
  const [periode, setPeriode] = useState(triwulan[0]);
  const { jalankan, proses, errors } = useBmnAksi(() => buatSnapshot(ruangan.id, periode), { onSuccess: onClose });

  const gantiJenis = (key) => {
    setJenis(key);
    setPeriode(key === 'triwulan' ? triwulan[0] : bulanIni);
  };

  return (
    <Modal isOpen onClose={onClose} title="Buat Snapshot DBR" size="sm">
      <form onSubmit={(e) => { e.preventDefault(); jalankan(); }} className="space-y-4">
        <p className="text-sm text-gray-700 dark:text-gray-300">
          Daftar {total} barang di {ruangan.nama} saat ini disimpan dan dikunci. Isinya tidak berubah walaupun barang pindah.
        </p>
        <NavHalaman items={JENIS_PERIODE} aktif={jenis} onChange={gantiJenis} label="Jenis periode" className="" />
        <FormField label="Periode" required htmlFor="periode-dbr" error={errors.periode} hint="Satu snapshot per periode untuk setiap ruangan.">
          {jenis === 'triwulan' ? (
            <Select id="periode-dbr" required value={periode} onChange={(e) => setPeriode(e.target.value)}>
              {triwulan.map((p) => <option key={p} value={p}>{labelPeriode(p)}</option>)}
            </Select>
          ) : (
            <Input id="periode-dbr" type="month" required max={bulanIni} value={periode} onChange={(e) => setPeriode(e.target.value)} placeholder="2026-06" />
          )}
        </FormField>
        <div className="flex justify-end gap-2">
          <Button type="button" intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Batal</Button>
          <Button type="submit" intent="submit" leftIcon={<Lock size={16} />} disabled={proses || !periode}>Kunci Snapshot</Button>
        </div>
      </form>
    </Modal>
  );
};

export default BuatSnapshotModal;
