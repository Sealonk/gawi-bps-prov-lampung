import React from 'react';
import { ImageOff } from 'lucide-react';
import { formatTanggalIndo } from '../../../lib/dateUtils';
import { FotoPerbesar } from './FotoLightbox';

/** Kumpulan foto barang dari data master dan semua histori perbaikannya. */
const GaleriFoto = ({ foto }) => {
  if (foto.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-gray-600 dark:text-gray-400">
        <ImageOff size={28} className="mx-auto mb-2" />
        Belum ada foto untuk barang ini.
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {foto.map((f) => (
        <li key={f.kunci}>
          <figure>
            <FotoPerbesar berkas={f.berkas} label={f.label} className="aspect-[4/3] w-full" />
            <figcaption className="mt-2">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">{f.label}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">{f.kejadian}{f.tanggal && `, ${formatTanggalIndo(f.tanggal)}`}</p>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
};

export default GaleriFoto;
