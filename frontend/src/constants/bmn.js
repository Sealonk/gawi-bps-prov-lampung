/** Konstanta domain modul BMN. Nilainya harus sama dengan `App\Support\Bmn\BmnReferensi` di backend. */

/** Peran tampilan BMN, diturunkan dari role login lewat `useBmnPeran`. */
export const PERAN = { PEGAWAI: 'pegawai', ADMIN_TI: 'admin_ti', ADMIN_BMN: 'admin_bmn' };

/** Izin per peran. Pemeriksaan sebenarnya tetap dilakukan backend. */
const IZIN_PERAN = {
  [PERAN.PEGAWAI]: [],
  [PERAN.ADMIN_TI]: ['tindak_lanjut', 'rekomendasi_ti'],
  [PERAN.ADMIN_BMN]: ['data_master', 'tindak_lanjut', 'kelola_tiket', 'penghapusan', 'ganti_pemohon', 'lihat_semua'],
};

/** Superadmin merangkap Admin TI dan Admin BMN, jadi izinnya gabungan dari semua perannya. */
export const punyaIzin = (daftarPeran, izin) =>
  !izin || daftarPeran.some((peran) => IZIN_PERAN[peran]?.includes(izin));

export const KATEGORI = [
  { value: 'tik', label: 'TIK' },
  { value: 'non_tik', label: 'Non-TIK' },
];

/** Pilihan Tipe / Jenis Barang (field `jenis_bmn`), terpisah dari kategori TIK / Non-TIK. */
export const TIPE_BARANG = [
  'Laptop', 'PC Unit', 'Monitor', 'Printer', 'Scanner', 'Proyektor', 'Kamera', 'Tablet',
  'AC', 'Kursi', 'Meja', 'Lemari', 'Mobil Dinas', 'Motor Dinas', 'Lainnya',
];

export const KONDISI_BARANG = {
  BAIK: 'Baik',
  KENDALA: 'Baik - Ada Kendala',
  TIDAK_BISA: 'Baik - Tidak Bisa Digunakan',
  RUSAK_RINGAN: 'Rusak Ringan',
  RUSAK_BERAT: 'Rusak Berat',
};

/**
 * Lima status kondisi. `sakti` adalah padanan yang tercatat di SAKTI/SPIP: dua status
 * "Baik - ..." tetap Baik secara administratif.
 *
 * TODO(konfirmasi Pak Darma #6): penamaan final kelima status.
 */
export const KONDISI = [
  { value: KONDISI_BARANG.BAIK, sakti: 'Baik', warna: 'hijau', bisaDipinjam: true },
  { value: KONDISI_BARANG.KENDALA, sakti: 'Baik', warna: 'biru', bisaDipinjam: true },
  { value: KONDISI_BARANG.TIDAK_BISA, sakti: 'Baik', warna: 'ungu', bisaDipinjam: false },
  { value: KONDISI_BARANG.RUSAK_RINGAN, sakti: 'Rusak Ringan', warna: 'kuning', bisaDipinjam: false },
  { value: KONDISI_BARANG.RUSAK_BERAT, sakti: 'Rusak Berat', warna: 'merah', bisaDipinjam: false },
];
export const NILAI_KONDISI = KONDISI.map((k) => k.value);
export const infoKondisi = (kondisi) => KONDISI.find((k) => k.value === kondisi);
/** Kondisi yang boleh dilaporkan pegawai saat pengembalian. Rusak Ringan/Berat hanya lewat Admin BMN. */
export const KONDISI_KEMBALI = KONDISI.filter((k) => k.sakti === 'Baik').map((k) => k.value);

export const STATUS_PENGGUNAAN = {
  TERSEDIA: 'Tersedia / Siap Pakai',
  DIGUNAKAN: 'Digunakan Sendiri untuk Operasional',
  PEMELIHARAAN: 'Dalam Proses Pemeliharaan / Perbaikan',
  DISIMPAN: 'Disimpan di Gudang BMN',
  DIHAPUSKAN: 'Dihapuskan / Dimusnahkan',
};

export const POSISI = {
  DRAFT: 'draft',
  ADMIN_TI: 'admin_ti',
  ADMIN_BMN: 'admin_bmn',
  REKANAN: 'rekanan',
  DITUNDA: 'ditunda',
  SERAH_KEMBALI: 'serah_kembali',
  DIPINJAM: 'dipinjam',
  SELESAI: 'selesai',
};
export const LABEL_POSISI = {
  draft: 'Draft',
  admin_ti: 'Masih di Admin TI',
  admin_bmn: 'Masih di Admin BMN',
  rekanan: 'Masih di Rekanan',
  ditunda: 'Ditunda',
  serah_kembali: 'Kembali ke Admin BMN',
  dipinjam: 'Dipinjam',
  selesai: 'Selesai',
};

/** Hasil akhir perbaikan pada rekap dan detail. */
export const LABEL_HASIL = {
  selesai: 'Selesai diperbaiki',
  selesai_langsung: 'Selesai langsung oleh Admin BMN, tanpa rekanan',
  tidak_bisa_diperbaiki: 'Tidak bisa diperbaiki (Rusak Berat)',
  ditutup_kendala: 'Ditutup, kendala masih ada',
  ditutup_belum_bisa: 'Ditutup, belum bisa dipakai sementara',
};

/** Pilihan saat Admin BMN menutup tiket sendiri tanpa rekanan, beserta kondisi akhirnya. */
export const PENYELESAIAN = [
  { value: 'selesai_langsung', label: 'Selesai dan normal kembali', kondisi: KONDISI_BARANG.BAIK },
  { value: 'ditutup_kendala', label: 'Ditutup, belum diperbaiki (kendala masih ada)', kondisi: KONDISI_BARANG.KENDALA },
  { value: 'ditutup_belum_bisa', label: 'Ditutup, belum bisa dipakai sementara', kondisi: KONDISI_BARANG.TIDAK_BISA },
];

/** Nama kejadian pada histori dan galeri foto barang. */
export const LABEL_AKTIVITAS = {
  registrasi_awal: 'Barang didaftarkan',
  kondisi_berkala: 'Kondisi diperbarui',
  mutasi_pemegang: 'Ganti pemegang',
  perpindahan_lokasi: 'Barang berpindah',
  peminjaman: 'Dipinjam',
  pengembalian: 'Dikembalikan',
  pemeliharaan: 'Perbaikan',
  rekomendasi_ti: 'Rekomendasi Tim TI',
  serah_kembali: 'Diserahkan kembali',
  usulan_penghapusan: 'Usulan penghapusan',
  data_master: 'Data master diperbarui',
  penghapusan: 'Dihapuskan',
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
