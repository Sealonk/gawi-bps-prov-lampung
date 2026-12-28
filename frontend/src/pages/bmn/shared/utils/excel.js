export const MAKS_UKURAN_EXCEL = 5 * 1024 * 1024;
const MAKS_BARIS = 1000;

// exceljs berukuran besar, jadi dimuat hanya saat diperlukan
const muatExcel = async () => {
  const modul = await import('exceljs');
  return modul.default ?? modul;
};

/** Isi sel sebagai teks, termasuk tanggal, rumus, dan teks berformat. */
export const teksSel = (nilai) => {
  if (nilai === null || nilai === undefined) return '';
  if (nilai instanceof Date) return nilai.toISOString().slice(0, 10);
  if (typeof nilai === 'object') return teksSel(nilai.result ?? nilai.text ?? nilai.richText?.map((r) => r.text).join(''));
  return String(nilai).trim();
};

/** "Kode Barang" dan "kode_barang" dianggap judul yang sama. */
const normalJudul = (teks) => teks.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

/** Pesan kesalahan bila file tidak sesuai, atau null bila boleh dibaca. */
export const periksaFileExcel = (file) => {
  if (!/\.xlsx$/i.test(file.name)) return 'File harus berformat .xlsx.';
  if (file.size > MAKS_UKURAN_EXCEL) return 'Ukuran file maksimal 5 MB.';
  return null;
};

export const pesanGagalBaca = (error) =>
  /^(Kolom|File|Maksimal)/.test(error.message)
    ? error.message
    : 'File tidak dapat dibaca. Pastikan file .xlsx tidak rusak atau terkunci sandi.';

/** Membaca sheet pertama file .xlsx. Kolom dicocokkan dari judulnya, bukan urutannya. */
export const bacaFileExcel = async (file, kolom, wajib) => {
  const ExcelJS = await muatExcel();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error('File tidak memiliki sheet.');

  const judul = {};
  sheet.getRow(1).eachCell((sel, nomor) => { judul[normalJudul(teksSel(sel.value))] = nomor; });
  const hilang = wajib.filter((k) => !judul[k]);
  if (hilang.length > 0) throw new Error(`Kolom tidak ditemukan: ${hilang.join(', ')}. Gunakan template yang tersedia.`);
  if (sheet.rowCount - 1 > MAKS_BARIS) throw new Error(`Maksimal ${MAKS_BARIS} baris per file.`);

  const baris = [];
  for (let n = 2; n <= sheet.rowCount; n += 1) {
    const row = sheet.getRow(n);
    baris.push(kolom.map((k) => (judul[k] ? row.getCell(judul[k]).value : null)));
  }
  return baris;
};

/**
 * Membuat dan mengunduh file Excel.
 *
 * @param {Array<{key: string, label: string, lebar?: number}>} kolom
 * @param {Array<Object>} baris - Objek dengan kunci sesuai `kolom`
 */
export const unduhExcel = async ({ namaFile, sheet: namaSheet, kolom, baris }) => {
  const ExcelJS = await muatExcel();
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(namaSheet, { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.columns = kolom.map((k) => ({ header: k.label, key: k.key, width: k.lebar ?? 22 }));
  baris.forEach((b) => sheet.addRow(b));
  sheet.eachRow((row) => { row.alignment = { vertical: 'top', wrapText: true }; });
  sheet.getRow(1).font = { bold: true };

  const buffer = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = namaFile;
  link.click();
  URL.revokeObjectURL(url);
};
