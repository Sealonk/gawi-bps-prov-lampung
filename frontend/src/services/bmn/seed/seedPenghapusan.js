import { PEGAWAI_DEMO } from '../../../constants/bmnDemo.js';
import { addDaysIso, toIsoDate } from '../../../lib/dateUtils.js';

const [, , BIMA] = PEGAWAI_DEMO;

/** Satu SK kolektif yang sudah selesai: Meja NUP 40 dan Kursi NUP 103. */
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
];
