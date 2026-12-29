import { ambil, ambilDaftar, hapus, kirim, ubah } from './bmnApi';

/**
 * Semua barang Rusak Berat yang belum dihapuskan. `status`: semua, belum, atau diusulkan.
 *
 * `bisa_dipilih` memuat barang di semua halaman tabel, untuk "Tandai Semua".
 * `aksi_per_barang` memuat aksi setiap barang tanpa terpengaruh filter, untuk menghitung pilihan.
 */
export const getPenampungan = (params) => ambilDaftar('/penghapusan/penampungan', params);

/** Menandai Diusulkan sekaligus menarik barang ke Gudang BMN. Barang yang tidak sesuai dilewati. */
export const tandaiDiusulkan = (ids) => kirim('/penghapusan/usulkan', { ids });

/** Usulan batal, tetapi barang tetap di Gudang BMN dan di Penampungan. */
export const batalkanUsulan = (ids) => kirim('/penghapusan/batalkan', { ids });

/** `status`: semua, draf, atau selesai. */
export const getSkPenghapusans = (params) => ambilDaftar('/penghapusan/sk', params);

/** Barang yang boleh masuk SK: sudah diusulkan dan belum ada di draft SK lain. */
export const getKandidatSk = (skId) => ambil('/penghapusan/sk/kandidat', { sk_id: skId ?? undefined });

export const simpanSk = (id, { nomor_sk, tanggal_sk, dokumen, barang_ids }) => {
  const isi = { nomor_sk, tanggal_sk, dokumen_id: dokumen?.id ?? null, barang_ids };
  return id ? ubah(`/penghapusan/sk/${id}`, isi) : kirim('/penghapusan/sk', isi);
};

export const hapusDraftSk = (id) => hapus(`/penghapusan/sk/${id}`);

/** Menyelesaikan SK: semua barangnya terkunci. Bila satu barang gagal, tidak ada yang berubah. */
export const selesaikanSk = (id) => kirim(`/penghapusan/sk/${id}/selesaikan`);
