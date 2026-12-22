import React from 'react';
import { formatTanggalIndo } from '../../../lib/dateUtils';
import { PosisiBadge } from './BmnStatusBadge';

/** Perjalanan sebuah pengajuan dari satu posisi ke posisi berikutnya. */
const PosisiTimeline = ({ riwayat = [] }) => (
  <ol className="border-l-2 border-gray-200 dark:border-gray-700 ml-1.5 space-y-4">
    {riwayat.map((r) => (
      <li key={`${r.posisi}-${r.pada}`} className="relative pl-5">
        <span className="absolute -left-[7px] top-1.5 size-3 rounded-full bg-primary" />
        <PosisiBadge posisi={r.posisi} />
        <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{r.catatan}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{formatTanggalIndo(r.pada)}, {r.oleh}</p>
      </li>
    ))}
  </ol>
);

export default PosisiTimeline;
