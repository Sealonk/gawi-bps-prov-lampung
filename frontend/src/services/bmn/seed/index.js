import { buatBarangAwal } from './seedBarang.js';
import { buatPengajuanAwal } from './seedPengajuan.js';
import { REKANAN_AWAL } from './seedRekanan.js';

/** Menyusun seluruh data contoh. Semua tanggal relatif terhadap hari ini. */
export const buatDataAwal = () => ({
  barangs: buatBarangAwal(),
  rekanans: structuredClone(REKANAN_AWAL),
  ...buatPengajuanAwal(),
});
