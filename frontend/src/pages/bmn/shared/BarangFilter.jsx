import React from 'react';
import Select from '../../../components/ui/Select';
import { KATEGORI, NILAI_KONDISI, TIPE_BARANG } from '../../../constants/bmnDemo';
import { getTipeBarang } from '../../../services/bmn/barangService';
import { useBmnQuery } from './hooks/useBmn';

/** Filter Kategori, Tipe / Jenis, dan Kondisi yang seragam di semua tabel barang. */
const BarangFilter = ({ filter, onChange }) => {
  const { data: tipe = TIPE_BARANG } = useBmnQuery(['tipe-barang'], getTipeBarang);
  const daftar = [
    { key: 'kategori', semua: 'Semua Kategori', label: 'Filter kategori', pilihan: KATEGORI },
    { key: 'tipe', semua: 'Semua Tipe', label: 'Filter tipe atau jenis barang', pilihan: tipe.map((t) => ({ value: t, label: t })) },
    { key: 'kondisi', semua: 'Semua Kondisi', label: 'Filter kondisi', pilihan: NILAI_KONDISI.map((k) => ({ value: k, label: k })) },
  ];
  return daftar.map(({ key, semua, label, pilihan }) => (
    <div key={key} className="w-full md:w-44">
      <Select aria-label={label} value={filter[key] ?? ''} onChange={(e) => onChange({ [key]: e.target.value })}>
        <option value="">{semua}</option>
        {pilihan.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
      </Select>
    </div>
  ));
};

export default BarangFilter;
