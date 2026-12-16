/**
 * Daftar item pencarian cepat untuk kategori Master Data, Konfigurasi, dan Pusat Informasi.
 */
export const MASTER_AND_CONFIG_SEARCH_ITEMS = [
  {
    id: 'menu-master-satker', title: 'Master Satuan Kerja', description: 'Daftar satuan kerja BPS',
    category: 'Master Data', path: '/master/satuan-kerja', icon: 'corporate_fare',
    keywords: ['master', 'satuan', 'kerja', 'satker', 'bps'],
    canAccess: (ctx) => !ctx.isKepala && (ctx.isSuperAdmin || ctx.isAdmin)
  },
  {
    id: 'menu-master-tim-kerja', title: 'Master Tim Kerja', description: 'Daftar tim kerja di lingkungan satuan kerja',
    category: 'Master Data', path: '/master/tim-kerja', icon: 'hub',
    keywords: ['master', 'tim', 'kerja'],
    canAccess: (ctx) => !ctx.isKepala && (ctx.isSuperAdmin || ctx.isAdmin)
  },
  {
    id: 'menu-master-pok', title: 'Master POK', description: 'Petunjuk Operasional Kegiatan anggaran',
    category: 'Master Data', path: '/master/pok', icon: 'account_balance_wallet',
    keywords: ['master', 'pok', 'anggaran', 'dipa'],
    canAccess: (ctx) => !ctx.isKepala && (ctx.isSuperAdmin || ctx.isAdmin)
  },
  {
    id: 'menu-master-pegawai', title: 'Master Pegawai', description: 'Data referensi pegawai dan pejabat BPS',
    category: 'Master Data', path: '/master/pegawai', icon: 'badge',
    keywords: ['master', 'pegawai', 'nip', 'pejabat', 'staff'],
    canAccess: (ctx) => !ctx.isKepala && (ctx.isSuperAdmin || ctx.isAdmin)
  },
  {
    id: 'menu-master-mitra', title: 'Master Mitra', description: 'Data referensi mitra statistik',
    category: 'Master Data', path: '/master/mitra', icon: 'handshake',
    keywords: ['master', 'mitra', 'survei', 'lapangan'],
    canAccess: (ctx) => !ctx.isKepala && (ctx.isSuperAdmin || ctx.isAdmin)
  },
  {
    id: 'menu-master-ruangan', title: 'Master Ruangan', description: 'Daftar ruangan rapat dan kapasitas fasilitas',
    category: 'Master Data', path: '/master/ruangan', icon: 'meeting_room',
    keywords: ['master', 'ruangan', 'gedung', 'kapasitas'],
    canAccess: (ctx) => !ctx.isKepala && (ctx.isSuperAdmin || ctx.isAdmin)
  },
  {
    id: 'menu-master-akun-zoom', title: 'Master Akun Zoom', description: 'Manajemen akun Zoom meeting BPS',
    category: 'Master Data', path: '/master/akun-zoom', icon: 'videocam',
    keywords: ['master', 'zoom', 'akun', 'meeting', 'online'],
    canAccess: (ctx) => ctx.isSuperAdmin || ctx.isAdmin
  },
  {
    id: 'menu-master-pengguna', title: 'Master Pengguna', description: 'Manajemen pengguna dan akun login aplikasi',
    category: 'Master Data', path: '/master/pengguna', icon: 'manage_accounts',
    keywords: ['master', 'pengguna', 'user', 'akun', 'login'],
    canAccess: (ctx) => ctx.isSuperAdmin || ctx.isAdmin
  },
  {
    id: 'menu-master-informasi', title: 'Informasi Terkini', description: 'Pengumuman dan informasi penting internal',
    category: 'Master Data', path: '/master/informasi', icon: 'campaign',
    keywords: ['informasi', 'pengumuman', 'berita', 'info'],
    canAccess: (ctx) => ctx.isSuperAdmin || ctx.isAdmin || ctx.hasInformasiRole
  },
  {
    id: 'menu-pengaturan-aplikasi', title: 'Konfigurasi Aplikasi', description: 'Pengaturan umum sistem aplikasi GAWI',
    category: 'Konfigurasi', path: '/pengaturan/aplikasi', icon: 'settings_applications',
    keywords: ['konfigurasi', 'aplikasi', 'pengaturan', 'sistem'],
    canAccess: (ctx) => ctx.isSuperAdmin
  },
  {
    id: 'menu-pengaturan-tema', title: 'Tema Tampilan', description: 'Kustomisasi warna antarmuka & tema visual aplikasi',
    category: 'Konfigurasi', path: '/pengaturan/theme', icon: 'palette',
    keywords: ['tema', 'warna', 'theme', 'color', 'dark', 'light', 'mode'],
    canAccess: (ctx) => ctx.isSuperAdmin
  },
  {
    id: 'menu-backup-restore', title: 'Backup & Restore', description: 'Cadangkan dan pulihkan basis data aplikasi',
    category: 'Konfigurasi', path: '/pengaturan/backup-restore', icon: 'backup',
    keywords: ['backup', 'restore', 'database', 'cadangan', 'pulihkan'],
    canAccess: (ctx) => ctx.isSuperAdmin
  },
  {
    id: 'menu-roles-permissions', title: 'Roles & Permissions', description: 'Kelola hak akses dan izin peran pengguna',
    category: 'Konfigurasi', path: '/pengaturan/roles', icon: 'verified_user',
    keywords: ['role', 'permission', 'hak', 'akses', 'otorisasi'],
    canAccess: (ctx) => ctx.isSuperAdmin
  },
  {
    id: 'menu-panduan', title: 'Panduan Penggunaan', description: 'Buku panduan dan petunjuk operasional GAWI',
    category: 'Pusat Informasi', path: '/dokumentasi/panduan', icon: 'menu_book',
    keywords: ['panduan', 'buku', 'manual', 'help', 'tutorial'],
    canAccess: () => true
  },
  {
    id: 'menu-diskusi', title: 'Forum Diskusi', description: 'Tanya jawab dan konsultasi antar pengguna',
    category: 'Pusat Informasi', path: '/dokumentasi/diskusi', icon: 'forum',
    keywords: ['diskusi', 'forum', 'tanya', 'jawab', 'komunitas'],
    canAccess: () => true
  },
  {
    id: 'menu-log-perubahan', title: 'Log Perubahan Sistem', description: 'Riwayat pembaruan fitur, perbaikan bug, dan catatan rilis',
    category: 'Pusat Informasi', path: '/dokumentasi/log-perubahan', icon: 'history',
    keywords: ['log', 'perubahan', 'changelog', 'rilis', 'update', 'versi'],
    canAccess: () => true
  }
];
