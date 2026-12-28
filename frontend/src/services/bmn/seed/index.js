import { buatBarangAwal } from './seedBarang.js';
import { buatSnapshotAwal } from './seedDbr.js';
import { buatPengajuanAwal } from './seedPengajuan.js';
import { buatSkAwal } from './seedPenghapusan.js';
import { REKANAN_AWAL } from './seedRekanan.js';
import { lengkapiRiwayat } from './seedRiwayat.js';

/** Menyusun seluruh data contoh. Tanggal relatif terhadap hari ini, kecuali periode snapshot DBR. */
export const buatDataAwal = () => {
  const barangs = buatBarangAwal();
  const tiket = buatPengajuanAwal();
  lengkapiRiwayat(barangs, tiket.pengajuans);
  return {
    barangs,
    rekanans: structuredClone(REKANAN_AWAL),
    ...tiket,
    sk_penghapusans: buatSkAwal(),
    dbr_snapshots: buatSnapshotAwal(barangs),
  };
};
