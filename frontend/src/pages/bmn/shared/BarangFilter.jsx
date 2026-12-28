import React from 'react';
import SearchableSelect from '../../../components/ui/SearchableSelect';
import Select from '../../../components/ui/Select';
import { NILAI_KONDISI, TIPE_BARANG } from '../../../constants/bmnDemo';
import { getTipeBarang } from '../../../services/bmn/barangService';
import { useBmnQuery } from './hooks/useBmn';

/** Filter Tipe / Jenis dan Kondisi yang seragam di semua tabel barang. Kategori memakai pill di atasnya. */
const BarangFilter = ({ filter, onChange }) => {
  const { data: tipe = TIPE_BARANG } = useBmnQuery(['tipe-barang'], getTipeBarang);
  return (
    <>
      <div role="group" aria-label="Filter tipe atau jenis barang" className="w-full md:w-48">
        <SearchableSelect
          options={[{ value: '', label: 'Semua Tipe' }, ...tipe.map((t) => ({ value: t, label: t }))]}
          value={filter.tipe ?? ''}
          onChange={(value) => onChange({ tipe: value })}
          placeholder="Semua Tipe"
        />
      </div>
      <div className="w-full md:w-52">
        <Select aria-label="Filter kondisi" value={filter.kondisi ?? ''} onChange={(e) => onChange({ kondisi: e.target.value })}>
          <option value="">Semua Kondisi</option>
          {NILAI_KONDISI.map((k) => <option key={k}>{k}</option>)}
        </Select>
      </div>
    </>
  );
};

export default BarangFilter;
