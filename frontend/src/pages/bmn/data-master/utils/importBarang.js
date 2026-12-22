import { KATEGORI, KONDISI } from '../../../../constants/bmnDemo.js';
import { isValidIsoDate, toIsoDate } from '../../../../lib/dateUtils.js';

export const KOLOM = [
  'kategori', 'jenis_bmn', 'kode_barang', 'nup', 'nama_barang', 'merk', 'tipe', 'kondisi',
  'tanggal_perolehan', 'nilai_perolehan', 'lokasi_ruangan',
];
const WAJIB = ['kategori', 'jenis_bmn', 'kode_barang', 'nup', 'nama_barang'];
const MAKS_BARIS = 1000;
export const MAKS_UKURAN = 5 * 1024 * 1024;

/** Contoh isian untuk template dan tombol "Pakai Contoh Data"; sebagian sengaja salah. */
export const BARIS_CONTOH = [
  ['tik', 'Tablet', '3100102009', 1, 'Tablet Samsung Galaxy Tab S9', 'Samsung', 'Galaxy Tab S9', 'Baik', '2025-03-10', 9800000, 'Lantai 1 - Gudang BMN'],
  ['tik', 'Tablet', '3100102009', 2, 'Tablet Samsung Galaxy Tab S9', 'Samsung', 'Galaxy Tab S9', 'Baik', '2025-03-10', 9800000, 'Lantai 1 - Gudang BMN'],
  ['non_tik', 'Lemari Arsip', '3050104002', 7, 'Lemari Arsip Lion 4 Laci', 'Lion', 'L-44', 'Baik', '2024-08-01', 2650000, 'Lantai 2 - Ruang Umum'],
];
export const BARIS_CONTOH_SALAH = [
  ['tik', 'Laptop', '3100102002', 14, 'Laptop Dell Latitude 5430', 'Dell', 'Latitude 5430', 'Baik', '2024-01-05', 17250000, 'Lantai 1 - Gudang BMN'],
  ['tik', 'Tablet', '31001', 3, 'Tablet tanpa kode lengkap', 'Samsung', 'Tab A9', 'Baik', '2025-03-10', 3500000, 'Lantai 1 - Gudang BMN'],
  ['non_tik', 'Kursi Kerja', '3050201003', 103, '', 'Chitose', 'Yamato', 'Hilang', '2024-08-01', 950000, 'Lantai 2 - Ruang Umum'],
];

const teksSel = (nilai) => {
  if (nilai === null || nilai === undefined) return '';
  if (nilai instanceof Date) return nilai.toISOString().slice(0, 10);
  if (typeof nilai === 'object') return teksSel(nilai.result ?? nilai.text ?? nilai.richText?.map((r) => r.text).join(''));
  return String(nilai).trim();
};

const normalKategori = (teks) => {
  const kunci = teks.toLowerCase().replace(/[\s-]+/g, '_');
  return KATEGORI.find((k) => k.value === kunci)?.value;
};

const periksaBaris = (b, terdaftar) => {
  const masalah = WAJIB.filter((k) => !b[k]).map((k) => `${k} kosong`);
  if (b.kategori && !normalKategori(b.kategori)) masalah.push('kategori harus tik atau non_tik');
  if (b.kode_barang && !/^\d{10}$/.test(b.kode_barang)) masalah.push('kode_barang harus 10 digit');
  if (b.nup && !/^[1-9]\d*$/.test(b.nup)) masalah.push('nup harus angka lebih dari 0');
  if (b.kondisi && !KONDISI.includes(b.kondisi)) masalah.push(`kondisi harus ${KONDISI.join(', ')}`);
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
      tanggal_perolehan: b.tanggal_perolehan || toIsoDate(),
      nilai_perolehan: Number(b.nilai_perolehan) || 0,
      lokasi_ruangan: b.lokasi_ruangan || null,
    });
  });
  return { terbaca, tidakTerbaca };
};

// exceljs berukuran besar, jadi dimuat hanya saat diperlukan
const muatExcel = async () => {
  const modul = await import('exceljs');
  return modul.default ?? modul;
};

/** Membaca sheet pertama file .xlsx dan mencocokkan urutan kolom dari judulnya. */
export const bacaFileExcel = async (file) => {
  const ExcelJS = await muatExcel();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error('File tidak memiliki sheet.');

  const judul = {};
  sheet.getRow(1).eachCell((sel, kolom) => { judul[teksSel(sel.value).toLowerCase()] = kolom; });
  const hilang = WAJIB.filter((k) => !judul[k]);
  if (hilang.length > 0) throw new Error(`Kolom tidak ditemukan: ${hilang.join(', ')}. Gunakan template yang tersedia.`);
  if (sheet.rowCount - 1 > MAKS_BARIS) throw new Error(`Maksimal ${MAKS_BARIS} baris per file.`);

  const baris = [];
  for (let n = 2; n <= sheet.rowCount; n += 1) {
    const row = sheet.getRow(n);
    baris.push(KOLOM.map((k) => (judul[k] ? row.getCell(judul[k]).value : null)));
  }
  return baris;
};

export const unduhTemplate = async () => {
  const ExcelJS = await muatExcel();
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Barang BMN');
  sheet.columns = KOLOM.map((k) => ({ header: k, key: k, width: 22 }));
  sheet.getRow(1).font = { bold: true };
  sheet.addRow(BARIS_CONTOH[0]);
  const buffer = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Template_Import_Barang_BMN.xlsx';
  link.click();
  URL.revokeObjectURL(url);
};
