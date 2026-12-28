import React from 'react';
import { JENIS, LABEL_HASIL, LABEL_JENIS } from '../../../constants/bmnDemo';
import { formatTanggalIndo } from '../../../lib/dateUtils';
import { KondisiBadge, PosisiBadge, SlaBadge } from './BmnStatusBadge';
import BerkasLink from './BerkasLink';
import { FotoPerbesar } from './FotoLightbox';
import { Info } from './FormField';
import RiwayatRekanan from './RiwayatRekanan';
import RekomendasiTiCard from '../tindak-lanjut/components/RekomendasiTiCard';
import { adalahFoto } from './utils/galeri';
import { tanggalJam } from './utils/waktu';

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

/** Nama pengisi rekomendasi dan waktunya, sebagai jejak audit. */
export const PenulisRekomendasi = ({ pengajuan: p }) =>
  p.rekomendasi_ti_oleh && (
    <span className="block text-xs font-normal text-gray-500 dark:text-gray-400">
      {p.rekomendasi_ti_oleh}, {tanggalJam(p.rekomendasi_ti_pada)}
    </span>
  );

const FotoBukti = ({ berkas, label, tipe }) => berkas && (
  <figure>
    <FotoPerbesar berkas={berkas} tipe={tipe} label={label} className="aspect-[4/3] w-full" />
    <figcaption className="mt-1.5 text-xs font-medium text-gray-700 dark:text-gray-300">{label}</figcaption>
  </figure>
);

/** Foto bukti perbaikan, tampil langsung sebagai gambar. Nota ikut tampil bila berupa foto. */
const FotoPerbaikan = ({ pengajuan: p }) => (
  <section aria-label="Foto bukti" className="grid grid-cols-2 gap-4 sm:grid-cols-3">
    <FotoBukti berkas={p.foto_barang} label="Foto barang / kerusakan" tipe={p.barang?.jenis_bmn} />
    <FotoBukti berkas={p.foto_nup} label="Foto stiker NUP" />
    {adalahFoto(p.nota_perbaikan) && <FotoBukti berkas={p.nota_perbaikan} label="Nota perbaikan" />}
  </section>
);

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
      {p.file_lampiran && <Info label="Lampiran"><BerkasLink berkas={p.file_lampiran} /></Info>}
      {p.eksekutor && <Info label="Dikerjakan Admin BMN">{p.eksekutor}</Info>}
      {p.hasil && <Info label="Hasil">{LABEL_HASIL[p.hasil]}</Info>}
      {p.nota_perbaikan && !adalahFoto(p.nota_perbaikan) && <Info label="Nota perbaikan"><BerkasLink berkas={p.nota_perbaikan} /></Info>}
    </dl>
    <dl className="space-y-3">
      <Info label="Keperluan / keluhan">{p.keperluan}</Info>
      {p.catatan_admin && <Info label="Catatan admin">{p.catatan_admin}</Info>}
    </dl>
    {p.jenis_pengajuan === JENIS.PEMELIHARAAN && p.kategori === 'tik' && <RekomendasiTiCard pengajuan={p} />}
    {p.jenis_pengajuan === JENIS.PEMELIHARAAN && <FotoPerbaikan pengajuan={p} />}
    {p.riwayat_rekanan?.length > 0 && (
      <section>
        <h3 className="mb-2 text-xs text-gray-500 dark:text-gray-400">Riwayat rekanan</h3>
        <RiwayatRekanan riwayat={p.riwayat_rekanan} />
      </section>
    )}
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
