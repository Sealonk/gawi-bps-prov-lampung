import { JENIS, LAYANAN } from '../../../../constants/bmnDemo.js';

/** Memeriksa isian wajib per layanan. Mengembalikan pesan kesalahan per field. */
export const periksaFormulir = (form) => {
  const errors = {};
  const layanan = LAYANAN.find((l) => l.key === form.jenis_pengajuan);
  if (!layanan) return { jenis_pengajuan: 'Pilih jenis layanan.' };

  if (!form.pemohon_nip_baru) errors.pemohon_nip_baru = 'Pemohon wajib dipilih.';
  if (!form.keperluan?.trim()) errors.keperluan = 'Keperluan wajib diisi.';

  if (layanan.key === JENIS.PENGADAAN) {
    if (!form.nama_barang?.trim()) errors.nama_barang = 'Nama barang yang diusulkan wajib diisi.';
    if (!Number.isInteger(Number(form.jumlah)) || Number(form.jumlah) < 1) errors.jumlah = 'Jumlah minimal 1.';
    return errors;
  }

  if (form.daftar_barang_ids.length === 0) errors.daftar_barang_ids = 'Pilih minimal satu barang.';
  if (!layanan.banyak && form.daftar_barang_ids.length > 1) errors.daftar_barang_ids = 'Perbaikan hanya untuk satu barang per formulir.';
  if (layanan.key === JENIS.PEMELIHARAAN) {
    if (!form.foto_barang) errors.foto_barang = 'Foto barang / kerusakan wajib diunggah.';
    if (!form.foto_nup) errors.foto_nup = 'Foto stiker NUP wajib diunggah.';
  }
  if (layanan.key === JENIS.PENGEMBALIAN && form.daftar_barang_ids.some((id) => !form.kondisi_kembali?.[id])) {
    errors.kondisi_kembali = 'Isi kondisi fisik setiap barang yang dikembalikan.';
  }
  if (layanan.key === JENIS.PENYERAHAN && !form.target_pemegang_nip) {
    errors.target_pemegang_nip = 'Pemegang baru wajib dipilih.';
  }
  return errors;
};
