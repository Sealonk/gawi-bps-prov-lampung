import {
  GUDANG_BMN, infoKondisi, JENIS, KONDISI_BARANG, PERAN, POSISI, PROFIL_PERAN, STATUS_PENGGUNAAN,
} from '../../constants/bmnDemo.js';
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

/** Lampiran histori dari pasangan [label, berkas]; berkas yang kosong dilewati. */
export const susunLampiran = (...isi) =>
  isi.filter(([, berkas]) => berkas).map(([label, berkas]) => ({ label, berkas }));

/** Menambah catatan histori pada barang. `isi.lampiran` memuat foto atau nota kejadian itu. */
export const tambahRiwayat = (barang, isi) => {
  barang.riwayats.push({
    id: idBerikut(barang.riwayats),
    tanggal_pencatatan: toIsoDate(),
    pada: new Date().toISOString(),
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

/** Memberi tahu seorang pegawai lewat peran simulasi yang memakai NIP tersebut. */
export const kabariPegawai = (data, nip, title, message, targetPath) => {
  if (!nip || nip === getProfil().nip) return;
  const peran = Object.keys(PROFIL_PERAN).find((p) => PROFIL_PERAN[p].nip === nip) ?? PERAN.PEGAWAI;
  kirimNotifikasi(data, peran, title, message, targetPath);
  data.notifikasis[0].nip = nip;
};

/** Satu-satunya jalan mengubah kondisi barang, supaya histori selalu tercatat. */
export const ubahKondisi = (barang, kondisi, riwayat = {}) => {
  if (!infoKondisi(kondisi)) throw new BmnError(`Kondisi "${kondisi}" tidak dikenal.`);
  const sebelum = barang.kondisi;
  barang.kondisi = kondisi;
  tambahRiwayat(barang, {
    jenis_aktivitas: 'kondisi_berkala',
    kondisi_sebelum: sebelum,
    kondisi_sesudah: kondisi,
    ...riwayat,
  });
};

export const skDraftBarang = (data, barangId) =>
  data.sk_penghapusans.find((sk) => sk.status === 'draf' && sk.barang_ids.includes(barangId));

/**
 * Perubahan kondisi langsung oleh Admin BMN (edit data master atau import).
 * Usulan penghapusan gugur bila barang tidak lagi Rusak Berat.
 */
export const gantiKondisiAdmin = (data, barang, kondisi, riwayat) => {
  if (kondisi !== KONDISI_BARANG.RUSAK_BERAT) {
    const sk = skDraftBarang(data, barang.id);
    if (sk) throw new BmnError(`${barang.nama_barang} (NUP ${barang.nup}) ada di draft SK penghapusan. Keluarkan dari SK dulu.`);
    barang.usulan_penghapusan = null;
  }
  ubahKondisi(barang, kondisi, riwayat);
};

/** Memindahkan pemegang ke Admin BMN dan lokasi ke Gudang BMN. */
export const pindahKeGudang = (barang, catatan) => {
  const admin = PROFIL_PERAN[PERAN.ADMIN_BMN];
  const sebelum = barang.nama_pengguna;
  Object.assign(barang, {
    nama_pengguna: admin.nama,
    pegawai_nip_baru: admin.nip,
    lokasi_ruangan: GUDANG_BMN,
    status_penggunaan: STATUS_PENGGUNAAN.DISIMPAN,
  });
  tambahRiwayat(barang, {
    jenis_aktivitas: 'mutasi_pemegang',
    pemegang_sebelum_nama: sebelum,
    pemegang_sesudah_nama: admin.nama,
    catatan,
  });
};

export const perpindahanMenunggu = (data, barangId) =>
  data.perpindahans.find((p) => p.barang_id === barangId && p.status === 'menunggu');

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
    if (perpindahanMenunggu(data, barang.id)) return 'Perpindahan barang ini menunggu persetujuan Admin BMN.';
    return tiket?.posisi === POSISI.DIPINJAM
      ? 'Barang sedang dipinjam, jadi bukan perpindahan permanen.'
      : null;
  }
  if (tiket) {
    return tiket.posisi === POSISI.DIPINJAM
      ? `Barang sedang dipinjam ${tiket.pemohon_nama}.`
      : `Masih ada pengajuan aktif ${tiket.nomor_pengajuan}.`;
  }

  if (aksi === 'penghapusan') {
    return barang.kondisi === KONDISI_BARANG.RUSAK_BERAT ? null : 'Hanya barang Rusak Berat yang dapat diusulkan.';
  }
  if (barang.usulan_penghapusan) return 'Barang sudah diusulkan untuk dihapuskan.';

  if (aksi === JENIS.PEMINJAMAN) {
    if (!infoKondisi(barang.kondisi)?.bisaDipinjam) return `Kondisi ${barang.kondisi}, tidak dapat dipinjam.`;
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
