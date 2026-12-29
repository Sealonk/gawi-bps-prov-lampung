import { JENIS, LAYANAN } from '../../../../constants/bmn';

/** Memeriksa isian wajib per layanan. Mengembalikan pesan kesalahan per field. */
export const periksaFormulir = (form) => {
  const errors = {};
  const layanan = LAYANAN.find((l) => l.key === form.jenis_pengajuan);
  if (!layanan) return { jenis_pengajuan: 'Pilih jenis layanan.' };

  // Akun tanpa data pegawai tidak punya NIP, tetapi tetap dapat mengajukan atas namanya sendiri
  if (!form.pemohon_nama) errors.pemohon_nip_baru = 'Pemohon wajib dipilih.';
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

/** Berkas yang dipilih di formulir dan nama isiannya di server. */
const BERKAS = { file_lampiran: 'file_lampiran_id', foto_barang: 'foto_barang_id', foto_nup: 'foto_nup_id' };
const FIELD_KIRIM = [
  'jenis_pengajuan', 'satuan_kerja_kode', 'pemohon_nip_baru', 'keperluan', 'daftar_barang_ids', 'kondisi_kembali',
  'target_pemegang_nip', 'target_ruangan_id', 'nama_barang', 'kategori', 'merk_tipe', 'jumlah',
];

/** Isi formulir dalam bentuk yang diterima server. Berkas cukup dikirim ID-nya. */
export const keKiriman = (form) => ({
  ...Object.fromEntries(FIELD_KIRIM.map((key) => [key, form[key]])),
  ...Object.fromEntries(Object.entries(BERKAS).map(([key, field]) => [field, form[key]?.id ?? null])),
});

/** Kebalikannya: pesan kesalahan server dipasangkan ke isian di formulir. */
export const galatDariServer = (errors) =>
  Object.fromEntries(
    Object.entries(errors).map(([kunci, pesan]) => {
      const field = kunci.split('.')[0];
      const berkas = Object.keys(BERKAS).find((key) => BERKAS[key] === field);
      return [berkas ?? field, pesan];
    })
  );
