/**
 * Konstanta prototipe modul BMN.
 *
 * Peran di berkas ini HANYA simulasi untuk presentasi. Hak akses asli tetap diatur
 * oleh `constants/roles.js` dan backend.
 */

export const PERAN = { PEGAWAI: 'pegawai', ADMIN_TI: 'admin_ti', ADMIN_BMN: 'admin_bmn' };

// TODO(konfirmasi tim BMN #1): matriks peran dan izin di bawah belum final.
export const PROFIL_PERAN = {
  [PERAN.PEGAWAI]: {
    label: 'Pegawai Biasa',
    nama: 'Raka Adiwinata',
    nip: '900000000000000001',
    keterangan: 'Memantau, scan QR, dan membuat pengajuan',
    izin: [],
  },
  [PERAN.ADMIN_TI]: {
    label: 'Admin TI',
    nama: 'Sinta Mahardika',
    nip: '900000000000000002',
    keterangan: 'Memeriksa perbaikan TIK dan mengisi rekomendasi',
    izin: ['tindak_lanjut'],
  },
  [PERAN.ADMIN_BMN]: {
    label: 'Admin BMN',
    nama: 'Bima Prasetya',
    nip: '900000000000000003',
    keterangan: 'Akses penuh, termasuk data master dan penghapusan',
    izin: ['data_master', 'tindak_lanjut', 'penghapusan', 'ganti_pemohon', 'lihat_semua'],
  },
};

export const punyaIzin = (peran, izin) =>
  !izin || Boolean(PROFIL_PERAN[peran]?.izin.includes(izin));

/** Daftar pegawai fiktif untuk pilihan pemegang dan pemohon. */
export const PEGAWAI_DEMO = [
  ...Object.values(PROFIL_PERAN).map(({ nama, nip }) => ({ nama, nip })),
  { nama: 'Laras Kusumawardani', nip: '900000000000000004' },
  { nama: 'Dimas Anggoro', nip: '900000000000000005' },
  { nama: 'Nadia Puspita', nip: '900000000000000006' },
  { nama: 'Yoga Pratama', nip: '900000000000000007' },
];

export const RUANGAN_DEMO = [
  'Lantai 1 - Ruang Pelayanan',
  'Lantai 1 - Gudang BMN',
  'Lantai 2 - Ruang Umum',
  'Lantai 2 - Ruang Rapat',
  'Lantai 2 - Ruang Distribusi',
  'Lantai 3 - Ruang IPDS',
  'Lantai 3 - Ruang Produksi',
  'Lantai 3 - Aula',
];

export const KATEGORI = [
  { value: 'tik', label: 'TIK' },
  { value: 'non_tik', label: 'Non-TIK' },
];
export const KONDISI = ['Baik', 'Rusak Ringan', 'Rusak Berat'];

export const STATUS_PENGGUNAAN = {
  TERSEDIA: 'Tersedia / Siap Pakai',
  DIGUNAKAN: 'Digunakan Sendiri untuk Operasional',
  PEMELIHARAAN: 'Dalam Proses Pemeliharaan / Perbaikan',
  DIHAPUSKAN: 'Dihapuskan / Dimusnahkan',
};

export const POSISI = {
  DRAFT: 'draft',
  ADMIN_TI: 'admin_ti',
  ADMIN_BMN: 'admin_bmn',
  REKANAN: 'rekanan',
  DIPINJAM: 'dipinjam',
  SELESAI: 'selesai',
};
export const LABEL_POSISI = {
  draft: 'Draft',
  admin_ti: 'Masih di Admin TI',
  admin_bmn: 'Masih di Admin BMN',
  rekanan: 'Masih di Rekanan',
  dipinjam: 'Dipinjam',
  selesai: 'Selesai',
};

export const LABEL_STATUS = {
  draf: 'Draft',
  menunggu_persetujuan: 'Menunggu',
  disetujui: 'Diproses',
  ditolak: 'Ditolak',
  selesai: 'Selesai',
};

export const JENIS = {
  PEMELIHARAAN: 'pemeliharaan',
  PEMINJAMAN: 'peminjaman',
  PENGEMBALIAN: 'pengembalian',
  PENYERAHAN: 'penyerahan',
  PENGADAAN: 'pengadaan_baru',
};

/** Lima layanan pada Formulir Pengajuan BMN. `banyak`: boleh memilih lebih dari satu unit. */
export const LAYANAN = [
  {
    key: JENIS.PEMELIHARAAN,
    label: 'Pemeliharaan / Perbaikan',
    singkat: 'Perbaikan',
    deskripsi: 'Barang rusak atau perlu servis. Satu barang untuk satu formulir.',
    banyak: false,
  },
  {
    key: JENIS.PEMINJAMAN,
    label: 'Peminjaman / Penggunaan Sementara',
    singkat: 'Peminjaman',
    deskripsi: 'Memakai barang untuk sementara. Bisa beberapa barang sekaligus.',
    banyak: true,
  },
  {
    key: JENIS.PENGEMBALIAN,
    label: 'Pengembalian',
    singkat: 'Pengembalian',
    deskripsi: 'Mengembalikan barang pinjaman beserta kondisi fisiknya.',
    banyak: true,
  },
  {
    // TODO(konfirmasi tim BMN #2): nama final "Penyerahan" atau "Pindah Kepemilikan".
    key: JENIS.PENYERAHAN,
    label: 'Penyerahan / Pindah Kepemilikan',
    singkat: 'Penyerahan',
    deskripsi: 'Ganti pemegang atau pindah lokasi secara permanen, lebih dari 1 bulan.',
    banyak: true,
  },
  {
    key: JENIS.PENGADAAN,
    label: 'Usulan Kebutuhan / Pengadaan Baru',
    singkat: 'Usulan Baru',
    deskripsi: 'Mengusulkan barang yang belum dimiliki kantor. Diisi manual.',
    banyak: false,
  },
];
export const LABEL_JENIS = Object.fromEntries(LAYANAN.map((l) => [l.key, l.singkat]));

/** Jenis pengajuan yang menghasilkan dokumen serah terima (BAST). */
export const JENIS_BERBAST = [JENIS.PEMINJAMAN, JENIS.PENGEMBALIAN, JENIS.PENYERAHAN];

// TODO(konfirmasi tim BMN #5): apakah batas 5 hari kerja berlaku untuk semua jenis
// pengajuan, atau khusus perbaikan/rekanan. Sementara berlaku seragam.
export const SLA_HARI_KERJA = 5;

/** Libur nasional format YYYY-MM-DD. Isi sesuai SKB resmi; kosong berarti hanya akhir pekan yang dilewati. */
export const HARI_LIBUR = [];
