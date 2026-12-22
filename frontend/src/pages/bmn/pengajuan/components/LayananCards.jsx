import React from 'react';
import { CheckCircle2, HandHelping, PackagePlus, Undo2, UserRoundCheck, Wrench } from 'lucide-react';
import { JENIS, LAYANAN } from '../../../../constants/bmnDemo';

const IKON = {
  [JENIS.PEMELIHARAAN]: Wrench,
  [JENIS.PEMINJAMAN]: HandHelping,
  [JENIS.PENGEMBALIAN]: Undo2,
  [JENIS.PENYERAHAN]: UserRoundCheck,
  [JENIS.PENGADAAN]: PackagePlus,
};

/** Lima kartu layanan yang langsung terlihat semua (bukan dropdown). */
const LayananCards = ({ value, onChange, error }) => (
  <div>
    <div role="radiogroup" aria-label="Jenis layanan" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
      {LAYANAN.map(({ key, label, deskripsi }) => {
        const Icon = IKON[key];
        const aktif = value === key;
        return (
          <label
            key={key}
            className={`relative flex flex-col gap-2 rounded-xl border-2 p-4 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 dark:focus-within:ring-offset-gray-800 ${
              aktif ? 'border-primary bg-primary/5 dark:bg-primary/10' : 'border-gray-200 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-500'
            }`}
          >
            <input type="radio" name="jenis-layanan" value={key} checked={aktif} onChange={() => onChange(key)} className="sr-only" />
            {aktif && <CheckCircle2 size={18} className="absolute top-3 right-3 text-primary" />}
            <Icon size={26} className={aktif ? 'text-primary' : 'text-gray-500 dark:text-gray-400'} />
            <span className="text-sm font-semibold text-gray-900 dark:text-white">{label}</span>
            <span className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">{deskripsi}</span>
          </label>
        );
      })}
    </div>
    {error && <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
  </div>
);

export default LayananCards;
