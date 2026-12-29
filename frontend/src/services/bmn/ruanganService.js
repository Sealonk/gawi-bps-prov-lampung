import { ambil, ambilDaftar, hapus, kirim, ubah } from './bmnApi';

/** Daftar lengkap untuk Admin BMN, termasuk token QR publik. `status`: semua, aktif, atau nonaktif. */
export const getRuangans = (params) => ambilDaftar('/ruangans', params);

/** Ruangan aktif untuk isian formulir, terbuka bagi semua pegawai. */
export const getPilihanRuangan = (satker) => ambil('/ruangans/pilihan', { satuan_kerja_kode: satker });

export const simpanRuangan = (id, isi) => (id ? ubah(`/ruangans/${id}`, isi) : kirim('/ruangans', isi));

export const hapusRuangan = (id) => hapus(`/ruangans/${id}`);

/** Mengganti alamat QR pintu. Stiker lama langsung tidak berlaku. */
export const gantiTokenRuangan = (id) => kirim(`/ruangans/${id}/ganti-token`);
