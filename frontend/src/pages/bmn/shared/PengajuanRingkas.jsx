import React from 'react';
import { JENIS, LABEL_JENIS } from '../../../constants/bmnDemo';
import { formatTanggalIndo } from '../../../lib/dateUtils';
import { KondisiBadge, PosisiBadge, SlaBadge } from './BmnStatusBadge';
import { Info } from './FormField';

/** Nama barang utama dan jumlah barang lain dalam satu pengajuan. */
export const NamaBarang = ({ pengajuan: p }) => {
  const lain = p.barangs.length - 1;
  return (
    <div className="min-w-44">
      <p className="font-medium text-gray-900 dark:text-white">{p.nama_barang ?? 'Barang belum dipilih'}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {p.barang ? `NUP ${p.barang.nup}` : p.jenis_pengajuan === JENIS.PENGADAAN && `${p.jumlah} unit`}
        {lain > 0 && ` dan ${lain} barang lain`}
      </p>
    </div>
  );
};

/** Data lengkap pengajuan: pemohon, barang, dan catatan. */
export const PengajuanInfo = ({ pengajuan: p }) => (
  <div className="space-y-5">
    <dl className="grid grid-cols-2 md:grid-cols-3 gap-4">
      <Info label="Nomor pengajuan">{p.nomor_pengajuan}</Info>
      <Info label="Jenis layanan">{LABEL_JENIS[p.jenis_pengajuan]}</Info>
      <Info label="Tanggal mulai">{formatTanggalIndo(p.tanggal_mulai)}</Info>
      <Info label="Pemohon">{p.pemohon_nama}</Info>
      <Info label="Posisi"><PosisiBadge posisi={p.posisi} status={p.status} /></Info>
      <Info label="Lama proses"><SlaBadge sla={p.sla} /></Info>
      {p.jenis_pengajuan === JENIS.PENYERAHAN && <Info label="Diserahkan kepada">{p.target_pemegang_nama}</Info>}
      {p.jenis_pengajuan === JENIS.PENYERAHAN && <Info label="Lokasi baru">{p.target_lokasi || 'Tidak berubah'}</Info>}
      {p.rekanan && <Info label="Rekanan">{p.rekanan.nama}</Info>}
      {p.jenis_pengajuan === JENIS.PENGADAAN && <Info label="Spesifikasi">{p.merk_tipe}</Info>}
      {p.file_lampiran && <Info label="Lampiran">{p.file_lampiran}</Info>}
    </dl>
    <dl className="space-y-3">
      <Info label="Keperluan / keluhan">{p.keperluan}</Info>
      {p.jenis_pengajuan === JENIS.PEMELIHARAAN && p.kategori === 'tik' && (
        <Info label="Rekomendasi Tim TI">{p.rekomendasi_tim_ti ?? 'Belum diisi'}</Info>
      )}
      {p.catatan_admin && <Info label="Catatan admin">{p.catatan_admin}</Info>}
    </dl>
    {p.barangs.length > 0 && (
      <ul className="divide-y divide-gray-100 dark:divide-gray-700 rounded-xl border border-gray-200 dark:border-gray-700">
        {p.barangs.map((b) => (
          <li key={b.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>
              <span className="font-medium text-gray-900 dark:text-white">{b.nama_barang}</span>
              <span className="block text-xs text-gray-500 dark:text-gray-400">{b.kode_barang}, NUP {b.nup}</span>
            </span>
            <KondisiBadge kondisi={p.kondisi_kembali?.[b.id] ?? b.kondisi} />
          </li>
        ))}
      </ul>
    )}
  </div>
);
