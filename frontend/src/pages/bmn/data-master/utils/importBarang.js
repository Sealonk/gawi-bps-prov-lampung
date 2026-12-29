import { KATEGORI, NILAI_KONDISI } from '../../../../constants/bmn';
import { isValidIsoDate } from '../../../../lib/dateUtils.js';
import { teksSel, unduhExcel } from '../../shared/utils/excel.js';

export const KOLOM = [
  'kategori', 'jenis_bmn', 'kode_barang', 'nup', 'nama_barang', 'merk', 'tipe', 'kondisi',
  'tanggal_perolehan', 'nilai_perolehan', 'lokasi_ruangan', 'spesifikasi', 'nama_lain',
];
export const WAJIB = ['kategori', 'jenis_bmn', 'kode_barang', 'nup', 'nama_barang'];

const TANDA_CONTOH = 'CONTOH, HAPUS BARIS INI';
/** Satu baris contoh pada template. Baris ini tidak akan tersimpan walaupun lupa dihapus. */
const BARIS_CONTOH = ['tik', 'Laptop', '3100102002', 1, `${TANDA_CONTOH} - Laptop Lenovo ThinkPad T14`, 'Lenovo', 'ThinkPad T14', 'Baik', '2025-03-10', 17500000, 'Lantai 1 - Gudang BMN', 'RAM 16 GB, SSD 512 GB', 'notebook'];

const normalKategori = (teks) => {
  const kunci = teks.toLowerCase().replace(/[\s-]+/g, '_');
  return KATEGORI.find((k) => k.value === kunci)?.value;
};

/** Semua `kode.nup` pada file, untuk ditanyakan ke server sebelum barisnya dipisahkan. */
export const kunciBaris = (baris) => [
  ...new Set(
    baris
      .map((sel) => [teksSel(sel[KOLOM.indexOf('kode_barang')]), teksSel(sel[KOLOM.indexOf('nup')])])
      .filter(([kode, nup]) => /^\d{10}$/.test(kode) && /^[1-9]\d*$/.test(nup))
      .map(([kode, nup]) => `${kode}.${nup}`)
  ),
];

const periksaBaris = (b, terdaftar) => {
  if (b.nama_barang.startsWith(TANDA_CONTOH)) return ['baris contoh dari template'];
  const masalah = WAJIB.filter((k) => !b[k]).map((k) => `${k} kosong`);
  if (b.kategori && !normalKategori(b.kategori)) masalah.push('kategori harus tik atau non_tik');
  if (b.kode_barang && !/^\d{10}$/.test(b.kode_barang)) masalah.push('kode_barang harus 10 digit');
  if (b.nup && !/^[1-9]\d*$/.test(b.nup)) masalah.push('nup harus angka lebih dari 0');
  if (b.kondisi && !NILAI_KONDISI.includes(b.kondisi)) masalah.push(`kondisi harus salah satu dari: ${NILAI_KONDISI.join(', ')}`);
  if (b.tanggal_perolehan && !isValidIsoDate(b.tanggal_perolehan)) masalah.push('tanggal_perolehan harus YYYY-MM-DD');
  if (b.nilai_perolehan && !/^\d+(\.\d+)?$/.test(b.nilai_perolehan)) masalah.push('nilai_perolehan harus angka');
  if (terdaftar.has(`${b.kode_barang}.${b.nup}`)) masalah.push('kode dan NUP sudah terdaftar atau ganda di file');
  return masalah;
};

/**
 * Memisahkan baris menjadi terbaca dan tidak terbaca beserta alasannya.
 *
 * @param {Array<Array>} baris - Isi tabel tanpa judul kolom, urut sesuai KOLOM
 * @param {Set<string>} kodeTerdaftar - Kumpulan `kode.nup` yang sudah ada
 */
export const pisahkanBaris = (baris, kodeTerdaftar, nomorAwal = 2) => {
  const terdaftar = new Set(kodeTerdaftar);
  const terbaca = [];
  const tidakTerbaca = [];

  baris.forEach((sel, i) => {
    const b = Object.fromEntries(KOLOM.map((k, idx) => [k, teksSel(sel[idx])]));
    if (KOLOM.every((k) => !b[k])) return;
    const nomor = nomorAwal + i;
    const masalah = periksaBaris(b, terdaftar);
    if (masalah.length > 0) {
      tidakTerbaca.push({ nomor, ...b, masalah });
      return;
    }
    terdaftar.add(`${b.kode_barang}.${b.nup}`);
    terbaca.push({
      nomor,
      ...b,
      kategori: normalKategori(b.kategori),
      nup: Number(b.nup),
      kondisi: b.kondisi || 'Baik',
      tanggal_perolehan: b.tanggal_perolehan || null,
      nilai_perolehan: Number(b.nilai_perolehan) || 0,
      lokasi_ruangan: b.lokasi_ruangan || null,
    });
  });
  return { terbaca, tidakTerbaca };
};

export const unduhTemplate = () =>
  unduhExcel({
    namaFile: 'Template_Import_Barang_BMN.xlsx',
    sheet: 'Barang BMN',
    kolom: KOLOM.map((k) => ({ key: k, label: k })),
    baris: [Object.fromEntries(KOLOM.map((k, i) => [k, BARIS_CONTOH[i] ?? '']))],
  });
