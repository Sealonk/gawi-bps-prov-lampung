import { ROLES, RINCIAN_BIAYA_ROLES, DOKUMEN_PENGAJUAN_ROLES } from '../../../constants/roles';

/**
 * Helper kalkulasi visibilitas menu Sidebar berbasis Role pengguna (RBAC).
 */
export const getSidebarVisibility = (user) => {
  const roleNames = Array.isArray(user?.roles)
    ? user.roles.map((r) => (typeof r === 'string' ? r : r.name))
    : [];

  const hasRoleSuffix = (suffix) =>
    roleNames.some((r) => typeof r === 'string' && r.endsWith(suffix));

  const isSuperAdmin =
    roleNames.some((r) => typeof r === 'string' && r.endsWith(ROLES.SUPERADMIN)) ||
    roleNames.includes(ROLES.SUPER_ADMIN_LABEL);

  const isAdmin = hasRoleSuffix('-admin') && !isSuperAdmin;
  const isKepala = hasRoleSuffix('-kepala');
  const isSupervisor = hasRoleSuffix('-supervisor');
  const isPPK = hasRoleSuffix('-ppk');
  const isOperatorAny = roleNames.some((r) => typeof r === 'string' && /(^|-)operator(-|$)/.test(r));

  const hasPerjadinRole = roleNames.some((r) => typeof r === 'string' && r.startsWith('perjadin-'));
  const isPerjadinKepalaRole = roleNames.includes(ROLES.PERJADIN_KEPALA);
  const isPerjadinOperatorRole = roleNames.includes(ROLES.PERJADIN_OPERATOR);
  const isPerjadinPpkRole = roleNames.includes(ROLES.PERJADIN_PPK);
  const isPerjadinOperatorKeuanganRole = roleNames.includes(ROLES.PERJADIN_OPERATOR_KEUANGAN);

  // Master Data
  const hideAllMasters = isKepala || isSupervisor || isOperatorAny || isPPK;
  const canSeePeopleMasters = isSuperAdmin || isAdmin || isKepala || isSupervisor || isOperatorAny || isPPK;
  const canSeeAdminMasters = isSuperAdmin || isAdmin;
  const canSeePerjadinMasterTambahOnly = isPerjadinPpkRole || isPerjadinOperatorKeuanganRole;

  const showSatuanKerja = !hideAllMasters;
  const showTimKerja = !hideAllMasters;
  const showPOK = !hideAllMasters;
  const showPegawai = canSeePeopleMasters;
  const showMitra = canSeePeopleMasters;
  const showRapatRuangan = !hideAllMasters;
  const showPengguna = !hideAllMasters && canSeeAdminMasters;
  const showZoomAccount = !hideAllMasters && canSeeAdminMasters;
  const showBankAccount = (!hideAllMasters && canSeeAdminMasters) || canSeePerjadinMasterTambahOnly;
  const showJabatanPerjadin = (!hideAllMasters && canSeeAdminMasters) || canSeePerjadinMasterTambahOnly;
  const showRoles = isSuperAdmin;
  const showPermissions = isSuperAdmin;
  const showOtorisasi = showRoles || showPermissions;

  const showMaster =
    showSatuanKerja || showTimKerja || showPOK || showPegawai || showMitra ||
    showRapatRuangan || showZoomAccount || showBankAccount || showJabatanPerjadin ||
    showPengguna || showOtorisasi;

  const hasInformasiRole = roleNames.some((r) => typeof r === 'string' && r.startsWith('informasi-'));
  const showInformasi = isSuperAdmin || isAdmin || hasInformasiRole;

  // Perjalanan Dinas & Penugasan
  const showSuratTugas = !isKepala;
  const showLaporan = true;
  const showRincianBiaya = roleNames.some((r) =>
    RINCIAN_BIAYA_ROLES.includes(r)
  );
  const showMonitoringKalender = true;
  const showMonitoringMatriks = true;
  const showRekapitulasi = hasPerjadinRole && !isPerjadinOperatorRole;
  const showMonitoringGroup = showMonitoringKalender || showMonitoringMatriks;
  const showPerjalananDinas = showLaporan || showRincianBiaya || showMonitoringGroup || showRekapitulasi;
  const showPenugasan = showPerjalananDinas && !isPerjadinKepalaRole;

  // Rapat
  const hasRapatRole = roleNames.some((r) => typeof r === 'string' && r.startsWith('rapat-'));
  const isRapatSuperAdmin = roleNames.includes(ROLES.RAPAT_SUPERADMIN);
  const isRapatOperator = roleNames.includes(ROLES.RAPAT_OPERATOR);
  const showRapatBooking = true;
  const showRapatTindakLanjut = true;
  const showRapatKalender = true;
  const showRapatStatistik = hasRapatRole;
  const showRapatRekapitulasi = hasRapatRole && (!isRapatOperator || isRapatSuperAdmin);
  const showRapatMonitoringGroup = showRapatKalender || showRapatStatistik || showRapatRekapitulasi;
  const showRapat = showRapatBooking || showRapatTindakLanjut || showRapatMonitoringGroup;

  // Dokumen / Arsip
  const hasDokumenRole = roleNames.some((r) => typeof r === 'string' && r.startsWith('dokumen-'));
  const showDokumen = hasDokumenRole || isSuperAdmin;
  const showDokumenPengajuan =
    roleNames.some((r) => DOKUMEN_PENGAJUAN_ROLES.includes(r)) ||
    isSuperAdmin;
  const showDokumenMonitoring = hasDokumenRole || isSuperAdmin;

  // Pengaturan & Dokumentasi
  const showTheme = isSuperAdmin;
  const showBackup = isSuperAdmin;
  const showAppSettings = isSuperAdmin;
  const showPengaturan = showTheme || showBackup || showAppSettings;
  const showPanduan = true;
  const showDiskusi = true;
  const showLogPerubahan = true;
  const showDokumentasi = showPanduan || showDiskusi || showLogPerubahan;

  return {
    showUtama: showPerjalananDinas || showRapat,
    showPenugasan, showSuratTugas, showPerjalananDinas, showLaporan, showRincianBiaya,
    showMonitoringGroup, showMonitoringKalender, showMonitoringMatriks, showRekapitulasi,
    showRapat, showRapatBooking, showRapatTindakLanjut, showRapatMonitoringGroup,
    showRapatKalender, showRapatStatistik, showRapatRekapitulasi,
    showDokumen, showDokumenPengajuan, showDokumenMonitoring,
    showMaster, showSatuanKerja, showTimKerja, showPOK, showPegawai, showMitra,
    showRapatRuangan, showZoomAccount, showBankAccount, showJabatanPerjadin,
    showPengguna, showOtorisasi, showRoles, showPermissions, showInformasi,
    showPengaturan, showAppSettings, showTheme, showBackup,
    showDokumentasi, showPanduan, showDiskusi, showLogPerubahan
  };
};
