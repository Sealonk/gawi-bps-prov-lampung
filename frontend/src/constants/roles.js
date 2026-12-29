/**
 * Konfigurasi terpusat seluruh nama role dan grup hak akses (RBAC) GAWI App.
 *
 * Untuk menambah/mengubah role yang diizinkan mengakses suatu fitur,
 * cukup ubah daftar grup terkait di file ini tanpa perlu mencari di seluruh kode.
 *
 * Catatan: `checkRole()` di `@/utils/roleHelper.js` secara otomatis mendukung:
 * - Wildcard suffix: '*admin', '*superadmin'
 * - Wildcard prefix: 'informasi-*', 'perjadin-*'
 * - Bypass otomatis untuk semua role berakhiran 'superadmin' atau 'Super Admin'
 */

export const ROLES = {
    // Pola wildcard umum
    ANY_SUPERADMIN: '*superadmin',
    ANY_ADMIN: '*admin',
    ANY_OPERATOR: '*operator',
    SUPERADMIN: 'superadmin',
    SUPER_ADMIN_LABEL: 'Super Admin',
    ADMIN: 'admin',
    ADMIN_LABEL: 'Admin',

    // General
    GENERAL_SUPERADMIN: 'general-superadmin',
    GENERAL_ADMIN: 'general-admin',
    GENERAL_KEPALA: 'general-kepala',
    GENERAL_OPERATOR_KEUANGAN: 'general-operator-keuangan',

    // Perjalanan Dinas & Penugasan
    PERJADIN_SUPERADMIN: 'perjadin-superadmin',
    PERJADIN_ADMIN: 'perjadin-admin',
    PERJADIN_KEPALA: 'perjadin-kepala',
    PERJADIN_PPK: 'perjadin-ppk',
    PERJADIN_SDM: 'perjadin-sdm',
    PERJADIN_OPERATOR: 'perjadin-operator',
    PERJADIN_OPERATOR_KEUANGAN: 'perjadin-operator-keuangan',

    // Rapat & Zoom
    RAPAT_SUPERADMIN: 'rapat-superadmin',
    RAPAT_ADMIN: 'rapat-admin',
    RAPAT_KEPALA: 'rapat-kepala',
    RAPAT_OPERATOR: 'rapat-operator',
    RAPAT_OPERATOR_TI: 'rapat-operator-ti',
    RAPAT_OPERATOR_UMUM: 'rapat-operator-umum',
    ZOOM_KEPALA: 'zoom-kepala',

    // Keuangan
    KEUANGAN_SUPERADMIN: 'keuangan-superadmin',
    KEUANGAN_ADMIN: 'keuangan-admin',
    KEUANGAN_OPERATOR_NOTIFIKASI: 'keuangan-operator-notifikasi',
    KEUANGAN_SUPERVISOR: 'keuangan-supervisor',

    // Informasi
    INFORMASI_ANY: 'informasi-*',
    INFORMASI_SUPERADMIN: 'informasi-superadmin',
    INFORMASI_ADMIN: 'informasi-admin',
    INFORMASI_OPERATOR: 'informasi-operator',

    // BMN (Barang Milik Negara)
    BMN_SUPERADMIN: 'bmn-superadmin',
    BMN_ADMIN: 'bmn-admin',
    BMN_OPERATOR_TI: 'bmn-operator-ti',

    // Aktivitas Pegawai
    AKTIVITAS_SUPERADMIN: 'aktivitas-superadmin',
    AKTIVITAS_ADMIN: 'aktivitas-admin',
    AKTIVITAS_KEPALA: 'aktivitas-kepala',
    AKTIVITAS_OPERATOR: 'aktivitas-operator',

    // Dokumen / Arsip
    DOKUMEN_SUPERADMIN: 'dokumen-superadmin',
    DOKUMEN_ADMIN: 'dokumen-admin',
    DOKUMEN_KEPALA: 'dokumen-kepala',
    DOKUMEN_ARSIPARIS: 'dokumen-arsiparis',
    DOKUMEN_OPERATOR: 'dokumen-operator',
};

// =========================================================================
// GRUP ROLE PER MODUL / FITUR
// =========================================================================

/** Hanya Superadmin (Pengaturan Aplikasi, Tema, Backup, Roles, Permissions). */
export const SUPERADMIN_ROLES = [ROLES.ANY_SUPERADMIN];

/** Admin dan Superadmin lintas modul. */
export const ADMIN_ROLES = [ROLES.ANY_SUPERADMIN, ROLES.ANY_ADMIN];

/** Admin, Superadmin, dan role 'admin' eksplisit. */
export const ALL_ADMIN_ROLES = [ROLES.ANY_SUPERADMIN, ROLES.ANY_ADMIN, ROLES.ADMIN];

/** Role Kepala yang dikecualikan dari Surat Tugas, Rincian Biaya, & Master Data tertentu. */
export const KEPALA_EXCLUDED_ROLES = [
    ROLES.GENERAL_KEPALA,
    ROLES.PERJADIN_KEPALA,
    ROLES.ZOOM_KEPALA,
];

/** Role Kepala yang dikecualikan dari modul Rapat. */
export const RAPAT_KEPALA_EXCLUDED_ROLES = [
    ROLES.GENERAL_KEPALA,
    ROLES.PERJADIN_KEPALA,
    ROLES.RAPAT_KEPALA,
];

// --- Modul Penugasan & Perjalanan Dinas ---

/** Role yang dapat mengelola aksi Permohonan Penugasan. */
export const PERMOHONAN_PENUGASAN_ROLES = [
    ROLES.PERJADIN_OPERATOR,
    ROLES.PERJADIN_OPERATOR_KEUANGAN,
    ROLES.PERJADIN_PPK,
];

/** Role admin penuh pada modul Permohonan & Perjalanan Dinas. */
export const PERJADIN_ADMIN_ROLES = [
    ROLES.ANY_SUPERADMIN,
    ROLES.ANY_ADMIN,
    ROLES.PERJADIN_SUPERADMIN,
    ROLES.PERJADIN_ADMIN,
    ROLES.GENERAL_SUPERADMIN,
];

/** Role yang dapat melihat dan memproses menu Rincian Biaya. */
export const RINCIAN_BIAYA_ROLES = [
    ROLES.PERJADIN_SUPERADMIN,
    ROLES.PERJADIN_PPK,
    ROLES.PERJADIN_OPERATOR_KEUANGAN,
];

/** Role yang dapat mengubah Rincian Biaya setelah status selesai. */
export const RINCIAN_BIAYA_EDIT_AFTER_FINISH_ROLES = [
    ROLES.PERJADIN_OPERATOR_KEUANGAN,
    ROLES.PERJADIN_SUPERADMIN,
];

/** Role khusus yang dapat menambahkan/mengelola Uang Representatif pada Rincian Biaya. */
export const RINCIAN_BIAYA_UANG_REPRESENTATIF_ROLES = [
    ROLES.PERJADIN_OPERATOR_KEUANGAN,
];

// --- Modul Aktivitas Pegawai ---

/** Role superadmin Aktivitas Pegawai (akses lintas seluruh satuan kerja + CRUD). */
export const AKTIVITAS_SUPERADMIN_ROLES = [
    ROLES.AKTIVITAS_SUPERADMIN,
    ROLES.ANY_SUPERADMIN,
];

/** Role admin Aktivitas Pegawai (akses CRUD seluruh pegawai pada satkernya). */
export const AKTIVITAS_ADMIN_ROLES = [
    ROLES.AKTIVITAS_SUPERADMIN,
    ROLES.AKTIVITAS_ADMIN,
    ROLES.ANY_ADMIN,
];

/** Seluruh role yang berhak mengakses menu Aktivitas Pegawai. */
export const AKTIVITAS_ACCESS_ROLES = [
    ROLES.AKTIVITAS_SUPERADMIN,
    ROLES.AKTIVITAS_ADMIN,
    ROLES.AKTIVITAS_KEPALA,
    ROLES.AKTIVITAS_OPERATOR,
    ROLES.ANY_ADMIN,
];

// --- Modul Master Data ---

/** Role untuk akses halaman Master Akun Bank & Jabatan Perjadin. */
export const MASTER_PERJADIN_ROLES = [
    ROLES.ANY_SUPERADMIN,
    ROLES.ANY_ADMIN,
    ROLES.PERJADIN_PPK,
    ROLES.PERJADIN_OPERATOR_KEUANGAN,
];

/** Role operator/PPK yang hanya diizinkan menambah data pada Master Akun Bank & Jabatan Perjadin. */
export const MASTER_PERJADIN_TAMBAH_ONLY_ROLES = [
    ROLES.PERJADIN_OPERATOR,
    ROLES.PERJADIN_PPK,
    ROLES.PERJADIN_OPERATOR_KEUANGAN,
];

/** Role yang dapat mengelola (CRUD) Master Stakeholder. */
export const MASTER_STAKEHOLDER_MANAGE_ROLES = [
    ROLES.ANY_SUPERADMIN,
    ROLES.ANY_ADMIN,
    ROLES.KEUANGAN_SUPERADMIN,
    ROLES.KEUANGAN_ADMIN,
    ROLES.KEUANGAN_OPERATOR_NOTIFIKASI,
    ROLES.RAPAT_SUPERADMIN,
    ROLES.RAPAT_ADMIN,
    ROLES.PERJADIN_SUPERADMIN,
    ROLES.PERJADIN_ADMIN,
];

/** Role untuk akses halaman Master Informasi. */
export const INFORMASI_ROLES = [
    ROLES.ANY_SUPERADMIN,
    ROLES.ANY_ADMIN,
    ROLES.INFORMASI_ANY,
];

// --- Modul Rapat ---

/** Role admin pengelola Booking & Tindak Lanjut Rapat. */
export const RAPAT_ADMIN_ROLES = [
    ROLES.RAPAT_SUPERADMIN,
    ROLES.RAPAT_ADMIN,
];

/** Role admin rapat atau superadmin global. */
export const RAPAT_ADMIN_OR_SUPERADMIN_ROLES = [
    ROLES.ANY_SUPERADMIN,
    ROLES.RAPAT_SUPERADMIN,
    ROLES.RAPAT_ADMIN,
];

export const RAPAT_OPERATOR_TI_ROLES = [
    ROLES.ANY_SUPERADMIN,
    ROLES.ANY_ADMIN,
    ROLES.ADMIN,
    ROLES.RAPAT_OPERATOR_TI,
];
export const RAPAT_OPERATOR_UMUM_ROLES = [
    ROLES.ANY_SUPERADMIN,
    ROLES.ANY_ADMIN,
    ROLES.ADMIN,
    ROLES.RAPAT_OPERATOR_UMUM,
];

// --- Modul BMN, Keuangan, & Dokumentasi ---

/** Admin BMN: data master, persetujuan, DBR, dan penghapusan. Sama dengan grup `bmn_admin` di backend. */
export const BMN_ADMIN_ROLES = [
    ROLES.BMN_SUPERADMIN,
    ROLES.BMN_ADMIN,
    ROLES.ANY_SUPERADMIN,
    ROLES.SUPERADMIN,
    ROLES.SUPER_ADMIN_LABEL,
];

/** Admin TI pada BMN: mengisi rekomendasi perbaikan TIK. Sama dengan grup `bmn_ti` di backend. */
export const BMN_TI_ROLES = [
    ROLES.BMN_SUPERADMIN,
    ROLES.BMN_OPERATOR_TI,
    ROLES.ANY_SUPERADMIN,
    ROLES.SUPERADMIN,
    ROLES.SUPER_ADMIN_LABEL,
];

/** Petugas yang membuka halaman Tindak Lanjut BMN. */
export const BMN_TINDAK_LANJUT_ROLES = [...BMN_ADMIN_ROLES, ROLES.BMN_OPERATOR_TI];

/** Role untuk modul Notifikasi Keuangan. */
export const KEUANGAN_NOTIFIKASI_ROLES = [
    ROLES.ANY_SUPERADMIN,
    ROLES.ANY_ADMIN,
    ROLES.ADMIN,
    ROLES.KEUANGAN_SUPERADMIN,
    ROLES.KEUANGAN_ADMIN,
    ROLES.KEUANGAN_OPERATOR_NOTIFIKASI,
    ROLES.KEUANGAN_SUPERVISOR,
    ROLES.PERJADIN_OPERATOR_KEUANGAN,
];

/** Role pengelola panduan & dokumentasi. */
export const PANDUAN_MANAGE_ROLES = [
    ROLES.GENERAL_SUPERADMIN,
    ROLES.GENERAL_ADMIN,
    ROLES.ANY_SUPERADMIN,
    ROLES.ANY_ADMIN,
];

/** Role admin wildcard lintas modul (`*admin`, superadmin tetap bypass otomatis di checkRole). */
export const ANY_ADMIN_ROLES = [ROLES.ANY_ADMIN];

/** Role operator keuangan yang dapat mengelola Master Data (Pegawai, Mitra, Stakeholder) sesuai satker. */
export const MASTER_OPERATOR_KEUANGAN_ROLES = [
    ROLES.PERJADIN_OPERATOR_KEUANGAN,
    ROLES.GENERAL_OPERATOR_KEUANGAN,
];

/** Role yang diizinkan mengelola (CRUD, Import, Export) Master Data Pegawai, Mitra, dan Stakeholder. */
export const MASTER_DATA_MANAGE_ROLES = [
    ...ALL_ADMIN_ROLES,
    ...MASTER_OPERATOR_KEUANGAN_ROLES,
];

/** Role superadmin eksplisit (untuk pengecekan bypass AuthProvider). */
export const SUPERADMIN_EXACT_ROLES = [
    ROLES.SUPERADMIN,
    ROLES.GENERAL_SUPERADMIN,
    ROLES.SUPER_ADMIN_LABEL,
];

/** Role superadmin umum pada Header. */
export const GENERAL_SUPERADMIN_ROLES = [
    ROLES.GENERAL_SUPERADMIN,
    ROLES.SUPERADMIN,
];

/** Role yang berhak mengakses pengajuan Dokumen / Arsip. */
export const DOKUMEN_PENGAJUAN_ROLES = [
    ROLES.DOKUMEN_SUPERADMIN,
    ROLES.DOKUMEN_ADMIN,
    ROLES.DOKUMEN_OPERATOR,
];

/** Role admin yang dapat memverifikasi seluruh permohonan perjalanan dinas. */
export const PERJADIN_VERIFY_ADMIN_ROLES = [
    ROLES.PERJADIN_SUPERADMIN,
    ROLES.PERJADIN_ADMIN,
    ROLES.GENERAL_SUPERADMIN,
];

/** Role yang diizinkan mengakses halaman verifikasi permohonan perjalanan dinas. */
export const PERJADIN_VERIFY_ALLOWED_ROLES = [
    ROLES.PERJADIN_SUPERADMIN,
    ROLES.PERJADIN_ADMIN,
    ROLES.PERJADIN_PPK,
    ROLES.PERJADIN_SDM,
    ROLES.GENERAL_SUPERADMIN,
];

/** Role PPK Perjalanan Dinas. */
export const PERJADIN_PPK_ROLES = [ROLES.PERJADIN_PPK];

/** Role SDM Perjalanan Dinas. */
export const PERJADIN_SDM_ROLES = [ROLES.PERJADIN_SDM];

/** Role admin khusus Surat Tugas. */
export const SURAT_TUGAS_ADMIN_ROLES = [
    ROLES.PERJADIN_ADMIN,
    ROLES.PERJADIN_SUPERADMIN,
];

/** Role yang dapat mengubah status kehadiran pada detail Surat Tugas. */
export const SURAT_TUGAS_KEHADIRAN_ROLES = [
    ROLES.ANY_SUPERADMIN,
    ROLES.ANY_ADMIN,
    ROLES.PERJADIN_PPK,
];

/** Role operator & superadmin untuk melihat aksi Laporan Perjalanan Dinas. */
export const LAPORAN_OPERATOR_ROLES = [
    ROLES.ANY_OPERATOR,
    ROLES.ANY_SUPERADMIN,
];

/** Role admin untuk Tindak Lanjut Rapat. */
export const RAPAT_TINDAK_LANJUT_ADMIN_ROLES = [
    ROLES.RAPAT_SUPERADMIN,
    ROLES.RAPAT_ADMIN,
    ROLES.SUPERADMIN,
];

/** Role yang dapat mengubah template pada Notifikasi Keuangan. */
export const KEUANGAN_NOTIFIKASI_ACTION_ROLES = [
    ROLES.KEUANGAN_OPERATOR_NOTIFIKASI,
    ROLES.KEUANGAN_SUPERADMIN,
    ROLES.KEUANGAN_ADMIN,
    ROLES.PERJADIN_OPERATOR_KEUANGAN,
];

/** Role khusus keuangan untuk visibilitas menu Sidebar. */
export const KEUANGAN_NOTIFIKASI_SIDEBAR_ROLES = [
    ROLES.KEUANGAN_SUPERADMIN,
    ROLES.KEUANGAN_ADMIN,
    ROLES.KEUANGAN_OPERATOR_NOTIFIKASI,
    ROLES.KEUANGAN_SUPERVISOR,
];

/** Role admin untuk Master Informasi. */
export const INFORMASI_ADMIN_ROLES = [
    ROLES.INFORMASI_SUPERADMIN,
    ROLES.INFORMASI_ADMIN,
    ROLES.ANY_SUPERADMIN,
    ROLES.ANY_ADMIN,
];
