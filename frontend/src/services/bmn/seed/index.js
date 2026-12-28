import { buatBarangAwal } from './seedBarang.js';
import { buatSnapshotAwal } from './seedDbr.js';
import { buatPengajuanAwal } from './seedPengajuan.js';
import { buatSkAwal } from './seedPenghapusan.js';
import { REKANAN_AWAL } from './seedRekanan.js';

/** Menyusun seluruh data contoh. Tanggal relatif terhadap hari ini, kecuali periode snapshot DBR. */
export const buatDataAwal = () => {
  const barangs = buatBarangAwal();
  return {
    barangs,
    rekanans: structuredClone(REKANAN_AWAL),
    ...buatPengajuanAwal(),
    sk_penghapusans: buatSkAwal(),
    dbr_snapshots: buatSnapshotAwal(barangs),
  };
};
