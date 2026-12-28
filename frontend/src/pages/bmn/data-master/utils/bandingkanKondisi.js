import { infoKondisi, KONDISI_BARANG, NILAI_KONDISI } from '../../../../constants/bmnDemo.js';
import { teksSel, unduhExcel } from '../../shared/utils/excel.js';

// TODO(konfirmasi tim BMN #7): nama kolom pada file export kondisi dari SAKTI.
export const KOLOM_KONDISI = ['kode_barang', 'nup', 'nama_barang', 'kondisi'];
export const WAJIB_KONDISI = ['kode_barang', 'nup', 'kondisi'];

/** Status baris. `bisa`: boleh dicentang. `otomatis`: ikut "Setujui Semua". */
export const STATUS_BANDING = {
  berubah: { label: 'Berubah', warna: 'kuning', bisa: true, otomatis: true },
  baik_sakti: { label: 'Baik di SAKTI', warna: 'biru', bisa: true, keterangan: 'Kendala yang tercatat di GAWI akan hilang.' },
  ada_tiket: { label: 'Ada pengajuan aktif', warna: 'ungu', bisa: true, keterangan: 'Barang sedang diproses atau dipinjam.' },
  sama: { label: 'Sama', warna: 'hijau' },
  tidak_ditemukan: { label: 'Tidak ditemukan', warna: 'merah' },
  tidak_valid: { label: 'Tidak valid', warna: 'merah' },
  terkunci: { label: 'Terkunci', warna: 'abu' },
  draft_sk: { label: 'Ada di draft SK', warna: 'abu' },
};

const normal = (teks) => teks.toLowerCase().replace(/[^a-z]+/g, ' ').trim();
const cariKondisi = (teks) => NILAI_KONDISI.find((k) => normal(k) === normal(teks));

const tentukanStatus = ({ barang, kondisi, ganda }) => {
  if (!barang) return 'tidak_ditemukan';
  if (!kondisi || ganda) return 'tidak_valid';
  if (barang.terkunci) return 'terkunci';
  if (barang.kondisi === kondisi) return 'sama';
  if (barang.draft_sk) return 'draft_sk';
  // SAKTI hanya mengenal "Baik", jadi catatan kendala di GAWI tidak ditimpa massal
  if (kondisi === KONDISI_BARANG.BAIK && infoKondisi(barang.kondisi).sakti === 'Baik') return 'baik_sakti';
  return barang.ada_tiket ? 'ada_tiket' : 'berubah';
};

/**
 * Membandingkan kondisi pada file dengan kondisi di GAWI.
 *
 * @param {Array<Array>} baris - Isi file tanpa judul, urut sesuai KOLOM_KONDISI
 * @param {Array<Object>} sekarang - Hasil `getKondisiSekarang`
 */
export const bandingkanKondisi = (baris, sekarang) => {
  const terdaftar = new Map(sekarang.map((b) => [b.kunci, b]));
  const sudahAda = new Set();
  return baris.flatMap((sel, i) => {
    const [kode, nup, nama, teksKondisi] = KOLOM_KONDISI.map((_KOLOM, idx) => teksSel(sel[idx]));
    if (!kode && !nup && !teksKondisi) return [];
    const kunci = `${kode}.${Number(nup) || nup}`;
    const barang = terdaftar.get(kunci);
    const kondisi = cariKondisi(teksKondisi);
    const ganda = sudahAda.has(kunci);
    sudahAda.add(kunci);
    return [{
      nomor: i + 2,
      kunci,
      id: barang?.id ?? null,
      nama_barang: barang?.nama_barang ?? (nama || '-'),
      kondisi_gawi: barang?.kondisi ?? null,
      kondisi_file: kondisi ?? null,
      teks_file: teksKondisi,
      status: tentukanStatus({ barang, kondisi, ganda }),
      masalah: ganda ? 'Barang ini muncul dua kali di file.' : !kondisi ? 'Kondisi tidak dikenal.' : null,
    }];
  });
};

export const unduhTemplateKondisi = (sekarang) =>
  unduhExcel({
    namaFile: 'Template_Update_Kondisi_BMN.xlsx',
    sheet: 'Kondisi BMN',
    kolom: [
      { key: 'kode_barang', label: 'Kode Barang' },
      { key: 'nup', label: 'NUP', lebar: 10 },
      { key: 'nama_barang', label: 'Nama Barang', lebar: 34 },
      { key: 'kondisi', label: 'Kondisi', lebar: 28 },
    ],
    baris: sekarang
      .filter((b) => !b.terkunci)
      .map((b) => ({ kode_barang: b.kunci.split('.')[0], nup: Number(b.kunci.split('.')[1]), nama_barang: b.nama_barang, kondisi: b.kondisi })),
  });

/** Contoh isi file untuk presentasi: sebagian berubah, sebagian sama, sebagian bermasalah. */
export const contohKondisi = (sekarang) => {
  const ubahan = { 4: 'Rusak Ringan', 11: 'Rusak Ringan', 13: 'Rusak Berat', 1: 'Baik', 7: 'Baik', 20: 'Rusak Ringan' };
  const baris = sekarang
    .filter((b) => ubahan[b.id])
    .map((b) => [...b.kunci.split('.'), b.nama_barang, ubahan[b.id]]);
  return [...baris, ['3100102002', '999', 'Laptop tidak terdaftar', 'Baik'], ['3100102002', '15', 'Laptop HP ProBook 440 G9', 'Hilang']];
};
