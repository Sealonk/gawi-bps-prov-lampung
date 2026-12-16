/**
 * Default System Permissions Configuration
 */
export const DEFAULT_PERMISSIONS = [
  // Dashboard
  { name: 'dashboard.view-any', description: 'Melihat dashboard' },

  // Master: Satuan Kerja
  { name: 'master.satuan-kerja.view-any', description: 'Melihat daftar satuan kerja' },
  { name: 'master.satuan-kerja.view', description: 'Melihat detail satuan kerja' },
  { name: 'master.satuan-kerja.create', description: 'Menambah satuan kerja' },
  { name: 'master.satuan-kerja.update', description: 'Mengubah satuan kerja' },
  { name: 'master.satuan-kerja.delete', description: 'Menghapus satuan kerja' },
  { name: 'master.satuan-kerja.import', description: 'Import satuan kerja' },
  { name: 'master.satuan-kerja.export', description: 'Export satuan kerja' },

  // Master: Tim Kerja
  { name: 'master.tim-kerja.view-any', description: 'Melihat daftar tim kerja' },
  { name: 'master.tim-kerja.view', description: 'Melihat detail tim kerja' },
  { name: 'master.tim-kerja.create', description: 'Menambah tim kerja' },
  { name: 'master.tim-kerja.update', description: 'Mengubah tim kerja' },
  { name: 'master.tim-kerja.delete', description: 'Menghapus tim kerja' },
  { name: 'master.tim-kerja.import', description: 'Import tim kerja' },
  { name: 'master.tim-kerja.export', description: 'Export tim kerja' },

  // Master: Pegawai
  { name: 'master.pegawai.view-any', description: 'Melihat daftar pegawai' },
  { name: 'master.pegawai.view', description: 'Melihat detail pegawai' },
  { name: 'master.pegawai.create', description: 'Menambah pegawai' },
  { name: 'master.pegawai.update', description: 'Mengubah pegawai' },
  { name: 'master.pegawai.delete', description: 'Menghapus pegawai' },
  { name: 'master.pegawai.import', description: 'Import pegawai' },
  { name: 'master.pegawai.export', description: 'Export pegawai' },

  // Master: Mitra
  { name: 'master.mitra.view-any', description: 'Melihat daftar mitra' },
  { name: 'master.mitra.view', description: 'Melihat detail mitra' },
  { name: 'master.mitra.create', description: 'Menambah mitra' },
  { name: 'master.mitra.update', description: 'Mengubah mitra' },
  { name: 'master.mitra.delete', description: 'Menghapus mitra' },
  { name: 'master.mitra.import', description: 'Import mitra' },
  { name: 'master.mitra.export', description: 'Export mitra' },

  // Master: Akun Zoom (zoom-account)
  { name: 'master.zoom-account.view-any', description: 'Melihat daftar akun zoom' },
  { name: 'master.zoom-account.view', description: 'Melihat detail akun zoom' },
  { name: 'master.zoom-account.create', description: 'Menambah akun zoom' },
  { name: 'master.zoom-account.update', description: 'Mengubah akun zoom' },
  { name: 'master.zoom-account.delete', description: 'Menghapus akun zoom' },
  { name: 'master.zoom-account.import', description: 'Import akun zoom' },
  { name: 'master.zoom-account.export', description: 'Export akun zoom' },

  // Master: Pengguna
  { name: 'master.pengguna.view-any', description: 'Melihat daftar pengguna' },
  { name: 'master.pengguna.view', description: 'Melihat detail pengguna' },
  { name: 'master.pengguna.create', description: 'Menambah pengguna' },
  { name: 'master.pengguna.update', description: 'Mengubah pengguna' },
  { name: 'master.pengguna.delete', description: 'Menghapus pengguna' },
  { name: 'master.pengguna.import', description: 'Import pengguna' },
  { name: 'master.pengguna.export', description: 'Export pengguna' },

  // Perjalanan Dinas: Surat Tugas
  { name: 'perjalanan-dinas.surat-tugas.view-any', description: 'Melihat daftar surat tugas' },
  { name: 'perjalanan-dinas.surat-tugas.view', description: 'Melihat detail surat tugas' },
  { name: 'perjalanan-dinas.surat-tugas.create', description: 'Membuat surat tugas' },
  { name: 'perjalanan-dinas.surat-tugas.update', description: 'Mengubah surat tugas' },
  { name: 'perjalanan-dinas.surat-tugas.delete', description: 'Menghapus surat tugas' },
  { name: 'perjalanan-dinas.surat-tugas.print', description: 'Mencetak surat tugas' },

  // Perjalanan Dinas: Laporan
  { name: 'perjalanan-dinas.laporan.view-any', description: 'Melihat daftar laporan' },
  { name: 'perjalanan-dinas.laporan.view', description: 'Melihat detail laporan' },
  { name: 'perjalanan-dinas.laporan.create', description: 'Membuat laporan' },
  { name: 'perjalanan-dinas.laporan.update', description: 'Mengubah laporan' },
  { name: 'perjalanan-dinas.laporan.delete', description: 'Menghapus laporan' },

  // Perjalanan Dinas: Kwitansi
  { name: 'perjalanan-dinas.kwitansi.view-any', description: 'Melihat daftar kwitansi' },
  { name: 'perjalanan-dinas.kwitansi.view', description: 'Melihat detail kwitansi' },
  { name: 'perjalanan-dinas.kwitansi.create', description: 'Membuat kwitansi' },
  { name: 'perjalanan-dinas.kwitansi.update', description: 'Mengubah kwitansi' },
  { name: 'perjalanan-dinas.kwitansi.delete', description: 'Menghapus kwitansi' },
  { name: 'perjalanan-dinas.kwitansi.print', description: 'Mencetak kwitansi' },

  // Perjalanan Dinas: Pelaksana
  { name: 'perjalanan-dinas.pelaksana.view-any', description: 'Melihat daftar pelaksana' },
  { name: 'perjalanan-dinas.pelaksana.view', description: 'Melihat detail pelaksana' },
  { name: 'perjalanan-dinas.pelaksana.create', description: 'Menambah pelaksana' },
  { name: 'perjalanan-dinas.pelaksana.update', description: 'Mengubah pelaksana' },
  { name: 'perjalanan-dinas.pelaksana.delete', description: 'Menghapus pelaksana' },

  // Monitoring
  { name: 'monitoring.view-any', description: 'Melihat menu monitoring' },
  { name: 'monitoring.kalender.view-any', description: 'Melihat kalender monitoring' },
  { name: 'monitoring.matriks.view-any', description: 'Melihat matriks monitoring' },
  { name: 'monitoring.tindak-lanjut.view-any', description: 'Melihat tindak lanjut monitoring' },

  // Pengaturan: Profil
  { name: 'pengaturan.profil.view-any', description: 'Melihat profil' },
  { name: 'pengaturan.profil.update', description: 'Mengubah profil' },

  // Pengaturan: Roles
  { name: 'pengaturan.role.view-any', description: 'Melihat daftar roles' },
  { name: 'pengaturan.role.view', description: 'Melihat detail roles' },
  { name: 'pengaturan.role.create', description: 'Menambah roles' },
  { name: 'pengaturan.role.update', description: 'Mengubah roles' },
  { name: 'pengaturan.role.delete', description: 'Menghapus roles' },

  // Pengaturan: Permissions
  { name: 'pengaturan.permission.view-any', description: 'Melihat daftar permissions' },
  { name: 'pengaturan.permission.view', description: 'Melihat detail permissions' },
  { name: 'pengaturan.permission.create', description: 'Menambah permissions' },
  { name: 'pengaturan.permission.update', description: 'Mengubah permissions' },
  { name: 'pengaturan.permission.delete', description: 'Menghapus permissions' },

  // Pengaturan: Backup Restore
  { name: 'pengaturan.backup-restore.view-any', description: 'Melihat daftar backup' },
  { name: 'pengaturan.backup-restore.view', description: 'Melihat detail backup' },
  { name: 'pengaturan.backup-restore.create', description: 'Melakukan backup' },
  { name: 'pengaturan.backup-restore.update', description: 'Mengubah backup' },
  { name: 'pengaturan.backup-restore.delete', description: 'Menghapus backup' },
  { name: 'pengaturan.backup-restore.restore', description: 'Melakukan restore' },

  // Dokumentasi
  { name: 'dokumentasi.panduan.view-any', description: 'Melihat panduan' },
  { name: 'dokumentasi.diskusi.view-any', description: 'Melihat diskusi' },

  // Dokumen: Surat Masuk
  { name: 'dokumen.surat-masuk.view-any', description: 'Melihat daftar surat masuk' },
  { name: 'dokumen.surat-masuk.view', description: 'Melihat detail surat masuk' },
  { name: 'dokumen.surat-masuk.create', description: 'Menambah surat masuk' },
  { name: 'dokumen.surat-masuk.update', description: 'Mengubah surat masuk' },
  { name: 'dokumen.surat-masuk.delete', description: 'Menghapus surat masuk' },
  { name: 'dokumen.surat-masuk.download', description: 'Download surat masuk' },
  { name: 'dokumen.surat-masuk.verify', description: 'Verifikasi surat masuk' },

  // Dokumen: Surat Keluar
  { name: 'dokumen.surat-keluar.view-any', description: 'Melihat daftar surat keluar' },
  { name: 'dokumen.surat-keluar.view', description: 'Melihat detail surat keluar' },
  { name: 'dokumen.surat-keluar.create', description: 'Menambah surat keluar' },
  { name: 'dokumen.surat-keluar.update', description: 'Mengubah surat keluar' },
  { name: 'dokumen.surat-keluar.delete', description: 'Menghapus surat keluar' },
  { name: 'dokumen.surat-keluar.download', description: 'Download surat keluar' },
  { name: 'dokumen.surat-keluar.verify', description: 'Verifikasi surat keluar' },

  // Dokumen: Sertifikat
  { name: 'dokumen.sertifikat.view-any', description: 'Melihat daftar sertifikat' },
  { name: 'dokumen.sertifikat.view', description: 'Melihat detail sertifikat' },
  { name: 'dokumen.sertifikat.create', description: 'Menambah sertifikat' },
  { name: 'dokumen.sertifikat.update', description: 'Mengubah sertifikat' },
  { name: 'dokumen.sertifikat.delete', description: 'Menghapus sertifikat' },
  { name: 'dokumen.sertifikat.download', description: 'Download sertifikat' },
  { name: 'dokumen.sertifikat.verify', description: 'Verifikasi sertifikat' },

  // Dokumen: Penghargaan
  { name: 'dokumen.penghargaan.view-any', description: 'Melihat daftar penghargaan' },
  { name: 'dokumen.penghargaan.view', description: 'Melihat detail penghargaan' },
  { name: 'dokumen.penghargaan.create', description: 'Menambah penghargaan' },
  { name: 'dokumen.penghargaan.update', description: 'Mengubah penghargaan' },
  { name: 'dokumen.penghargaan.delete', description: 'Menghapus penghargaan' },
  { name: 'dokumen.penghargaan.download', description: 'Download penghargaan' },
  { name: 'dokumen.penghargaan.verify', description: 'Verifikasi penghargaan' },

  // Dokumen: Laporan
  { name: 'dokumen.laporan.view-any', description: 'Melihat daftar laporan dokumen' },
  { name: 'dokumen.laporan.view', description: 'Melihat detail laporan dokumen' },
  { name: 'dokumen.laporan.create', description: 'Menambah laporan dokumen' },
  { name: 'dokumen.laporan.update', description: 'Mengubah laporan dokumen' },
  { name: 'dokumen.laporan.delete', description: 'Menghapus laporan dokumen' },
  { name: 'dokumen.laporan.download', description: 'Download laporan dokumen' },
  { name: 'dokumen.laporan.verify', description: 'Verifikasi laporan dokumen' },

  // Dokumen: Nota Dinas
  { name: 'dokumen.nota-dinas.view-any', description: 'Melihat daftar nota dinas' },
  { name: 'dokumen.nota-dinas.view', description: 'Melihat detail nota dinas' },
  { name: 'dokumen.nota-dinas.create', description: 'Menambah nota dinas' },
  { name: 'dokumen.nota-dinas.update', description: 'Mengubah nota dinas' },
  { name: 'dokumen.nota-dinas.delete', description: 'Menghapus nota dinas' },
  { name: 'dokumen.nota-dinas.download', description: 'Download nota dinas' },
  { name: 'dokumen.nota-dinas.verify', description: 'Verifikasi nota dinas' },

  // Dokumen: Memo
  { name: 'dokumen.memo.view-any', description: 'Melihat daftar memo' },
  { name: 'dokumen.memo.view', description: 'Melihat detail memo' },
  { name: 'dokumen.memo.create', description: 'Menambah memo' },
  { name: 'dokumen.memo.update', description: 'Mengubah memo' },
  { name: 'dokumen.memo.delete', description: 'Menghapus memo' },
  { name: 'dokumen.memo.download', description: 'Download memo' },
  { name: 'dokumen.memo.verify', description: 'Verifikasi memo' },

  // Dokumen: SOP
  { name: 'dokumen.sop.view-any', description: 'Melihat daftar SOP' },
  { name: 'dokumen.sop.view', description: 'Melihat detail SOP' },
  { name: 'dokumen.sop.create', description: 'Menambah SOP' },
  { name: 'dokumen.sop.update', description: 'Mengubah SOP' },
  { name: 'dokumen.sop.delete', description: 'Menghapus SOP' },
  { name: 'dokumen.sop.download', description: 'Download SOP' },
  { name: 'dokumen.sop.verify', description: 'Verifikasi SOP' },

  // Dokumen: Koperasi
  { name: 'dokumen.koperasi.view-any', description: 'Melihat daftar koperasi' },
  { name: 'dokumen.koperasi.view', description: 'Melihat detail koperasi' },
  { name: 'dokumen.koperasi.create', description: 'Menambah koperasi' },
  { name: 'dokumen.koperasi.update', description: 'Mengubah koperasi' },
  { name: 'dokumen.koperasi.delete', description: 'Menghapus koperasi' },
  { name: 'dokumen.koperasi.download', description: 'Download koperasi' },
  { name: 'dokumen.koperasi.verify', description: 'Verifikasi koperasi' },

  // Dokumen: DWP
  { name: 'dokumen.dwp.view-any', description: 'Melihat daftar DWP' },
  { name: 'dokumen.dwp.view', description: 'Melihat detail DWP' },
  { name: 'dokumen.dwp.create', description: 'Menambah DWP' },
  { name: 'dokumen.dwp.update', description: 'Mengubah DWP' },
  { name: 'dokumen.dwp.delete', description: 'Menghapus DWP' },
  { name: 'dokumen.dwp.download', description: 'Download DWP' },
  { name: 'dokumen.dwp.verify', description: 'Verifikasi DWP' },

  // Dokumen: FP BOS
  { name: 'dokumen.fp-bos.view-any', description: 'Melihat daftar FP BOS' },
  { name: 'dokumen.fp-bos.view', description: 'Melihat detail FP BOS' },
  { name: 'dokumen.fp-bos.create', description: 'Menambah FP BOS' },
  { name: 'dokumen.fp-bos.update', description: 'Mengubah FP BOS' },
  { name: 'dokumen.fp-bos.delete', description: 'Menghapus FP BOS' },
  { name: 'dokumen.fp-bos.download', description: 'Download FP BOS' },
  { name: 'dokumen.fp-bos.verify', description: 'Verifikasi FP BOS' },
];

export default DEFAULT_PERMISSIONS;
