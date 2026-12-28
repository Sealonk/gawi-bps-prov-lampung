import React from 'react';
import { formatTanggalIndo } from '../../../lib/dateUtils';

/** Semua rekanan yang pernah menangani satu perbaikan, beserta hasil dan alasannya. */
const RiwayatRekanan = ({ riwayat = [] }) => (
  <ol className="divide-y divide-gray-100 dark:divide-gray-700 rounded-xl border border-gray-200 dark:border-gray-700">
    {riwayat.map((r, i) => (
      <li key={r.mulai} className="px-4 py-3 text-sm">
        <p className="font-medium text-gray-900 dark:text-white">{i + 1}. {r.nama}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {formatTanggalIndo(r.mulai)} sampai {r.selesai ? formatTanggalIndo(r.selesai) : 'sekarang'}
        </p>
        <p className="mt-0.5 text-gray-700 dark:text-gray-300">{r.hasil ?? 'Sedang dikerjakan'}{r.alasan && `: ${r.alasan}`}</p>
      </li>
    ))}
  </ol>
);

export default RiwayatRekanan;
