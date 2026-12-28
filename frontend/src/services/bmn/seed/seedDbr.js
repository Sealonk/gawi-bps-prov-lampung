import { labelRuangan, PEGAWAI_DEMO, RUANGAN } from '../../../constants/bmnDemo.js';

const [, , BIMA] = PEGAWAI_DEMO;
const RUANG_IPDS = RUANGAN.find((r) => r.id === 'L3-01');
const RUANG_PELAYANAN = RUANGAN.find((r) => r.id === 'L1-01');
/** Monitor NUP 9: saat snapshot masih Baik di Ruang IPDS, sekarang Rusak Berat di Gudang BMN. */
const SUDAH_BERUBAH = 31;

const kolom = ({ id, nama_barang, jenis_bmn, merk, tipe, kode_barang, nup, nama_pengguna }) => ({
  id, nama_barang, jenis_bmn, merk, tipe, kode_barang, nup, kondisi: 'Baik',
  // Pemegang Monitor NUP 9 sebelum ditarik ke gudang
  nama_pengguna: id === SUDAH_BERUBAH ? PEGAWAI_DEMO[1].nama : nama_pengguna,
});

const snapshot = (id, ruangan, periode, dibuat, barangs, pdf = null) => ({
  id,
  ruangan_id: ruangan.id,
  periode,
  dibuat_oleh: BIMA.nama,
  dibuat_pada: new Date(`${dibuat}T10:00:00`).toISOString(),
  barangs: barangs.map(kolom),
  pdf,
});

/**
 * Snapshot contoh 2026: satu periode custom (Januari) dan dua triwulan. Isinya sengaja berbeda
 * dari sekarang untuk menunjukkan bahwa snapshot tidak ikut berubah.
 */
export const buatSnapshotAwal = (barangs) => {
  const di = (ruangan) => barangs.filter((b) => !b.terkunci && b.lokasi_ruangan === labelRuangan(ruangan));
  const pindahan = barangs.filter((b) => b.jenis_bmn === 'Proyektor');
  const ipds = [...di(RUANG_IPDS), barangs.find((b) => b.id === SUDAH_BERUBAH)];
  const pdf = { nama: 'DBR-Ruang-IPDS-Triwulan-II-2026.pdf', ukuran: 0, tipe: 'application/pdf', url: '/bmn-demo/dbr-contoh.pdf', diunggah_pada: '2026-06-30T03:00:00.000Z' };
  return [
    snapshot(1, RUANG_IPDS, '2026-01', '2026-01-28', [...di(RUANG_IPDS).slice(0, -2), ...pindahan]),
    snapshot(2, RUANG_IPDS, '2026-T2', '2026-06-29', ipds, pdf),
    snapshot(3, RUANG_PELAYANAN, '2026-T3', '2026-09-30', di(RUANG_PELAYANAN)),
    snapshot(4, RUANG_IPDS, '2026-T3', '2026-09-30', ipds),
  ];
};
