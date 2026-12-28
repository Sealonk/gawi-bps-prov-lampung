import React from 'react';
import { DoorOpen, Tag } from 'lucide-react';

const JENIS_QR = [
  { Ikon: DoorOpen, judul: 'QR ruangan di pintu', isi: 'Berisi alamat halaman. Scan dengan kamera HP biasa, tanpa login, untuk melihat daftar barang ruangan.' },
  { Ikon: Tag, judul: 'Stiker SIMAN / KPKNL di barang', isi: 'Hanya berisi kode. Scan lewat tombol Scan QR di GAWI; kamera HP biasa cuma menampilkan kodenya.' },
];

/** Penjelasan beda QR ruangan dan stiker barang. */
const KeteranganQr = ({ className = '' }) => (
  <dl className={`grid gap-3 sm:grid-cols-2 ${className}`}>
    {JENIS_QR.map((jenis) => (
      <div key={jenis.judul} className="flex gap-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
        <jenis.Ikon size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <dt className="text-sm font-semibold text-gray-900 dark:text-white">{jenis.judul}</dt>
          <dd className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-300">{jenis.isi}</dd>
        </div>
      </div>
    ))}
  </dl>
);

export default KeteranganQr;
