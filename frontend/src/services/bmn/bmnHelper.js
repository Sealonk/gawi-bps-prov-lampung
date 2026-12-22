import { JENIS, PERAN, POSISI, PROFIL_PERAN, STATUS_PENGGUNAAN } from '../../constants/bmnDemo.js';
import { toIsoDate } from '../../lib/dateUtils.js';
import { hitungSla } from '../../pages/bmn/shared/utils/hariKerja.js';
import { getPeran, getProfil } from './bmnDemoStore.js';
import { BmnError, idBerikut } from './bmnResponse.js';

/** Menolak aksi bila peran simulasi tidak sesuai. */
export const wajibPeran = (...perans) => {
  if (perans.includes(getPeran())) return;
  const label = perans.map((p) => PROFIL_PERAN[p].label).join(' atau ');
  throw new BmnError(`Aksi ini hanya untuk ${label}.`, {}, 403);
};

export const cariAtauGagal = (items, id, nama) => {
  const item = items.find((i) => String(i.id) === String(id));
  if (!item) throw new BmnError(`${nama} tidak ditemukan.`, {}, 404);
  return item;
};

/** Menambah catatan histori pada barang. */
export const tambahRiwayat = (barang, isi) => {
  barang.riwayats.push({
    id: idBerikut(barang.riwayats),
    tanggal_pencatatan: toIsoDate(),
    dicatat_oleh: getProfil().nama,
    metode_pencatatan: 'sistem',
    lokasi_ruangan: barang.lokasi_ruangan,
    ...isi,
  });
};

export const kirimNotifikasi = (data, untuk, title, message, targetPath) => {
  data.notifikasis.unshift({
    id: `bmn-demo-${Date.now()}-${data.notifikasis.length}`,
    untuk,
    title,
    message,
    targetPath,
    read: false,
  });
};

const masihAktif = (p) => p.posisi !== POSISI.DRAFT && p.posisi !== POSISI.SELESAI;

/** Tiket yang sedang berjalan untuk sebuah barang (peminjaman aktif termasuk di dalamnya). */
export const tiketAktif = (data, barangId) =>
  data.pengajuans.find(
    (p) =>
      masihAktif(p) &&
      p.daftar_barang_ids.includes(barangId) &&
      !(p.dikembalikan_ids ?? []).includes(barangId)
  );

/**
 * Alasan sebuah barang tidak dapat dipakai untuk suatu aksi, atau null bila boleh.
 * `aksi`: jenis pengajuan, 'perpindahan', atau 'penghapusan'.
 */
export const alasanDitolak = (data, barang, aksi) => {
  if (barang.terkunci) return 'Barang sudah dihapuskan dan terkunci.';

  const tiket = tiketAktif(data, barang.id);
  if (aksi === 'perpindahan') {
    return tiket?.posisi === POSISI.DIPINJAM
      ? 'Barang sedang dipinjam, jadi bukan perpindahan permanen.'
      : null;
  }
  if (tiket) {
    return tiket.posisi === POSISI.DIPINJAM
      ? `Barang sedang dipinjam ${tiket.pemohon_nama}.`
      : `Masih ada pengajuan aktif ${tiket.nomor_pengajuan}.`;
  }

  const drafHapus = data.penghapusans.some((h) => h.bmn_barang_id === barang.id && h.status === 'draf');
  if (drafHapus) return 'Barang sedang dalam proses penghapusan.';

  if (aksi === 'penghapusan') {
    return barang.kondisi === 'Rusak Berat' ? null : 'Hanya barang Rusak Berat yang dapat dihapuskan.';
  }
  if (aksi === JENIS.PEMINJAMAN) {
    if (barang.kondisi === 'Rusak Berat') return 'Barang rusak berat tidak dapat dipinjam.';
    if (barang.status_penggunaan !== STATUS_PENGGUNAAN.TERSEDIA) {
      return `Barang sedang dipakai ${barang.nama_pengguna ?? 'pegawai lain'}.`;
    }
  }
  return null;
};

/** Melengkapi pengajuan dengan data barang, rekanan, dan SLA seperti relasi backend. */
export const lengkapiPengajuan = (data, p) => {
  const barangs = p.daftar_barang_ids.map((id) => data.barangs.find((b) => b.id === id)).filter(Boolean);
  const utama = barangs[0];
  return {
    ...p,
    kategori: p.kategori ?? utama?.kategori ?? null,
    nama_barang: p.nama_barang ?? utama?.nama_barang ?? null,
    merk_tipe: p.merk_tipe ?? (utama ? `${utama.merk} ${utama.tipe}` : null),
    barang: utama ?? null,
    barangs,
    rekanan: data.rekanans.find((r) => r.id === p.rekanan_id) ?? null,
    sla: hitungSla(p),
  };
};

export const PENERIMA_AWAL = { [POSISI.ADMIN_TI]: PERAN.ADMIN_TI, [POSISI.ADMIN_BMN]: PERAN.ADMIN_BMN };
