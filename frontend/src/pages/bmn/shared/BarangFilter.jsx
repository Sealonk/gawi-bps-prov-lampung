import React from 'react';
import Select from '../../../components/ui/Select';
import { KATEGORI, KONDISI } from '../../../constants/bmnDemo';

/** Filter Kategori dan Kondisi yang seragam di semua tabel barang. */
const BarangFilter = ({ filter, onChange }) => (
  <>
    <div className="w-full md:w-44">
      <Select aria-label="Filter kategori" value={filter.kategori ?? ''} onChange={(e) => onChange({ kategori: e.target.value })}>
        <option value="">Semua Data</option>
        {KATEGORI.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
      </Select>
    </div>
    <div className="w-full md:w-44">
      <Select aria-label="Filter kondisi" value={filter.kondisi ?? ''} onChange={(e) => onChange({ kondisi: e.target.value })}>
        <option value="">Semua Kondisi</option>
        {KONDISI.map((k) => <option key={k} value={k}>{k}</option>)}
      </Select>
    </div>
  </>
);

export default BarangFilter;
