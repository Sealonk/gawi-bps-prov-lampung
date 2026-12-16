import { MASTER_AND_CONFIG_SEARCH_ITEMS } from './searchMasterConfigItems';
import { ROLES } from '../../../constants/roles';

/**
 * Helper konteks role untuk menentukan izin akses item pada QuickSearchModal.
 */
export const getRoleContext = (user) => {
  const roleNames = Array.isArray(user?.roles)
    ? user.roles.map((r) => (typeof r === 'string' ? r : r.name))
    : [];
  const hasRoleSuffix = (suffix) => roleNames.some((r) => typeof r === 'string' && r.endsWith(suffix));
  const isSuperAdmin =
    roleNames.some((r) => typeof r === 'string' && r.endsWith(ROLES.SUPERADMIN)) ||
    roleNames.includes(ROLES.SUPER_ADMIN_LABEL);

  return {
    isSuperAdmin,
    isAdmin: hasRoleSuffix('-admin') && !isSuperAdmin,
    isKepala: hasRoleSuffix('-kepala'),
    isPPK: hasRoleSuffix('-ppk'),
    hasPerjadinRole: roleNames.some((r) => typeof r === 'string' && r.startsWith('perjadin-')),
    isPerjadinKepala: roleNames.includes(ROLES.PERJADIN_KEPALA),
    isPerjadinOperator: roleNames.includes(ROLES.PERJADIN_OPERATOR),
    isPerjadinPpk: roleNames.includes(ROLES.PERJADIN_PPK),
    isPerjadinOperatorKeuangan: roleNames.includes(ROLES.PERJADIN_OPERATOR_KEUANGAN),
    hasRapatRole: roleNames.some((r) => typeof r === 'string' && r.startsWith('rapat-')),
    isRapatOperator: roleNames.includes(ROLES.RAPAT_OPERATOR),
    isRapatSuperAdmin: roleNames.includes(ROLES.RAPAT_SUPERADMIN),
    hasDokumenRole: roleNames.some((r) => typeof r === 'string' && r.startsWith('dokumen-')),
    hasInformasiRole: roleNames.some((r) => typeof r === 'string' && r.startsWith('informasi-'))
  };
};

/**
 * Seluruh item indeks pencarian cepat (QuickSearchModal).
 */
export const ALL_SEARCH_ITEMS = [
  // Jalan Pintas Cepat
  {
    id: 'shortcut-permohonan-baru', title: 'Buat Permohonan Baru',
    description: 'Ajukan permohonan penugasan perjalanan dinas baru', category: 'Jalan Pintas Cepat',
    path: '/penugasan/permohonan/create', icon: 'add_circle', badge: 'Aksi Cepat',
    keywords: ['buat', 'tambah', 'permohonan', 'baru', 'penugasan', 'ajukan'],
    canAccess: (ctx) => !ctx.isPerjadinKepala
  },
  {
    id: 'shortcut-surat-tugas-baru', title: 'Buat Surat Tugas',
    description: 'Terbitkan surat tugas baru untuk pegawai/mitra', category: 'Jalan Pintas Cepat',
    path: '/penugasan/surat-tugas/create', icon: 'post_add', badge: 'Aksi Cepat',
    keywords: ['buat', 'surat', 'tugas', 'baru', 'st', 'terbitkan'],
    canAccess: (ctx) => !ctx.isKepala
  },
  {
    id: 'shortcut-booking-rapat', title: 'Booking Ruangan Rapat',
    description: 'Reservasi ruangan rapat internal atau eksternal', category: 'Jalan Pintas Cepat',
    path: '/rapat/booking/create', icon: 'meeting_room', badge: 'Aksi Cepat',
    keywords: ['booking', 'ruangan', 'rapat', 'reservasi', 'jadwal'],
    canAccess: (ctx) => !ctx.isKepala
  },
  {
    id: 'shortcut-laporan-baru', title: 'Buat Laporan Perjadin',
    description: 'Unggah laporan kegiatan hasil perjalanan dinas', category: 'Jalan Pintas Cepat',
    path: '/perjalanan-dinas/laporan/create', icon: 'note_add', badge: 'Aksi Cepat',
    keywords: ['laporan', 'perjadin', 'buat', 'hasil', 'perjalanan'],
    canAccess: () => true
  },
  {
    id: 'shortcut-surat-masuk', title: 'Pengajuan Surat Masuk',
    description: 'Ajukan dan registrasi dokumen surat masuk', category: 'Jalan Pintas Cepat',
    path: '/dokumen/pengajuan/surat-masuk', icon: 'move_to_inbox', badge: 'Arsip',
    keywords: ['surat', 'masuk', 'dokumen', 'arsip', 'registrasi'],
    canAccess: (ctx) => ctx.hasDokumenRole || ctx.isSuperAdmin
  },
  {
    id: 'shortcut-surat-keluar', title: 'Pengajuan Surat Keluar',
    description: 'Registrasi nomor dan dokumen surat keluar', category: 'Jalan Pintas Cepat',
    path: '/dokumen/pengajuan/surat-keluar', icon: 'outbox', badge: 'Arsip',
    keywords: ['surat', 'keluar', 'dokumen', 'nomor'],
    canAccess: (ctx) => ctx.hasDokumenRole || ctx.isSuperAdmin
  },
  {
    id: 'shortcut-tema-warna', title: 'Pengaturan Tema Warna',
    description: 'Kustomisasi warna antarmuka & mode pencahayaan', category: 'Jalan Pintas Cepat',
    path: '/pengaturan/theme', icon: 'palette', badge: 'Tampilan',
    keywords: ['tema', 'warna', 'theme', 'color', 'dark', 'light', 'mode'],
    canAccess: (ctx) => ctx.isSuperAdmin
  },
  {
    id: 'shortcut-profil-saya', title: 'Profil Saya',
    description: 'Kelola informasi profil akun dan data pegawai', category: 'Jalan Pintas Cepat',
    path: '/pengaturan/profil', icon: 'account_circle', badge: 'Akun',
    keywords: ['profil', 'profile', 'saya', 'akun', 'password', 'data'],
    canAccess: () => true
  },

  // Menu Utama, Penugasan, Perjalanan Dinas, Rapat & Arsip
  {
    id: 'menu-dashboard', title: 'Dashboard', description: 'Ringkasan statistik penugasan, rapat, dan dokumen',
    category: 'Menu Utama', path: '/', icon: 'dashboard',
    keywords: ['dashboard', 'beranda', 'home', 'statistik', 'ringkasan'], canAccess: () => true
  },
  {
    id: 'menu-penugasan-permohonan', title: 'Permohonan Penugasan', description: 'Daftar dan kelola permohonan perjalanan dinas',
    category: 'Penugasan', path: '/penugasan/permohonan', icon: 'assignment',
    keywords: ['penugasan', 'permohonan', 'surat', 'dinas'], canAccess: (ctx) => !ctx.isPerjadinKepala
  },
  {
    id: 'menu-penugasan-surat-tugas', title: 'Surat Tugas', description: 'Daftar surat tugas perjalanan dinas resmi',
    category: 'Penugasan', path: '/penugasan/surat-tugas', icon: 'badge',
    keywords: ['surat', 'tugas', 'penugasan', 'st'], canAccess: (ctx) => !ctx.isKepala
  },
  {
    id: 'menu-perjadin-laporan', title: 'Laporan Perjalanan Dinas', description: 'Daftar dan verifikasi laporan hasil perjalanan dinas',
    category: 'Perjalanan Dinas', path: '/perjalanan-dinas/laporan', icon: 'business_center',
    keywords: ['laporan', 'perjadin', 'perjalanan', 'dinas'], canAccess: () => true
  },
  {
    id: 'menu-perjadin-rincian-biaya', title: 'Rincian Biaya Perjadin', description: 'Kuitansi dan rincian biaya riil perjalanan dinas',
    category: 'Perjalanan Dinas', path: '/perjalanan-dinas/rincian-biaya', icon: 'payments',
    keywords: ['rincian', 'biaya', 'kuitansi', 'uang', 'keuangan'],
    canAccess: (ctx) => ctx.isSuperAdmin || ctx.isPerjadinPpk || ctx.isPerjadinOperatorKeuangan
  },
  {
    id: 'menu-monitoring-kalender', title: 'Kalender Monitoring Perjadin', description: 'Pantau jadwal perjalanan dinas seluruh pegawai per kalender',
    category: 'Monitoring', path: '/monitoring/kalender', icon: 'calendar_month',
    keywords: ['monitoring', 'kalender', 'jadwal', 'perjadin'], canAccess: () => true
  },
  {
    id: 'menu-monitoring-matriks', title: 'Matriks Monitoring Perjadin', description: 'Visualisasi matriks penugasan dan beban kerja pegawai',
    category: 'Monitoring', path: '/monitoring/matriks', icon: 'grid_view',
    keywords: ['monitoring', 'matriks', 'jadwal', 'beban', 'pegawai'], canAccess: () => true
  },
  {
    id: 'menu-rekap-akun', title: 'Rekapitulasi Perjadin by Akun', description: 'Rekap anggaran perjalanan dinas berdasarkan kode akun POK',
    category: 'Monitoring', path: '/perjalanan-dinas/rekap/akun', icon: 'receipt_long',
    keywords: ['rekap', 'akun', 'anggaran', 'pok', 'belanja'],
    canAccess: (ctx) => ctx.hasPerjadinRole && !ctx.isPerjadinOperator
  },
  {
    id: 'menu-rekap-pegawai', title: 'Rekapitulasi Perjadin by Pegawai', description: 'Rekap perjalanan dinas per nama pegawai',
    category: 'Monitoring', path: '/perjalanan-dinas/rekap/pegawai', icon: 'group',
    keywords: ['rekap', 'pegawai', 'orang', 'nama'],
    canAccess: (ctx) => ctx.hasPerjadinRole && !ctx.isPerjadinOperator
  },
  {
    id: 'menu-rapat-booking', title: 'Booking Rapat & Ruangan', description: 'Daftar pemesanan dan jadwal pemakaian ruangan rapat',
    category: 'Rapat', path: '/rapat/booking', icon: 'groups',
    keywords: ['rapat', 'booking', 'ruangan', 'jadwal', 'meeting'], canAccess: (ctx) => !ctx.isKepala
  },
  {
    id: 'menu-rapat-tindak-lanjut', title: 'Tindak Lanjut Rapat', description: 'Notula dan dokumen tindak lanjut hasil rapat',
    category: 'Rapat', path: '/rapat/tindak-lanjut', icon: 'task_alt',
    keywords: ['tindak', 'lanjut', 'notula', 'hasil', 'rapat'], canAccess: (ctx) => !ctx.isKepala
  },
  {
    id: 'menu-rapat-kalender', title: 'Kalender Rapat', description: 'Kalender jadwal agenda rapat BPS',
    category: 'Rapat', path: '/rapat/monitoring/kalender', icon: 'calendar_today',
    keywords: ['kalender', 'agenda', 'rapat'], canAccess: () => true
  },
  {
    id: 'menu-rapat-statistik', title: 'Statistik Rapat', description: 'Grafik dan analitik kegiatan rapat',
    category: 'Rapat', path: '/rapat/monitoring/statistik', icon: 'query_stats',
    keywords: ['statistik', 'grafik', 'analitik', 'rapat'], canAccess: (ctx) => ctx.hasRapatRole
  },
  {
    id: 'menu-rapat-rekapitulasi', title: 'Rekapitulasi Rapat', description: 'Rekapitulasi data kegiatan rapat',
    category: 'Rapat', path: '/rapat/monitoring/rekapitulasi', icon: 'table_chart',
    keywords: ['rekap', 'rekapitulasi', 'rapat'],
    canAccess: (ctx) => ctx.hasRapatRole && (!ctx.isRapatOperator || ctx.isRapatSuperAdmin)
  },
  {
    id: 'menu-dokumen-sertifikat', title: 'Pengajuan Sertifikat', description: 'Permohonan dan penerbitan nomor sertifikat',
    category: 'Arsip', path: '/dokumen/pengajuan/sertifikat', icon: 'workspace_premium',
    keywords: ['sertifikat', 'dokumen', 'arsip', 'piagam'],
    canAccess: (ctx) => ctx.hasDokumenRole || ctx.isSuperAdmin
  },
  {
    id: 'menu-dokumen-monitoring', title: 'Monitoring Arsip', description: 'Pantau status seluruh pengajuan dokumen dan arsip',
    category: 'Arsip', path: '/dokumen/monitoring', icon: 'find_in_page',
    keywords: ['monitoring', 'dokumen', 'arsip', 'status', 'pantau'],
    canAccess: (ctx) => ctx.hasDokumenRole || ctx.isSuperAdmin
  },
  ...MASTER_AND_CONFIG_SEARCH_ITEMS
];

export default ALL_SEARCH_ITEMS;
