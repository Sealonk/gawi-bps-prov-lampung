import { POSISI } from '../../constants/bmn';
import { ambil, ambilBlob, ambilDaftar, hapus, kirim, simpanKePerangkat, ubah } from './bmnApi';

/** Kelompok tab pada daftar pengajuan. */
export const kelompokPengajuan = (p) => {
  if (p.status === 'draf' || p.status === 'ditolak') return p.status;
  if (p.posisi === POSISI.DIPINJAM || p.posisi === POSISI.SELESAI) return p.posisi;
  return 'proses';
};

export const getPengajuans = (params) => ambilDaftar('/pengajuans', params);

export const getPengajuan = (id) => ambil(`/pengajuans/${id}`);

/** Draft hanya dapat dilanjutkan oleh pembuatnya. */
export const getDraft = (id) => ambil(`/pengajuans/${id}/draft`);

export const simpanDraft = (id, form) => (id ? ubah(`/pengajuans/${id}`, form) : kirim('/pengajuans', form));

export const hapusDraft = (id) => hapus(`/pengajuans/${id}`);

export const kirimPengajuan = (id, form) => kirim(id ? `/pengajuans/${id}/kirim` : '/pengajuans/kirim', form);

/** Barang yang sedang dipinjam seorang pegawai dan belum dikembalikan. */
export const getPinjamanAktif = (nip) => ambil('/pengajuans/pinjaman-aktif', { nip });

/** Dokumen serah terima resmi dalam PDF. */
export const unduhBast = async (pengajuan) =>
  simpanKePerangkat(await ambilBlob(`/bmn/pengajuans/${pengajuan.id}/bast`), `${pengajuan.bast_nomor ?? pengajuan.nomor_pengajuan}.pdf`);
