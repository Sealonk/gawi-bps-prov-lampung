import { ambil, kirim } from './bmnApi';

/** Data ringkas semua barang satu satker, untuk dibandingkan dengan file import kondisi. */
export const getKondisiSekarang = (satker) => ambil('/barangs/kondisi', { satuan_kerja_kode: satker });

/**
 * Menerapkan hasil import. Hanya kolom kondisi yang berubah; pemegang dan lokasi tetap.
 *
 * @param {Array<{id: number, kondisi: string}>} perubahan
 */
export const terapkanKondisi = (perubahan) => kirim('/barangs/kondisi', { perubahan });
