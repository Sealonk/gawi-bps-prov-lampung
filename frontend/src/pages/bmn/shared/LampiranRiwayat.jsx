import React from 'react';
import BerkasLink from './BerkasLink';
import { FotoPerbesar } from './FotoLightbox';
import { adalahFoto } from './utils/galeri';

/** Lampiran pada satu baris histori: foto tampil langsung, dokumen lain sebagai tautan. */
const LampiranRiwayat = ({ lampiran = [] }) => {
  if (lampiran.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-3">
      {lampiran.map(({ label, berkas }) => (
        <li key={`${label}-${berkas.id ?? berkas.url ?? berkas.nama}`} className="text-xs text-gray-600 dark:text-gray-300">
          {adalahFoto(berkas) ? (
            <figure className="w-28">
              <FotoPerbesar berkas={berkas} label={label} className="h-20 w-28" />
              <figcaption className="mt-1">{label}</figcaption>
            </figure>
          ) : (
            <BerkasLink berkas={berkas} label={label} />
          )}
        </li>
      ))}
    </ul>
  );
};

export default LampiranRiwayat;
