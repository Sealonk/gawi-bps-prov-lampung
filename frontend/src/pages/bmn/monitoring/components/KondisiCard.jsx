import React from 'react';
import { KONDISI } from '../../../../constants/bmnDemo';

const TITIK = { hijau: 'bg-emerald-500', biru: 'bg-blue-500', ungu: 'bg-violet-500', kuning: 'bg-amber-500', merah: 'bg-red-500' };

/** Jumlah barang untuk lima kondisi dalam satu kartu. Klik kondisi untuk menyaring tabel. */
const KondisiCard = ({ jumlah, aktif, onPilih, className = '' }) => (
  <section aria-label="Jumlah barang per kondisi" className={`rounded-2xl border border-border-light dark:border-border-dark bg-surface-light dark:bg-surface-dark p-3 shadow-xs ${className}`}>
    <div className="grid h-full grid-cols-2 sm:grid-cols-5 gap-1">
      {KONDISI.map(({ value, warna }) => (
        <button
          key={value}
          type="button"
          aria-pressed={aktif === value}
          title={aktif === value ? 'Tampilkan semua kondisi' : `Tampilkan barang ${value}`}
          onClick={() => onPilih(aktif === value ? '' : value)}
          className={`flex flex-col justify-between gap-2 rounded-xl p-3 text-left transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary ${
            aktif === value ? 'bg-primary/10 ring-1 ring-primary' : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
          }`}
        >
          <span className="flex items-start gap-2 text-xs font-medium text-gray-600 dark:text-gray-300">
            <span className={`mt-1 size-2 shrink-0 rounded-full ${TITIK[warna]}`} />
            {value}
          </span>
          <span className="text-2xl font-extrabold text-text-main dark:text-white">{jumlah?.[value] ?? '-'}</span>
        </button>
      ))}
    </div>
  </section>
);

export default KondisiCard;
