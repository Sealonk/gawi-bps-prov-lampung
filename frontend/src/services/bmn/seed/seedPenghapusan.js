import { PEGAWAI_DEMO } from '../../../constants/bmnDemo.js';
import { addDaysIso, toIsoDate } from '../../../lib/dateUtils.js';

const [, , BIMA] = PEGAWAI_DEMO;

/** SK selesai (Meja NUP 40 dan Kursi NUP 103) dan satu draft (Meja NUP 41). */
export const buatSkAwal = () => [
  {
    id: 1,
    nomor_sk: 'SK-CONTOH/001',
    tanggal_sk: addDaysIso(toIsoDate(), -30),
    dokumen: { nama: 'sk-penghapusan-contoh.pdf', ukuran: 204800, tipe: 'application/pdf', contoh: true },
    barang_ids: [21, 25],
    status: 'selesai',
    dibuat_oleh: BIMA.nama,
    created_at: new Date(`${addDaysIso(toIsoDate(), -33)}T09:00:00`).toISOString(),
  },
  {
    id: 2,
    nomor_sk: 'SK-CONTOH/002',
    tanggal_sk: toIsoDate(),
    dokumen: null,
    barang_ids: [35],
    status: 'draf',
    dibuat_oleh: BIMA.nama,
    created_at: new Date().toISOString(),
  },
];
