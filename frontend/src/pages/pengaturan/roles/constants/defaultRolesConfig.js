/**
 * Default Roles Configuration for System Initialization
 */
export const DEFAULT_ROLES_CONFIG = [
  // Superadmins
  { name: 'general-superadmin', description: 'Super Admin General', excluded: [] },
  { name: 'perjadin-superadmin', description: 'Super Admin Perjalanan Dinas', excluded: [] },
  { name: 'zoom-superadmin', description: 'Super Admin Zoom', excluded: [] },
  { name: 'aktivitas-superadmin', description: 'Super Admin Aktivitas Pegawai (Semua Satker)', excluded: [] },
  { name: 'aktivitas-admin', description: 'Admin Aktivitas Pegawai (Satker Sendiri)', excluded: [] },
  { name: 'aktivitas-kepala', description: 'Kepala Aktivitas Pegawai (Lihat Satker, CRUD Diri Sendiri)', excluded: [] },
  { name: 'aktivitas-operator', description: 'Operator Aktivitas Pegawai (Lihat Satker, CRUD Diri Sendiri)', excluded: [] },

  // Admins
  { 
    name: 'general-admin', 
    description: 'Admin General', 
    excluded: [
      'pengaturan.role', 
      'pengaturan.permission', 
      'pengaturan.backup-restore'
    ] 
  },
  { 
    name: 'perjadin-admin', 
    description: 'Admin Perjalanan Dinas', 
    excluded: [
      'pengaturan.role', 
      'pengaturan.permission', 
      'pengaturan.backup-restore'
    ] 
  },
  { 
    name: 'zoom-admin', 
    description: 'Admin Zoom', 
    excluded: [
      'pengaturan.role', 
      'pengaturan.permission', 
      'pengaturan.backup-restore'
    ] 
  },

  // Kepala
  {
    name: 'general-kepala',
    description: 'Kepala General',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master', 
      'perjalanan-dinas.surat-tugas',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },
  {
    name: 'perjadin-kepala',
    description: 'Kepala Perjalanan Dinas',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master',
      'perjalanan-dinas.surat-tugas',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },
  {
    name: 'zoom-kepala',
    description: 'Kepala Zoom',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master',
      'perjalanan-dinas.surat-tugas',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },

  // Supervisor
  {
    name: 'general-supervisor',
    description: 'Supervisor General',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },
  {
    name: 'perjadin-supervisor',
    description: 'Supervisor Perjalanan Dinas',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },

  // Operator
  {
    name: 'general-operator',
    description: 'Operator General',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },
  {
    name: 'perjadin-operator',
    description: 'Operator Perjalanan Dinas',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },
  {
    name: 'zoom-operator',
    description: 'Operator Zoom',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account',
      'perjalanan-dinas.pelaksana',
      'perjalanan-dinas.rincian-biaya',
      'perjalanan-dinas.kwitansi'
    ]
  },

  // Dokumen Roles
  {
    name: 'dokumen-superadmin',
    description: 'Super Admin Dokumen',
    excluded: []
  },
  {
    name: 'dokumen-admin',
    description: 'Admin Dokumen',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore'
    ]
  },
  {
    name: 'dokumen-kepala',
    description: 'Kepala Dokumen',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account'
    ]
  },
  {
    name: 'dokumen-arsiparis',
    description: 'Arsiparis Dokumen',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account'
    ]
  },
  {
    name: 'dokumen-operator',
    description: 'Operator Dokumen',
    excluded: [
      'pengaturan.role',
      'pengaturan.permission',
      'pengaturan.backup-restore',
      'master.satuan-kerja.create', 'master.satuan-kerja.update', 'master.satuan-kerja.delete', 'master.satuan-kerja.import', 'master.satuan-kerja.export',
      'master.tim-kerja.create', 'master.tim-kerja.update', 'master.tim-kerja.delete', 'master.tim-kerja.import', 'master.tim-kerja.export',
      'master.mitra.create', 'master.mitra.update', 'master.mitra.delete', 'master.mitra.import', 'master.mitra.export',
      'master.pegawai.create', 'master.pegawai.update', 'master.pegawai.delete', 'master.pegawai.import', 'master.pegawai.export',
      'master.pengguna',
      'master.zoom-account'
    ]
  }
];

export default DEFAULT_ROLES_CONFIG;
