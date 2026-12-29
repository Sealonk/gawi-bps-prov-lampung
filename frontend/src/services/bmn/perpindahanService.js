import { ambil, kirim } from './bmnApi';

/**
 * Melaporkan perpindahan permanen (lebih dari 1 bulan). Pemegang tidak berubah di sini.
 * Laporan pegawai menunggu persetujuan Admin BMN; laporan Admin BMN langsung berlaku.
 */
export const laporkanPerpindahan = (barangId, { ruangan_id, catatan, metode = 'manual' }) =>
  kirim(`/barangs/${barangId}/perpindahan`, { ruangan_id, catatan, metode });

export const getPerpindahanMenunggu = () => ambil('/perpindahans');

export const setujuiPerpindahan = (id) => kirim(`/perpindahans/${id}/setujui`);

export const tolakPerpindahan = (id, alasan) => kirim(`/perpindahans/${id}/tolak`, { alasan });
