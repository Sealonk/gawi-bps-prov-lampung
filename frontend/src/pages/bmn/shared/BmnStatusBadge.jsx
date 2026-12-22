import React from 'react';
import { AlertTriangle, Lock } from 'lucide-react';
import { LABEL_POSISI, LABEL_STATUS } from '../../../constants/bmnDemo';

const WARNA = {
  hijau: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  kuning: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  merah: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
  biru: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200',
  ungu: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200',
  abu: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200',
};

export const Badge = ({ warna = 'abu', icon, children }) => (
  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${WARNA[warna]}`}>
    {icon}
    {children}
  </span>
);

const WARNA_KONDISI = { Baik: 'hijau', 'Rusak Ringan': 'kuning', 'Rusak Berat': 'merah' };
export const KondisiBadge = ({ kondisi }) => <Badge warna={WARNA_KONDISI[kondisi]}>{kondisi}</Badge>;

const WARNA_POSISI = { draft: 'abu', admin_ti: 'biru', admin_bmn: 'kuning', rekanan: 'ungu', dipinjam: 'biru', selesai: 'hijau' };

/** Posisi pengajuan. Pengajuan yang ditolak diberi penanda agar tidak terbaca sebagai berhasil. */
export const PosisiBadge = ({ posisi, status }) => (
  <span className="inline-flex flex-wrap gap-1">
    <Badge warna={status === 'ditolak' ? 'abu' : WARNA_POSISI[posisi]}>{LABEL_POSISI[posisi]}</Badge>
    {status === 'ditolak' && <Badge warna="merah">{LABEL_STATUS.ditolak}</Badge>}
  </span>
);

export const TerkunciBadge = () => <Badge icon={<Lock size={12} />}>Dihapuskan, terkunci</Badge>;

/** Durasi hari kerja; merah bila melewati batas SLA. */
export const SlaBadge = ({ sla }) => {
  if (sla?.hari === null || sla?.hari === undefined) {
    return <span className="text-sm text-gray-500 dark:text-gray-400">Tidak dihitung</span>;
  }
  if (!sla.lewat) return <span className="text-sm whitespace-nowrap">{sla.hari} hari kerja</span>;
  return (
    <Badge warna="merah" icon={<AlertTriangle size={12} />}>
      {sla.hari} hari kerja
    </Badge>
  );
};
