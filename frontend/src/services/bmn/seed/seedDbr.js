import { labelRuangan, PEGAWAI_DEMO, RUANGAN } from '../../../constants/bmnDemo.js';

const [, , BIMA] = PEGAWAI_DEMO;
const RUANG_IPDS = RUANGAN.find((r) => r.id === 'L3-01');
const RUANG_PELAYANAN = RUANGAN.find((r) => r.id === 'L1-01');

const kolom = ({ id, nama_barang, jenis_bmn, merk, tipe, kode_barang, nup, nama_pengguna }) => ({
  id, nama_barang, jenis_bmn, merk, tipe, kode_barang, nup, kondisi: 'Baik', nama_pengguna,
});

const snapshot = (id, ruangan, periode, barangs, pdf = null) => ({
  id,
  ruangan_id: ruangan.id,
  periode,
  dibuat_oleh: BIMA.nama,
  dibuat_pada: new Date(`${periode}-28T10:00:00`).toISOString(),
  barangs: barangs.map(kolom),
  pdf,
});

/**
 * Snapshot contoh Januari dan Juni 2026. Isi Januari sengaja berbeda dari kondisi sekarang
 * untuk menunjukkan bahwa snapshot tidak ikut berubah saat barang pindah.
 */
export const buatSnapshotAwal = (barangs) => {
  const di = (ruangan) => barangs.filter((b) => !b.terkunci && b.lokasi_ruangan === labelRuangan(ruangan));
  const ipds = di(RUANG_IPDS);
  const pindahan = barangs.filter((b) => b.jenis_bmn === 'Proyektor');
  const pdf = { nama: 'DBR-Ruang-IPDS-Juni-2026.pdf', ukuran: 0, tipe: 'application/pdf', url: '/bmn-demo/dbr-contoh.pdf', diunggah_pada: '2026-06-30T03:00:00.000Z' };
  return [
    snapshot(1, RUANG_IPDS, '2026-01', [...ipds.slice(0, -2), ...pindahan]),
    snapshot(2, RUANG_IPDS, '2026-06', ipds, pdf),
    snapshot(3, RUANG_PELAYANAN, '2026-06', di(RUANG_PELAYANAN)),
  ];
};
