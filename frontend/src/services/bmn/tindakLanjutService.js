import { ambilDaftar, kirim } from './bmnApi';

export const getTindakLanjuts = ({ hanyaLewat, ...params } = {}) =>
  ambilDaftar('/tindak-lanjut', { ...params, hanya_lewat: hanyaLewat || undefined });

/** Menyetujui pengajuan selain perbaikan. Nomor BAST dibuat otomatis bila `bast_nomor` kosong. */
export const setujuiPengajuan = (id, { catatan, bast_nomor: bastNomor }) =>
  kirim(`/tindak-lanjut/${id}/setujui`, { catatan, bast_nomor: bastNomor });

// TODO(konfirmasi tim BMN #3): apakah status Ditolak diperlukan di semua alur.
export const tolakPengajuan = (id, alasan) => kirim(`/tindak-lanjut/${id}/tolak`, { alasan });
