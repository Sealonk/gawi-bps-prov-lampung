import React from 'react';
import FotoBarang from './FotoBarang';

/** Isi sel tabel: foto, nama, kode, dan NUP barang. */
const NamaBarangSel = ({ barang: b }) => (
  <div className="flex min-w-52 items-center gap-3">
    <FotoBarang berkas={b.foto} tipe={b.jenis_bmn} className="size-11" />
    <div>
      <p className="font-medium text-gray-900 dark:text-white">{b.nama_barang}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400">{b.kode_barang}, NUP {b.nup}</p>
    </div>
  </div>
);

export default NamaBarangSel;
