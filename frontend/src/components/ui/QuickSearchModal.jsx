import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { BMN_ADMIN_ROLES, BMN_TINDAK_LANJUT_ROLES, ROLES } from '../../constants/roles';
import { checkRole } from '../../utils/roleHelper';

// Helper to determine role access
const getRoleContext = (user) => {
  const roleNames = Array.isArray(user?.roles)
    ? user.roles.map(r => (typeof r === 'string' ? r : r.name))
    : [];

  const hasRoleSuffix = (suffix) =>
    roleNames.some(r => typeof r === 'string' && r.endsWith(suffix));

  const isSuperAdmin =
    roleNames.some(r => typeof r === 'string' && r.endsWith(ROLES.SUPERADMIN)) ||
    roleNames.includes(ROLES.SUPER_ADMIN_LABEL);

  const isAdmin = hasRoleSuffix('-admin') && !isSuperAdmin;
  const isKepala = hasRoleSuffix('-kepala');
  const isPPK = hasRoleSuffix('-ppk');
  const isPerjadinOperatorKeuangan = roleNames.includes(ROLES.PERJADIN_OPERATOR_KEUANGAN);
  const isPerjadinPpk = roleNames.includes(ROLES.PERJADIN_PPK);
  const hasPerjadinRole = roleNames.some(r => typeof r === 'string' && r.startsWith('perjadin-'));
  const isPerjadinKepala = roleNames.includes(ROLES.PERJADIN_KEPALA);
  const isPerjadinOperator = roleNames.includes(ROLES.PERJADIN_OPERATOR);

  const hasRapatRole = roleNames.some(r => typeof r === 'string' && r.startsWith('rapat-'));
  const isRapatOperator = roleNames.includes(ROLES.RAPAT_OPERATOR);
  const isRapatSuperAdmin = roleNames.includes(ROLES.RAPAT_SUPERADMIN);

  const hasDokumenRole = roleNames.some(r => typeof r === 'string' && r.startsWith('dokumen-'));
  const hasInformasiRole = roleNames.some(r => typeof r === 'string' && r.startsWith('informasi-'));

  return {
    isSuperAdmin,
    isAdmin,
    isKepala,
    isPPK,
    hasPerjadinRole,
    isPerjadinKepala,
    isPerjadinOperator,
    isPerjadinPpk,
    isPerjadinOperatorKeuangan,
    hasRapatRole,
    isRapatOperator,
    isRapatSuperAdmin,
    hasDokumenRole,
    hasInformasiRole,
    isBmnAdmin: checkRole(user, BMN_ADMIN_ROLES),
    isBmnPetugas: checkRole(user, BMN_TINDAK_LANJUT_ROLES)
  };
};

const ALL_SEARCH_ITEMS = [
  // Jalan Pintas Cepat (Aksi Cepat)
  {
    id: 'shortcut-permohonan-baru',
    title: 'Buat Permohonan Baru',
    description: 'Ajukan permohonan penugasan perjalanan dinas baru',
    category: 'Jalan Pintas Cepat',
    path: '/penugasan/permohonan/create',
    icon: 'add_circle',
    badge: 'Aksi Cepat',
    keywords: ['buat', 'tambah', 'permohonan', 'baru', 'penugasan', 'ajukan'],
    canAccess: (ctx) => !ctx.isPerjadinKepala
  },
  {
    id: 'shortcut-surat-tugas-baru',
    title: 'Buat Surat Tugas',
    description: 'Terbitkan surat tugas baru untuk pegawai/mitra',
    category: 'Jalan Pintas Cepat',
    path: '/penugasan/surat-tugas/create',
    icon: 'post_add',
    badge: 'Aksi Cepat',
    keywords: ['buat', 'surat', 'tugas', 'baru', 'st', 'terbitkan'],
    canAccess: (ctx) => !ctx.isKepala
  },
  {
    id: 'shortcut-booking-rapat',
    title: 'Booking Ruangan Rapat',
    description: 'Reservasi ruangan rapat internal atau eksternal',
    category: 'Jalan Pintas Cepat',
    path: '/rapat/booking/create',
    icon: 'meeting_room',
    badge: 'Aksi Cepat',
    keywords: ['booking', 'ruangan', 'rapat', 'reservasi', 'jadwal'],
    canAccess: (ctx) => !ctx.isKepala
  },
  {
    id: 'shortcut-laporan-baru',
    title: 'Buat Laporan Perjadin',
    description: 'Unggah laporan kegiatan hasil perjalanan dinas',
    category: 'Jalan Pintas Cepat',
    path: '/perjalanan-dinas/laporan/create',
    icon: 'note_add',
    badge: 'Aksi Cepat',
    keywords: ['laporan', 'perjadin', 'buat', 'hasil', 'perjalanan'],
    canAccess: () => true
  },
  {
    id: 'shortcut-surat-masuk',
    title: 'Pengajuan Surat Masuk',
    description: 'Ajukan dan registrasi dokumen surat masuk',
    category: 'Jalan Pintas Cepat',
    path: '/dokumen/pengajuan/surat-masuk',
    icon: 'move_to_inbox',
    badge: 'Arsip',
    keywords: ['surat', 'masuk', 'dokumen', 'arsip', 'registrasi'],
    canAccess: (ctx) => ctx.hasDokumenRole || ctx.isSuperAdmin
  },
  {
    id: 'shortcut-surat-keluar',
    title: 'Pengajuan Surat Keluar',
    description: 'Registrasi nomor dan dokumen surat keluar',
    category: 'Jalan Pintas Cepat',
    path: '/dokumen/pengajuan/surat-keluar',
    icon: 'outbox',
    badge: 'Arsip',
    keywords: ['surat', 'keluar', 'dokumen', 'nomor'],
    canAccess: (ctx) => ctx.hasDokumenRole || ctx.isSuperAdmin
  },
  {
    id: 'shortcut-tema-warna',
    title: 'Pengaturan Tema Warna',
    description: 'Kustomisasi warna antarmuka & mode pencahayaan',
    category: 'Jalan Pintas Cepat',
    path: '/pengaturan/theme',
    icon: 'palette',
    badge: 'Tampilan',
    keywords: ['tema', 'warna', 'theme', 'color', 'dark', 'light', 'mode'],
    canAccess: (ctx) => ctx.isSuperAdmin
  },
  {
    id: 'shortcut-profil-saya',
    title: 'Profil Saya',
    description: 'Kelola informasi profil akun dan data pegawai',
    category: 'Jalan Pintas Cepat',
    path: '/pengaturan/profil',
    icon: 'account_circle',
    badge: 'Akun',
    keywords: ['profil', 'profile', 'saya', 'akun', 'password', 'data'],
    canAccess: () => true
  },

  // Menu Utama & Penugasan
  {
    id: 'menu-dashboard',
    title: 'Dashboard',
    description: 'Ringkasan statistik penugasan, rapat, dan dokumen',
    category: 'Menu Utama',
    path: '/',
    icon: 'dashboard',
    keywords: ['dashboard', 'beranda', 'home', 'statistik', 'ringkasan'],
    canAccess: () => true
  },
  {
    id: 'menu-penugasan-permohonan',
    title: 'Permohonan Penugasan',
    description: 'Daftar dan kelola permohonan perjalanan dinas',
    category: 'Penugasan',
    path: '/penugasan/permohonan',
    icon: 'assignment',
    keywords: ['penugasan', 'permohonan', 'surat', 'dinas'],
    canAccess: (ctx) => !ctx.isPerjadinKepala
  },
  {
    id: 'menu-penugasan-surat-tugas',
    title: 'Surat Tugas',
    description: 'Daftar surat tugas perjalanan dinas resmi',
    category: 'Penugasan',
    path: '/penugasan/surat-tugas',
    icon: 'badge',
    keywords: ['surat', 'tugas', 'penugasan', 'st'],
    canAccess: (ctx) => !ctx.isKepala
  },
  {
    id: 'menu-perjadin-laporan',
    title: 'Laporan Perjalanan Dinas',
    description: 'Daftar dan verifikasi laporan hasil perjalanan dinas',
    category: 'Perjalanan Dinas',
    path: '/perjalanan-dinas/laporan',
    icon: 'business_center',
    keywords: ['laporan', 'perjadin', 'perjalanan', 'dinas'],
    canAccess: () => true
  },
  {
    id: 'menu-perjadin-rincian-biaya',
    title: 'Rincian Biaya Perjadin',
    description: 'Kuitansi dan rincian biaya riil perjalanan dinas',
    category: 'Perjalanan Dinas',
    path: '/perjalanan-dinas/rincian-biaya',
    icon: 'payments',
    keywords: ['rincian', 'biaya', 'kuitansi', 'uang', 'keuangan'],
    canAccess: (ctx) => ctx.isSuperAdmin || ctx.isPerjadinPpk || ctx.isPerjadinOperatorKeuangan
  },
  {
    id: 'menu-monitoring-kalender',
    title: 'Kalender Monitoring Perjadin',
    description: 'Pantau jadwal perjalanan dinas seluruh pegawai per kalender',
    category: 'Monitoring',
    path: '/monitoring/kalender',
    icon: 'calendar_month',
    keywords: ['monitoring', 'kalender', 'jadwal', 'perjadin'],
    canAccess: () => true
  },
  {
    id: 'menu-monitoring-matriks',
    title: 'Matriks Monitoring Perjadin',
    description: 'Visualisasi matriks penugasan dan beban kerja pegawai',
    category: 'Monitoring',
    path: '/monitoring/matriks',
    icon: 'grid_view',
    keywords: ['monitoring', 'matriks', 'jadwal', 'beban', 'pegawai'],
    canAccess: () => true
  },
  {
    id: 'menu-rekap-akun',
    title: 'Rekapitulasi Perjadin by Akun',
    description: 'Rekap anggaran perjalanan dinas berdasarkan kode akun POK',
    category: 'Monitoring',
    path: '/perjalanan-dinas/rekap/akun',
    icon: 'receipt_long',
    keywords: ['rekap', 'akun', 'anggaran', 'pok', 'belanja'],
    canAccess: (ctx) => ctx.hasPerjadinRole && !ctx.isPerjadinOperator
  },
  {
    id: 'menu-rekap-pegawai',
    title: 'Rekapitulasi Perjadin by Pegawai',
    description: 'Rekap perjalanan dinas per nama pegawai',
    category: 'Monitoring',
    path: '/perjalanan-dinas/rekap/pegawai',
    icon: 'group',
    keywords: ['rekap', 'pegawai', 'orang', 'nama'],
    canAccess: (ctx) => ctx.hasPerjadinRole && !ctx.isPerjadinOperator
  },

  // Rapat
  {
    id: 'menu-rapat-booking',
    title: 'Booking Rapat & Ruangan',
    description: 'Daftar pemesanan dan jadwal pemakaian ruangan rapat',
    category: 'Rapat',
    path: '/rapat/booking',
    icon: 'groups',
    keywords: ['rapat', 'booking', 'ruangan', 'jadwal', 'meeting'],
    canAccess: (ctx) => !ctx.isKepala
  },
  {
    id: 'menu-rapat-tindak-lanjut',
    title: 'Tindak Lanjut Rapat',
    description: 'Notula dan dokumen tindak lanjut hasil rapat',
    category: 'Rapat',
    path: '/rapat/tindak-lanjut',
    icon: 'task_alt',
    keywords: ['tindak', 'lanjut', 'notula', 'hasil', 'rapat'],
    canAccess: (ctx) => !ctx.isKepala
  },
  {
    id: 'menu-rapat-kalender',
    title: 'Kalender Rapat',
    description: 'Kalender jadwal agenda rapat BPS',
    category: 'Rapat',
    path: '/rapat/monitoring/kalender',
    icon: 'calendar_today',
    keywords: ['kalender', 'agenda', 'rapat'],
    canAccess: () => true
  },
  {
    id: 'menu-rapat-statistik',
    title: 'Statistik Rapat',
    description: 'Grafik dan analitik kegiatan rapat',
    category: 'Rapat',
    path: '/rapat/monitoring/statistik',
    icon: 'query_stats',
    keywords: ['statistik', 'grafik', 'analitik', 'rapat'],
    canAccess: (ctx) => ctx.hasRapatRole
  },
  {
    id: 'menu-rapat-rekapitulasi',
    title: 'Rekapitulasi Rapat',
    description: 'Rekapitulasi data kegiatan rapat',
    category: 'Rapat',
    path: '/rapat/monitoring/rekapitulasi',
    icon: 'table_chart',
    keywords: ['rekap', 'rekapitulasi', 'rapat'],
    canAccess: (ctx) => ctx.hasRapatRole && (!ctx.isRapatOperator || ctx.isRapatSuperAdmin)
  },

  // Arsip
  {
    id: 'menu-dokumen-sertifikat',
    title: 'Pengajuan Sertifikat',
    description: 'Permohonan dan penerbitan nomor sertifikat',
    category: 'Arsip',
    path: '/dokumen/pengajuan/sertifikat',
    icon: 'workspace_premium',
    keywords: ['sertifikat', 'dokumen', 'arsip', 'piagam'],
    canAccess: (ctx) => ctx.hasDokumenRole || ctx.isSuperAdmin
  },
  {
    id: 'menu-dokumen-monitoring',
    title: 'Monitoring Arsip',
    description: 'Pantau status seluruh pengajuan dokumen dan arsip',
    category: 'Arsip',
    path: '/dokumen/monitoring',
    icon: 'find_in_page',
    keywords: ['monitoring', 'dokumen', 'arsip', 'status', 'pantau'],
    canAccess: (ctx) => ctx.hasDokumenRole || ctx.isSuperAdmin
  },

  // BMN (Barang Milik Negara)
  {
    id: 'menu-bmn-scan',
    title: 'Scan QR BMN',
    description: 'Scan stiker barang atau QR ruangan',
    category: 'BMN',
    path: '/bmn/scan',
    icon: 'qr_code_scanner',
    keywords: ['bmn', 'kamera', 'barcode', 'nup', 'siman', 'qr'],
    canAccess: () => true
  },
  {
    id: 'menu-bmn-monitoring',
    title: 'Monitoring BMN',
    description: 'Kondisi, pemegang, dan lokasi barang',
    category: 'BMN',
    path: '/bmn/monitoring',
    icon: 'inventory_2',
    keywords: ['bmn', 'monitoring', 'aset', 'barang', 'ruangan', 'dbr', 'tik', 'laptop'],
    canAccess: () => true
  },
  {
    id: 'menu-bmn-pengajuan',
    title: 'Pengajuan BMN',
    description: 'Daftar pengajuan dan statusnya',
    category: 'BMN',
    path: '/bmn/pengajuan',
    icon: 'assignment_turned_in',
    keywords: ['bmn', 'pengajuan', 'tiket', 'draft', 'bast'],
    canAccess: () => true
  },
  {
    id: 'menu-bmn-formulir',
    title: 'Buat Pengajuan BMN',
    description: 'Perbaikan, peminjaman, pengembalian, atau usulan',
    category: 'BMN',
    path: '/bmn/pengajuan/formulir',
    icon: 'add_circle',
    keywords: ['bmn', 'formulir', 'rusak', 'pinjam', 'servis', 'perbaikan', 'pengadaan'],
    canAccess: () => true
  },
  {
    id: 'menu-bmn-tindak-lanjut',
    title: 'Tindak Lanjut BMN',
    description: 'Proses pengajuan yang masuk',
    category: 'BMN',
    path: '/bmn/tindak-lanjut',
    icon: 'fact_check',
    keywords: ['bmn', 'persetujuan', 'rekanan', 'rekomendasi'],
    canAccess: (ctx) => ctx.isBmnPetugas
  },
  {
    id: 'menu-bmn-penampungan',
    title: 'Penampungan / Usulan Penghapusan',
    description: 'Barang Rusak Berat',
    category: 'BMN',
    path: '/bmn/penghapusan/usulan',
    icon: 'inventory',
    keywords: ['bmn', 'hapus', 'gudang', 'usulan'],
    canAccess: (ctx) => ctx.isBmnAdmin
  },
  {
    id: 'menu-bmn-sk',
    title: 'SK Penghapusan',
    description: 'SK kolektif dan arsipnya',
    category: 'BMN',
    path: '/bmn/penghapusan/sk',
    icon: 'task',
    keywords: ['bmn', 'hapus', 'surat', 'keputusan'],
    canAccess: (ctx) => ctx.isBmnAdmin
  },
  {
    id: 'menu-bmn-barang',
    title: 'Master Barang BMN',
    description: 'Data master barang',
    category: 'BMN',
    path: '/bmn/data-master/barang',
    icon: 'inventory_2',
    keywords: ['bmn', 'import', 'excel', 'nup'],
    canAccess: (ctx) => ctx.isBmnAdmin
  },
  {
    id: 'menu-bmn-ruangan',
    title: 'Master Ruangan BMN',
    description: 'Ruangan, penanggung jawab, dan QR pintu',
    category: 'BMN',
    path: '/bmn/data-master/ruangan',
    icon: 'meeting_room',
    keywords: ['bmn', 'lokasi', 'dbr', 'qr', 'gudang'],
    canAccess: (ctx) => ctx.isBmnAdmin
  },
  {
    id: 'menu-bmn-rekanan',
    title: 'Master Rekanan',
    description: 'Tempat servis dan kontaknya',
    category: 'BMN',
    path: '/bmn/data-master/rekanan',
    icon: 'handyman',
    keywords: ['bmn', 'vendor', 'servis'],
    canAccess: (ctx) => ctx.isBmnAdmin
  },

  // Keuangan
  {
    id: 'menu-keuangan-notifikasi',
    title: 'Notifikasi Keuangan',
    description: 'Import data pencairan dana & kirim notifikasi pembayaran ke pegawai/mitra',
    category: 'Keuangan',
    path: '/keuangan/notifikasi',
    icon: 'payments',
    keywords: ['keuangan', 'notifikasi', 'pembayaran', 'transfer', 'honor', 'perjadin', 'whatsapp', 'wa', 'pesan'],
    canAccess: (ctx) => ctx.isSuperAdmin || ctx.isAdmin || ctx.isPerjadinOperatorKeuangan
  },

  // Master Data
  {
    id: 'menu-master-satker',
    title: 'Master Satuan Kerja',
    description: 'Daftar satuan kerja BPS',
    category: 'Master Data',
    path: '/master/satuan-kerja',
    icon: 'corporate_fare',
    keywords: ['master', 'satuan', 'kerja', 'satker', 'bps'],
    canAccess: (ctx) => !ctx.isKepala && (ctx.isSuperAdmin || ctx.isAdmin)
  },
  {
    id: 'menu-master-tim-kerja',
    title: 'Master Tim Kerja',
    description: 'Daftar tim kerja di lingkungan satuan kerja',
    category: 'Master Data',
    path: '/master/tim-kerja',
    icon: 'hub',
    keywords: ['master', 'tim', 'kerja'],
    canAccess: (ctx) => !ctx.isKepala && (ctx.isSuperAdmin || ctx.isAdmin)
  },
  {
    id: 'menu-master-pok',
    title: 'Master POK',
    description: 'Petunjuk Operasional Kegiatan anggaran',
    category: 'Master Data',
    path: '/master/pok',
    icon: 'account_balance_wallet',
    keywords: ['master', 'pok', 'anggaran', 'dipa'],
    canAccess: (ctx) => !ctx.isKepala && (ctx.isSuperAdmin || ctx.isAdmin)
  },
  {
    id: 'menu-master-pegawai',
    title: 'Master Pegawai',
    description: 'Data referensi pegawai dan pejabat BPS',
    category: 'Master Data',
    path: '/master/pegawai',
    icon: 'badge',
    keywords: ['master', 'pegawai', 'nip', 'pejabat', 'staff'],
    canAccess: (ctx) => !ctx.isKepala && (ctx.isSuperAdmin || ctx.isAdmin)
  },
  {
    id: 'menu-master-mitra',
    title: 'Master Mitra',
    description: 'Data referensi mitra statistik',
    category: 'Master Data',
    path: '/master/mitra',
    icon: 'handshake',
    keywords: ['master', 'mitra', 'survei', 'lapangan'],
    canAccess: (ctx) => !ctx.isKepala && (ctx.isSuperAdmin || ctx.isAdmin)
  },
  {
    id: 'menu-master-ruangan',
    title: 'Master Ruangan',
    description: 'Daftar ruangan rapat dan kapasitas fasilitas',
    category: 'Master Data',
    path: '/master/ruangan',
    icon: 'meeting_room',
    keywords: ['master', 'ruangan', 'gedung', 'kapasitas'],
    canAccess: (ctx) => !ctx.isKepala && (ctx.isSuperAdmin || ctx.isAdmin)
  },
  {
    id: 'menu-master-akun-zoom',
    title: 'Master Akun Zoom',
    description: 'Manajemen akun Zoom meeting BPS',
    category: 'Master Data',
    path: '/master/akun-zoom',
    icon: 'videocam',
    keywords: ['master', 'zoom', 'akun', 'meeting', 'online'],
    canAccess: (ctx) => ctx.isSuperAdmin || ctx.isAdmin
  },
  {
    id: 'menu-master-pengguna',
    title: 'Master Pengguna',
    description: 'Manajemen pengguna dan akun login aplikasi',
    category: 'Master Data',
    path: '/master/pengguna',
    icon: 'manage_accounts',
    keywords: ['master', 'pengguna', 'user', 'akun', 'login'],
    canAccess: (ctx) => ctx.isSuperAdmin || ctx.isAdmin
  },
  {
    id: 'menu-master-informasi',
    title: 'Informasi Terkini',
    description: 'Pengumuman dan informasi penting internal',
    category: 'Master Data',
    path: '/master/informasi',
    icon: 'campaign',
    keywords: ['informasi', 'pengumuman', 'berita', 'info'],
    canAccess: (ctx) => ctx.isSuperAdmin || ctx.isAdmin || ctx.hasInformasiRole
  },

  // Konfigurasi & Bantuan
  {
    id: 'menu-pengaturan-aplikasi',
    title: 'Konfigurasi Aplikasi',
    description: 'Pengaturan umum sistem aplikasi GAWI',
    category: 'Konfigurasi',
    path: '/pengaturan/aplikasi',
    icon: 'settings_applications',
    keywords: ['konfigurasi', 'aplikasi', 'pengaturan', 'sistem'],
    canAccess: (ctx) => ctx.isSuperAdmin
  },
  {
    id: 'menu-pengaturan-tema',
    title: 'Tema Tampilan',
    description: 'Kustomisasi warna antarmuka & tema visual aplikasi',
    category: 'Konfigurasi',
    path: '/pengaturan/theme',
    icon: 'palette',
    keywords: ['tema', 'warna', 'theme', 'color', 'dark', 'light', 'mode'],
    canAccess: (ctx) => ctx.isSuperAdmin
  },
  {
    id: 'menu-backup-restore',
    title: 'Backup & Restore',
    description: 'Cadangkan dan pulihkan basis data aplikasi',
    category: 'Konfigurasi',
    path: '/pengaturan/backup-restore',
    icon: 'backup',
    keywords: ['backup', 'restore', 'database', 'cadangan', 'pulihkan'],
    canAccess: (ctx) => ctx.isSuperAdmin
  },
  {
    id: 'menu-roles-permissions',
    title: 'Roles & Permissions',
    description: 'Kelola hak akses dan izin peran pengguna',
    category: 'Konfigurasi',
    path: '/pengaturan/roles',
    icon: 'verified_user',
    keywords: ['role', 'permission', 'hak', 'akses', 'otorisasi'],
    canAccess: (ctx) => ctx.isSuperAdmin
  },
  {
    id: 'menu-panduan',
    title: 'Panduan Penggunaan',
    description: 'Buku panduan dan petunjuk operasional GAWI',
    category: 'Pusat Informasi',
    path: '/dokumentasi/panduan',
    icon: 'menu_book',
    keywords: ['panduan', 'buku', 'manual', 'help', 'tutorial'],
    canAccess: () => true
  },
  {
    id: 'menu-diskusi',
    title: 'Forum Diskusi',
    description: 'Tanya jawab dan konsultasi antar pengguna',
    category: 'Pusat Informasi',
    path: '/dokumentasi/diskusi',
    icon: 'forum',
    keywords: ['diskusi', 'forum', 'tanya', 'jawab', 'komunitas'],
    canAccess: () => true
  },
  {
    id: 'menu-log-perubahan',
    title: 'Log Perubahan Sistem',
    description: 'Riwayat pembaruan fitur, perbaikan bug, dan catatan rilis',
    category: 'Pusat Informasi',
    path: '/dokumentasi/log-perubahan',
    icon: 'history',
    keywords: ['log', 'perubahan', 'changelog', 'rilis', 'update', 'versi'],
    canAccess: () => true
  }
];

const QuickSearchModal = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const resultsContainerRef = useRef(null);
  const navigate = useNavigate();

  // Role context of active user
  const roleContext = useMemo(() => getRoleContext(user), [user]);

  // Accessible items filtered strictly by user role
  const accessibleItems = useMemo(() => {
    return ALL_SEARCH_ITEMS.filter(item => {
      if (typeof item.canAccess === 'function') {
        return item.canAccess(roleContext);
      }
      return true;
    });
  }, [roleContext]);

  // Filter items based on query
  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Default: show top accessible quick shortcuts
      return accessibleItems.slice(0, 10);
    }
    return accessibleItems.filter(item => {
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchDesc = item.description?.toLowerCase().includes(q);
      const matchCategory = item.category?.toLowerCase().includes(q);
      const matchKeywords = item.keywords?.some(k => k.toLowerCase().includes(q));
      return matchTitle || matchDesc || matchCategory || matchKeywords;
    });
  }, [accessibleItems, query]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Reset selected index when filtered items change
  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredItems]);

  // Scroll active item into view
  useEffect(() => {
    if (resultsContainerRef.current) {
      const activeEl = resultsContainerRef.current.querySelector('[data-selected="true"]');
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  // Keyboard navigation within the modal
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % (filteredItems.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + filteredItems.length) % (filteredItems.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        handleSelect(filteredItems[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const handleSelect = (item) => {
    onClose();
    navigate(item.path);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[80vh] animate-scaleUp"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Top Search Input Box */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50">
          <span className="material-symbols-outlined text-2xl text-primary shrink-0">
            search
          </span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari menu, aksi cepat, surat, rapat, atau bantuan..."
            className="w-full bg-transparent border-none text-base text-gray-800 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-0"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-slate-800 transition-colors"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-[11px] font-mono text-gray-400 bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-md">
              ESC
            </kbd>
          )}
        </div>

        {/* Category Header or Quick Hint */}
        <div className="px-4 py-2 bg-gray-50/80 dark:bg-slate-800/40 border-b border-gray-100 dark:border-slate-800/60 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
          <span>{query ? `Hasil pencarian (${filteredItems.length})` : 'Pintasan Cepat & Menu Sesuai Role Anda'}</span>
          <span className="hidden sm:inline">Gunakan panah ↑↓ untuk navigasi, Enter untuk memilih</span>
        </div>

        {/* Results List */}
        <div
          ref={resultsContainerRef}
          className="flex-1 overflow-y-auto p-2 space-y-1 divide-y-0 custom-scrollbar max-h-96"
        >
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center">
              <span className="material-symbols-outlined text-4xl text-gray-300 dark:text-slate-700 mb-2">
                search_off
              </span>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
                Tidak ada menu atau jalan pintas yang cocok dengan hak akses Anda.
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Coba kata kunci lain atau periksa izin akses peran akun Anda.
              </p>
            </div>
          ) : (
            filteredItems.map((item, index) => {
              const isSelected = index === selectedIndex;
              return (
                <div
                  key={item.id}
                  data-selected={isSelected}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer select-none text-left ${
                    isSelected
                      ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-white'
                      : 'hover:bg-gray-100/70 dark:hover:bg-slate-800/60 text-gray-700 dark:text-gray-200'
                  }`}
                >
                  <div
                    className={`size-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    <span className="material-symbols-outlined text-xl">{item.icon || 'arrow_forward'}</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold truncate leading-tight">
                        {item.title}
                      </span>
                      {item.badge && (
                        <span className="px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-primary/10 text-primary shrink-0">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    {item.description && (
                      <p className="text-xs text-gray-500 dark:text-slate-400 truncate mt-0.5">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    <span className="text-[11px] font-medium text-gray-400 dark:text-slate-500 hidden sm:inline">
                      {item.category}
                    </span>
                    <span
                      className={`material-symbols-outlined text-sm transition-transform ${
                        isSelected ? 'translate-x-1 text-primary' : 'text-gray-300 dark:text-slate-600'
                      }`}
                    >
                      arrow_forward_ios
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Footer Info */}
        <div className="px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border-t border-gray-200 dark:border-slate-800 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 text-[10px] bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded shadow-xs">↵</kbd> Buka
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 text-[10px] bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded shadow-xs">↑↓</kbd> Navigasi
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 text-[10px] bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded shadow-xs">ESC</kbd> Tutup
            </span>
          </div>
          <span className="text-[11px] text-gray-400 hidden sm:inline">
            GAWI Quick Commands • Role Aware
          </span>
        </div>
      </div>
    </div>
  );
};

export default QuickSearchModal;
