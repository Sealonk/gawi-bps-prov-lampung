import React from 'react';

/** Jumlah barang per tipe di sebuah ruangan. */
const DbrRekap = ({ rekap, total }) => (
  <ul aria-label="Jumlah barang per tipe" className="flex flex-wrap gap-2">
    <li className="rounded-xl bg-primary px-4 py-2 text-white"><strong className="text-lg">{total}</strong> <span className="text-sm">barang</span></li>
    {rekap.map((r) => (
      <li key={r.tipe} className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-2 text-gray-900 dark:text-white">
        <strong className="text-lg">{r.total}</strong> <span className="text-sm">{r.tipe}</span>
      </li>
    ))}
  </ul>
);

export default DbrRekap;
