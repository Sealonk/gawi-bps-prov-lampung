import { ambilDaftar, hapus, kirim, ubah } from './bmnApi';

// TODO(konfirmasi tim BMN #4): cakupan rekanan, hanya servis atau termasuk vendor pengadaan.

/** `status`: semua, aktif, atau nonaktif. */
export const getRekanans = (params) => ambilDaftar('/rekanans', params);

export const simpanRekanan = (id, isi) => (id ? ubah(`/rekanans/${id}`, isi) : kirim('/rekanans', isi));

export const hapusRekanan = (id) => hapus(`/rekanans/${id}`);
