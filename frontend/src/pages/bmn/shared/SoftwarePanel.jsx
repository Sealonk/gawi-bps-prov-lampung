import React from 'react';
import { CalendarClock, KeyRound } from 'lucide-react';
import { formatTanggalIndo, toIsoDate } from '../../../lib/dateUtils';
import { Badge } from './BmnStatusBadge';

const KELOMPOK = [
  {
    jenis: 'lisensi',
    judul: 'Lisensi menempel di perangkat',
    keterangan: 'Otomatis ikut saat perangkat dipinjam atau diserahkan.',
    ikon: <KeyRound size={16} />,
  },
  {
    jenis: 'subscription',
    judul: 'Software subscription',
    keterangan: 'Langganan dengan masa berlaku, tidak terikat pada perangkat ini.',
    ikon: <CalendarClock size={16} />,
  },
];

const MasaBerlaku = ({ tanggal }) => {
  if (!tanggal) return null;
  const habis = tanggal < toIsoDate();
  return <Badge warna={habis ? 'merah' : 'biru'}>{habis ? 'Berakhir' : 'Berlaku sampai'} {formatTanggalIndo(tanggal)}</Badge>;
};

/** Daftar software pada perangkat. Software bukan item pengajuan tersendiri. */
const SoftwarePanel = ({ software = [] }) => (
  <div className="space-y-4">
    <div className="grid gap-4 md:grid-cols-2">
      {KELOMPOK.map(({ jenis, judul, keterangan, ikon }) => {
        const isi = software.filter((s) => s.jenis === jenis);
        return (
          <section key={jenis} className="rounded-xl border border-gray-200 dark:border-gray-700 p-4">
            <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
              <span className="text-primary shrink-0">{ikon}</span> {judul}
            </h4>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{keterangan}</p>
            <ul className="mt-3 space-y-2">
              {isi.map((s) => (
                <li key={s.nama} className="text-sm">
                  <span className="font-medium text-gray-900 dark:text-white">{s.nama}</span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400">{s.keterangan}</span>
                  <MasaBerlaku tanggal={s.berlaku_sampai} />
                </li>
              ))}
              {isi.length === 0 && <li className="text-sm text-gray-500 dark:text-gray-400">Tidak ada.</li>}
            </ul>
          </section>
        );
      })}
    </div>
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Software tidak diajukan terpisah. Peminjaman atau perbaikan diajukan untuk perangkatnya.
    </p>
  </div>
);

export default SoftwarePanel;
