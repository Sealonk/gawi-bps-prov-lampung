import { KONDISI_BARANG, PENYELESAIAN } from '../../constants/bmn';
import { kirim } from './bmnApi';

const aksi = (id, nama, isi) => kirim(`/tindak-lanjut/${id}/${nama}`, isi);

/**
 * Kondisi barang bila tiket berhenti tanpa perbaikan. Barang yang sebelum diajukan sudah Rusak
 * Berat tetap Rusak Berat; Rusak Ringan tidak naik menjadi "Baik - Ada Kendala".
 * Hanya untuk pratinjau; hasil akhirnya ditetapkan backend dengan aturan yang sama.
 */
export const kondisiTanpaPerbaikan = (kondisiAwal, target) => {
  const { KENDALA, RUSAK_BERAT, RUSAK_RINGAN } = KONDISI_BARANG;
  const tetap = kondisiAwal === RUSAK_BERAT || (kondisiAwal === RUSAK_RINGAN && target === KENDALA);
  return tetap ? kondisiAwal : target;
};

/** Kondisi akhir untuk satu pilihan `PENYELESAIAN`. */
export const kondisiPenyelesaian = (tiket, hasil) => {
  const pilihan = PENYELESAIAN.find((p) => p.value === hasil);
  if (!pilihan) return null;
  return pilihan.kondisi === KONDISI_BARANG.BAIK ? pilihan.kondisi : kondisiTanpaPerbaikan(tiket.kondisi_awal, pilihan.kondisi);
};

export const isiRekomendasiTi = (id, rekomendasi) => aksi(id, 'rekomendasi-ti', { rekomendasi });

/** Meneruskan ke rekanan pertama, atau melanjutkan tiket yang ditunda. */
export const teruskanKeRekanan = (id, { rekanan_id, catatan }) => aksi(id, 'teruskan-rekanan', { rekanan_id, catatan });

export const gantiRekanan = (id, { rekanan_id, alasan }) => aksi(id, 'ganti-rekanan', { rekanan_id, alasan });

/** Menunda karena dana, teknisi, rekanan, atau suku cadang. `tutup` mengakhiri tiket tanpa menunggu. */
export const tundaPerbaikan = (id, { alasan, tutup }) => aksi(id, 'tunda', { alasan, tutup: Boolean(tutup) });

/** Admin BMN menutup tiket sendiri tanpa rekanan. Kondisi akhir mengikuti pilihan `hasil`. */
export const selesaikanLangsung = (id, { hasil, catatan, nota }) =>
  aksi(id, 'selesaikan-langsung', { hasil, catatan, nota_id: nota?.id ?? null });

export const selesaikanPerbaikan = (id, { catatan, nota }) =>
  aksi(id, 'selesaikan-perbaikan', { catatan, nota_id: nota?.id ?? null });

/** Menyimpan atau mengganti nota setelah perbaikan selesai. */
export const simpanNota = (id, nota) => aksi(id, 'nota', { nota_id: nota?.id ?? null });

export const serahkanKembali = (id, catatan) => aksi(id, 'serah-kembali', { catatan });

export const tandaiTidakBisaDiperbaiki = (id, alasan) => aksi(id, 'tidak-bisa-diperbaiki', { alasan });
