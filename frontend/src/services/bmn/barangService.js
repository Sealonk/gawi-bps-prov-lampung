import { JENIS, POSISI } from '../../constants/bmn';
import { toIsoDate } from '../../lib/dateUtils';
import { ambil, ambilBlob, ambilDaftar, hapus, kirim, simpanKePerangkat, ubah } from './bmnApi';

/** Batas baris per permintaan di server. */
const MAKS_PER_HALAMAN = 500;

/** `arsip` true hanya menampilkan barang yang sudah dihapuskan; selain itu hanya barang aktif. */
export const getBarangs = (params) => ambilDaftar('/barangs', params);

/** Kelompok `orang` atau `ruangan` untuk Monitoring. Setiap kelompok punya `kunci` untuk memuat barangnya. */
export const getBarangPerKelompok = (kelompok, params) => ambilDaftar(`/barangs/kelompok/${kelompok}`, params);

export const getBarangSummary = () => ambil('/barangs/summary');

/** Pilihan filter tipe: daftar baku ditambah tipe lain yang masuk lewat import. */
export const getTipeBarang = () => ambil('/barangs/tipe');

export const getBarang = (id) => ambil(`/barangs/${id}`);

export const getBarangByIds = (ids) => ambil('/barangs/terpilih', { ids });

/** Pencarian lewat QR baru, QR lama, atau kode manual. */
export const scanBarang = (kode) => ambil('/scan', { kode });

/** Usulan pengadaan yang sudah diterima dan barangnya belum didaftarkan. */
export const bisaDidaftarkan = (p) =>
  p.jenis_pengajuan === JENIS.PENGADAAN && p.posisi === POSISI.SELESAI && p.status === 'selesai' && !p.barang_didaftarkan_ids?.length;

/** Menambah banyak barang sekaligus. Dipakai tambah satuan, bulk, import, dan usulan pengadaan. */
export const createBarangs = (barangs, { metode = 'manual', pengajuanId = null, satker = null } = {}) =>
  kirim('/barangs/bulk', { metode, pengajuan_id: pengajuanId, satuan_kerja_kode: satker, barangs });

export const updateBarang = (id, isi) => ubah(`/barangs/${id}`, isi);

export const hapusBarang = (id) => hapus(`/barangs/${id}`);

/** NUP berikutnya untuk sebuah kode barang di satu satker. */
export const nupBerikutnya = async (kodeBarang, satker) =>
  (await ambil('/barangs/nup-berikutnya', { kode_barang: kodeBarang, satuan_kerja_kode: satker })).data.nup;

/** Dari daftar `kode.nup`, mengembalikan yang sudah terdaftar di satker. */
export const cekNupTerdaftar = async (kunci, satker) => {
  if (kunci.length === 0) return new Set();
  return new Set((await kirim('/barangs/cek-nup', { kunci, satuan_kerja_kode: satker })).data);
};

export const unduhExcelBarang = async (params) =>
  simpanKePerangkat(await ambilBlob('/bmn/barangs/export', params), `master-barang-bmn-${toIsoDate()}.xlsx`);

/** Memuat semua halaman sebuah daftar, untuk ekspor dan cetak. */
export const muatSemua = async (ambilHalaman, params = {}) => {
  const semua = [];
  let halaman = 1;
  let terakhir = 1;
  do {
    const { data } = await ambilHalaman({ ...params, page: halaman, per_page: MAKS_PER_HALAMAN });
    semua.push(...data.data);
    terakhir = data.last_page;
    halaman += 1;
  } while (halaman <= terakhir);
  return semua;
};
