import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { ROLES, RINCIAN_BIAYA_ROLES, KEUANGAN_NOTIFIKASI_SIDEBAR_ROLES, AKTIVITAS_ACCESS_ROLES } from '../../constants/roles';
import { checkRole } from '../../utils/roleHelper';
import logo from '../../assets/img/gawi.png';
import Button from '../ui/Button';
import { IS_BMN_DEMO } from '../../lib/demoMode';
import useBmnMenu from '../../hooks/useBmnMenu';
import { MenuNonaktif, menuNonaktif, SubMenuNonaktif, USER_MENU_DEMO } from './sidebar/menuDemo';

const hasActiveDescendant = (nodes, pathname) => {
  return React.Children.toArray(nodes).some((child) => {
    if (!React.isValidElement(child)) {
      return false;
    }
    if (child.props.to && child.props.to === pathname) {
      return true;
    }
    if (child.props.activePrefix && pathname.startsWith(child.props.activePrefix)) {
      return true;
    }
    if (child.props.children) {
      return hasActiveDescendant(child.props.children, pathname);
    }
    return false;
  });
};

const SidebarContext = React.createContext({ isCollapsed: false, onToggle: () => {} });

const SidebarLink = ({ to, icon, label, active, children, bukaAwal = false, tetapAktif = false }) => {
  const location = useLocation();
  const isActive = active || location.pathname === to;
  const [isOpen, setIsOpen] = React.useState(false);
  const { isCollapsed, onToggle } = React.useContext(SidebarContext);

  React.useEffect(() => {
    if (children) {
      const hasActiveChild = hasActiveDescendant(children, location.pathname);
      setIsOpen(hasActiveChild || bukaAwal);
    }
  }, [location.pathname, children, bukaAwal]);

  if (!tetapAktif && menuNonaktif({ to, children })) {
    return <MenuNonaktif icon={icon} label={label} isCollapsed={isCollapsed} grup={Boolean(children)} />;
  }

  if (children) {
    const hasActiveChild = hasActiveDescendant(children, location.pathname);

    if (isCollapsed) {
      return (
        <div className="relative group/mini flex justify-center py-0.5">
          <button
            type="button"
            onClick={onToggle}
            className={`flex items-center justify-center size-10 rounded-xl transition-all cursor-pointer ${
              hasActiveChild
                ? 'bg-primary text-white shadow-md shadow-primary/25'
                : 'text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
            title={label}
          >
            <span className="material-symbols-outlined text-xl">{icon}</span>
          </button>

          {/* Flyout Submenu Panel on Hover in Mini Mode */}
          <div className="absolute left-full top-0 ml-2.5 w-56 bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-xl shadow-2xl p-2 hidden group-hover/mini:block z-50 animate-fadeIn">
            <div className="px-3 py-1.5 border-b border-slate-800 mb-1 flex items-center justify-between">
              <span className="text-xs font-bold text-white tracking-wide">{label}</span>
              <span className="material-symbols-outlined text-sm text-primary">{icon}</span>
            </div>
            <div className="flex flex-col space-y-0.5 max-h-80 overflow-y-auto custom-scrollbar">
              {children}
            </div>
          </div>
        </div>
      );
    }

    return (
      <details 
        className="group rounded-lg overflow-hidden" 
        open={isOpen}
        onToggle={(e) => setIsOpen(e.currentTarget.open)}
      >
        <summary 
          className="sidebar-link flex cursor-pointer items-center justify-between px-3 py-2.5 rounded-lg transition-colors list-none text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <div className="flex items-center gap-3">
            <span className={`material-symbols-outlined transition-colors ${hasActiveChild ? 'text-primary' : 'text-slate-400 group-hover:text-white'}`}>{icon}</span>
            <span className={`text-sm ${hasActiveChild ? 'text-white font-semibold' : 'font-medium'}`}>{label}</span>
          </div>
          <span className={`material-symbols-outlined text-lg transition-transform group-open:rotate-180 ${hasActiveChild ? 'text-primary' : 'text-slate-400 group-hover:text-white'}`}>expand_more</span>
        </summary>
        <div className="flex flex-col pl-10 pr-2 py-1 space-y-1">
          {children}
        </div>
      </details>
    );
  }

  if (isCollapsed) {
    return (
      <div className="relative group/mini flex justify-center py-0.5">
        <Link
          to={to}
          title={label}
          className={`flex items-center justify-center size-10 rounded-xl transition-all cursor-pointer ${
            isActive
              ? 'bg-primary text-white shadow-md shadow-primary/25'
              : 'text-slate-400 hover:bg-white/10 hover:text-white'
          }`}
        >
          <span className="material-symbols-outlined text-xl">{icon}</span>
        </Link>
        {/* Floating Tooltip in Mini Mode */}
        <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2.5 px-2.5 py-1 bg-slate-900 border border-slate-700 text-white text-xs font-semibold rounded-md shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover/mini:opacity-100 transition-opacity z-50">
          {label}
        </div>
      </div>
    );
  }

  return (
    <Link
      to={to}
      className={`sidebar-link flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors group ${
        isActive 
          ? 'bg-primary text-white font-semibold shadow-md shadow-primary/25' 
          : 'text-slate-300 hover:bg-white/10 hover:text-white'
      }`}
    >
      <span className={`material-symbols-outlined transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`}>
        {icon}
      </span>
      <span className="text-sm font-medium">{label}</span>
    </Link>
  );
};

const SubLink = ({ to, label, activePrefix }) => {
  const location = useLocation();
  const isActive = location.pathname === to || Boolean(activePrefix && location.pathname.startsWith(activePrefix));

  if (menuNonaktif({ to })) return <SubMenuNonaktif label={label} />;

  return (
    <Link
      to={to}
      className={`block px-3 py-2 text-sm rounded-md transition-colors ${
        isActive 
          ? 'bg-primary text-white font-semibold shadow-sm shadow-primary/25' 
          : 'text-slate-400 hover:text-white hover:bg-white/5'
      }`}
    >
      {label}
    </Link>
  );
};

const SectionTitle = ({ title }) => {
  const { isCollapsed } = React.useContext(SidebarContext);
  if (isCollapsed) {
    return <div className="my-2.5 mx-3 border-t border-slate-700/60" title={title} />;
  }
  return (
    <div className="mt-6 mb-2 px-3">
      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{title}</p>
    </div>
  );
};

const Sidebar = ({ isOpen, onClose, onToggle }) => {
  const { user: userLogin } = useAuth();
  // Demo BMN menampilkan semua menu; menu di luar BMN menjadi abu-abu lewat `menuNonaktif`
  const user = IS_BMN_DEMO ? USER_MENU_DEMO : userLogin;
  const { submenu: submenuBmn, dataMaster: dataMasterBmn } = useBmnMenu();
  const location = useLocation();

  const isPengajuanActive = location.pathname.startsWith('/dokumen/pengajuan');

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
  const isSupervisor = hasRoleSuffix('-supervisor');
  const isPPK = hasRoleSuffix('-ppk');
  const isOperatorAny = roleNames.some(r => typeof r === 'string' && /(^|-)operator(-|$)/.test(r));
  const hasPerjadinRole = roleNames.some(
    (r) => typeof r === 'string' && r.startsWith('perjadin-')
  );
  const isPerjadinKepalaRole = roleNames.includes(ROLES.PERJADIN_KEPALA);
  const isPerjadinOperatorRole = roleNames.includes(ROLES.PERJADIN_OPERATOR);
  const isPerjadinPpkRole = roleNames.includes(ROLES.PERJADIN_PPK);
  const isPerjadinOperatorKeuanganRole = roleNames.includes(ROLES.PERJADIN_OPERATOR_KEUANGAN);

  // --- MENU VISIBILITY LOGIC (Role-Based, sesuai roles_permissions.md) ---

  // Master: untuk Kepala/Supervisor/Operator*/PPK (yang bukan Superadmin/Admin) hanya tampil Pegawai, Mitra & Stakeholder
  const hideAllMasters = !isSuperAdmin && !isAdmin && (isKepala || isSupervisor || isOperatorAny || isPPK);

  const showSatuanKerja = !hideAllMasters;
  const showTimKerja = !hideAllMasters;
  const showPOK = !hideAllMasters;
  const canSeePeopleMasters = isSuperAdmin || isAdmin || isKepala || isSupervisor || isOperatorAny || isPPK;
  const showPegawai = canSeePeopleMasters;
  const showMitra = canSeePeopleMasters;
  const showStakeholder = canSeePeopleMasters;
  const showRapatRuangan = !hideAllMasters;

  const canSeeAdminMasters = isSuperAdmin || isAdmin;
  const showPengguna = !hideAllMasters && canSeeAdminMasters;
  const showZoomAccount = !hideAllMasters && canSeeAdminMasters;
  const canSeePerjadinMasterTambahOnly =
    isPerjadinPpkRole || isPerjadinOperatorKeuanganRole;
  const showBankAccount =
    (!hideAllMasters && canSeeAdminMasters) || canSeePerjadinMasterTambahOnly;
  const showJabatanPerjadin =
    (!hideAllMasters && canSeeAdminMasters) || canSeePerjadinMasterTambahOnly;

  const showRoles = isSuperAdmin;
  const showPermissions = isSuperAdmin;
  const showOtorisasi = showRoles || showPermissions;

  const showMaster =
    showSatuanKerja ||
    showTimKerja ||
    showPOK ||
    showPegawai ||
    showMitra ||
    showStakeholder ||
    showRapatRuangan ||
    showZoomAccount ||
    showBankAccount ||
    showJabatanPerjadin ||
    showPengguna ||
    showOtorisasi;

  const hasInformasiRole = roleNames.some((r) => typeof r === 'string' && r.startsWith('informasi-'));
  const showInformasi = isSuperAdmin || isAdmin || hasInformasiRole;

  // Perjalanan Dinas & Penugasan
  const hideSuratTugas = !isSuperAdmin && !isAdmin && isKepala;
  const showSuratTugas = !hideSuratTugas;
  const showLaporan = true;

  const showRincianBiaya = roleNames.some(r => RINCIAN_BIAYA_ROLES.includes(r));
  
  // Monitoring (Perjadin) – tersedia untuk semua role
  const showMonitoringKalender = true;
  const showMonitoringMatriks = true;

  const showRekapitulasi =
    hasPerjadinRole && !isPerjadinOperatorRole;

  const showMonitoringGroup =
    showMonitoringKalender || showMonitoringMatriks;

  const showPerjalananDinas =
    showLaporan || showRincianBiaya || showMonitoringGroup || showRekapitulasi;

  const showPenugasan = showPerjalananDinas && (isSuperAdmin || isAdmin || !isPerjadinKepalaRole);

  // Rapat
  const hasRapatRole = roleNames.some((r) => typeof r === 'string' && r.startsWith('rapat-'));
  const isRapatSuperAdmin = roleNames.includes(ROLES.RAPAT_SUPERADMIN);
  const isRapatOperator = roleNames.includes(ROLES.RAPAT_OPERATOR);

  const showRapatBooking = true;
  const showRapatTindakLanjut = true;
  const showRapatKalender = true;
  const showRapatStatistik = hasRapatRole;
  const showRapatRekapitulasi = hasRapatRole && (!isRapatOperator || isRapatSuperAdmin);
  const showRapatMonitoringGroup =
    showRapatKalender || showRapatStatistik || showRapatRekapitulasi;
  const showRapat =
    showRapatBooking || showRapatTindakLanjut || showRapatMonitoringGroup;

  const showAktivitas = checkRole(user, AKTIVITAS_ACCESS_ROLES);

  // BMN (Barang Milik Negara) – Sementara hanya untuk Superadmin dan Admin
  const showBMN =
    isSuperAdmin ||
    isAdmin ||
    roleNames.includes(ROLES.ADMIN) ||
    roleNames.some((r) => typeof r === 'string' && (r.endsWith(ROLES.ADMIN) || r.endsWith(ROLES.SUPERADMIN) || r.includes(ROLES.ADMIN)));

  // Keuangan – Untuk Superadmin, Admin, dan Role Keuangan (Superadmin, Admin, Operator Notifikasi, Supervisor)
  const showKeuangan =
    isSuperAdmin ||
    isAdmin ||
    isPerjadinOperatorKeuanganRole ||
    roleNames.some((r) => KEUANGAN_NOTIFIKASI_SIDEBAR_ROLES.includes(r)) ||
    roleNames.includes(ROLES.ADMIN) ||
    roleNames.some((r) => typeof r === 'string' && (r.includes('keuangan') || r.includes(ROLES.ADMIN)));

  const showUtama = showPerjalananDinas || showRapat || showBMN || showKeuangan || showAktivitas;

  // Pengaturan: hanya Super Admin yang boleh melihat Tema/Backup/AppSettings
  const showTheme = isSuperAdmin;
  const showBackup = isSuperAdmin;
  const showAppSettings = isSuperAdmin; // <-- New menu for App Settings

  const showPengaturan = showTheme || showBackup || showAppSettings;

  // Dokumentasi – tersedia untuk semua role
  const showPanduan = true;
  const showDiskusi = true;
  const showLogPerubahan = true;

  const showDokumentasi = showPanduan || showDiskusi || showLogPerubahan;

  // Dokumen
  const hasDokumenRole = roleNames.some((r) => typeof r === 'string' && r.startsWith('dokumen-'));
  const isDokumenSuperAdmin = roleNames.includes(ROLES.DOKUMEN_SUPERADMIN);
  const isDokumenAdmin = roleNames.includes(ROLES.DOKUMEN_ADMIN);
  const isDokumenKepala = roleNames.includes(ROLES.DOKUMEN_KEPALA);
  const isDokumenArsiparis = roleNames.includes(ROLES.DOKUMEN_ARSIPARIS);
  const isDokumenOperator = roleNames.includes(ROLES.DOKUMEN_OPERATOR);

  const showDokumen = hasDokumenRole || isSuperAdmin;
  const showDokumenPengajuan = isDokumenSuperAdmin || isDokumenAdmin || isDokumenOperator || isSuperAdmin;
  const showDokumenMonitoring = hasDokumenRole || isSuperAdmin;

  const isMonitoringOpen = location.pathname.startsWith('/monitoring');
  const isRekapitulasiOpen = location.pathname.startsWith('/perjalanan-dinas/rekap/');
  const isRapatMonitoringOpen = location.pathname.startsWith('/rapat/monitoring');
  const isOtorisasiOpen = location.pathname.startsWith('/pengaturan/roles') || location.pathname.startsWith('/pengaturan/permissions');

  const [isDesktop, setIsDesktop] = React.useState(
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  React.useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isCollapsed = !isOpen && isDesktop;
  // Pada demo, grup MASTER > Data langsung terbuka untuk Admin BMN agar Data Master BMN terlihat
  const bukaMasterAwal = IS_BMN_DEMO && Boolean(dataMasterBmn);

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && !isDesktop && (
        <div
          className="fixed inset-0 bg-black/50 z-20 md:hidden animate-fadeIn"
          onClick={onClose}
        ></div>
      )}

      <aside className={`fixed md:static inset-y-0 left-0 bg-[var(--sidebar-bg,#0f172a)] text-slate-100 border-r border-[var(--sidebar-border,#1e293b)] flex flex-col flex-shrink-0 transition-all duration-300 z-30 shadow-2xl ${
        isOpen
          ? 'translate-x-0 w-64'
          : '-translate-x-full md:translate-x-0 w-64 md:w-20'
      }`}>
        <div className={`${isCollapsed ? 'w-20' : 'w-64'} flex flex-col h-full transition-all duration-300`}>
          <SidebarContext.Provider value={{ isCollapsed, onToggle }}>
            {/* Logo Header */}
            {!isCollapsed ? (
              <div className="h-16 flex items-center justify-between px-4 bg-surface-light dark:bg-surface-dark border-b border-border-light dark:border-border-dark transition-colors shrink-0">
                <Link to="/" className="flex items-center gap-2.5 min-w-0 group cursor-pointer">
                  <div className="size-9 flex items-center justify-center shrink-0">
                    <img src={logo} alt="GAWI Logo" className="w-full h-full object-contain drop-shadow" />
                  </div>
                  <div className="flex flex-col justify-center min-w-0">
                    <h1 className="text-primary font-bold text-base leading-none tracking-tight group-hover:opacity-90">GAWI</h1>
                    <p className="text-gray-600 dark:text-gray-300 text-[10px] font-medium leading-tight mt-1" title="Gerakan Administrasi Wujudkan Integrasi">
                      Gerakan Administrasi<br />Wujudkan Integrasi
                    </p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={onToggle || onClose}
                  aria-label="Ciutkan sidebar"
                  title="Ciutkan sidebar"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shrink-0 cursor-pointer flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-xl">menu_open</span>
                </button>
              </div>
            ) : (
              <div className="h-16 flex items-center justify-center px-2 bg-surface-light dark:bg-surface-dark border-b border-border-light dark:border-border-dark transition-colors shrink-0">
                <div className="relative group/toggle flex justify-center">
                  <button
                    type="button"
                    onClick={onToggle}
                    aria-label="Tampilkan sidebar utuh"
                    title="Tampilkan sidebar utuh"
                    className="flex items-center justify-center size-10 rounded-xl text-slate-600 dark:text-slate-300 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer group"
                  >
                    <span className="material-symbols-outlined text-xl inline-block -scale-x-100 group-hover:-scale-x-110 group-hover:scale-y-110 transition-transform">menu_open</span>
                  </button>
                  <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2.5 px-2.5 py-1 bg-slate-900 border border-slate-700 text-white text-xs font-semibold rounded-md shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover/toggle:opacity-100 transition-opacity z-50">
                    Tampilkan sidebar utuh
                  </div>
                </div>
              </div>
            )}

            {/* Scrollable / Visible Navigation */}
            <div className={`flex-1 ${isCollapsed ? 'overflow-visible px-2 py-3 space-y-1.5' : 'overflow-y-auto px-3 py-4 space-y-1 custom-scrollbar'}`}>
              <SidebarLink to="/" icon="dashboard" label="Dashboard" />

              {showUtama && <SectionTitle title="UTAMA" />}

              {showPenugasan && (
                <SidebarLink icon="assignment" label="Penugasan">
                  <SubLink to="/penugasan/permohonan" label="Permohonan" />
                  {showSuratTugas && <SubLink to="/penugasan/surat-tugas" label="Surat Tugas" />}
                </SidebarLink>
              )}

              {showPerjalananDinas && (
                <SidebarLink icon="business_center" label="Perjalanan Dinas">
                  {showLaporan && <SubLink to="/perjalanan-dinas/laporan" label="Laporan" />}
                  {showRincianBiaya && <SubLink to="/perjalanan-dinas/rincian-biaya" label="Rincian Biaya" />}
                  
                  {showMonitoringGroup && (
                    <details className="group/sub" open={isMonitoringOpen}>
                      <summary className={`flex cursor-pointer items-center justify-between px-3 py-2 text-sm rounded-md transition-colors list-none ${
                        isMonitoringOpen ? 'text-white font-medium' : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}>
                        <span>Monitoring</span>
                        <span className="material-symbols-outlined text-base transition-transform group-open/sub:rotate-180">expand_more</span>
                      </summary>
                      <div className="flex flex-col pl-4 mt-1 border-l-2 border-slate-700/60">
                        {showMonitoringKalender && <SubLink to="/monitoring/kalender" label="Kalender" />}
                        {showMonitoringMatriks && <SubLink to="/monitoring/matriks" label="Matriks" />}
                      </div>
                    </details>
                  )}

                  {showRekapitulasi && (
                    <details className="group/sub" open={isRekapitulasiOpen}>
                      <summary className={`flex cursor-pointer items-center justify-between px-3 py-2 text-sm rounded-md transition-colors list-none ${
                        isRekapitulasiOpen ? 'text-white font-medium' : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}>
                        <span>Rekapitulasi</span>
                        <span className="material-symbols-outlined text-base transition-transform group-open/sub:rotate-180">expand_more</span>
                      </summary>
                      <div className="flex flex-col pl-4 mt-1 border-l-2 border-slate-700/60">
                        <SubLink to="/perjalanan-dinas/rekap/akun" label="By Akun" />
                        <SubLink to="/perjalanan-dinas/rekap/pegawai" label="By Pegawai" />
                      </div>
                    </details>
                  )}
                </SidebarLink>
              )}

              {showRapat && (
                <SidebarLink icon="groups" label="Rapat">
                  {showRapatBooking && <SubLink to="/rapat/booking" label="Booking" />}
                  {showRapatTindakLanjut && <SubLink to="/rapat/tindak-lanjut" label="Tindak Lanjut" />}

                  {showRapatMonitoringGroup && (
                    <details className="group/sub" open={isRapatMonitoringOpen}>
                      <summary className={`flex cursor-pointer items-center justify-between px-3 py-2 text-sm rounded-md transition-colors list-none ${
                        isRapatMonitoringOpen ? 'text-white font-medium' : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}>
                        <span>Monitoring</span>
                        <span className="material-symbols-outlined text-base transition-transform group-open/sub:rotate-180">expand_more</span>
                      </summary>
                      <div className="flex flex-col pl-4 mt-1 border-l-2 border-slate-700/60">
                        {showRapatKalender && <SubLink to="/rapat/monitoring/kalender" label="Kalender" />}
                        {showRapatStatistik && <SubLink to="/rapat/monitoring/statistik" label="Statistik" />}
                        {showRapatRekapitulasi && <SubLink to="/rapat/monitoring/rekapitulasi" label="Rekapitulasi" />}
                      </div>
                    </details>
                  )}
                </SidebarLink>
              )}

              {showDokumen && (
                <SidebarLink icon="archive" label="Arsip">
                  {showDokumenPengajuan && (
                    <details className="group/sub" open={isPengajuanActive}>
                      <summary className={`flex cursor-pointer items-center justify-between px-3 py-2 text-sm rounded-md transition-colors list-none ${
                        isPengajuanActive ? 'text-white font-medium' : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}>
                        <span>Pengajuan</span>
                        <span className="material-symbols-outlined text-base transition-transform group-open/sub:rotate-180">expand_more</span>
                      </summary>
                      <div className="flex flex-col pl-4 mt-1 border-l-2 border-slate-700/60">
                        <SubLink to="/dokumen/pengajuan/surat-masuk" label="Surat Masuk" />
                        <SubLink to="/dokumen/pengajuan/surat-keluar" label="Surat Keluar" />
                        <SubLink to="/dokumen/pengajuan/sertifikat" label="Sertifikat" />
                        <SubLink to="/dokumen/pengajuan/penghargaan" label="Penghargaan" />
                        <SubLink to="/dokumen/pengajuan/laporan" label="Laporan" />
                        <SubLink to="/dokumen/pengajuan/nota-dinas" label="Nota Dinas" />
                        <SubLink to="/dokumen/pengajuan/memo" label="Memo" />
                        <SubLink to="/dokumen/pengajuan/sop" label="SOP" />
                        <SubLink to="/dokumen/pengajuan/koperasi" label="Koperasi" />
                        <SubLink to="/dokumen/pengajuan/dwp" label="DWP" />
                        <SubLink to="/dokumen/pengajuan/fp-bos" label="FP BOS" />
                      </div>
                    </details>
                  )}
                  {showDokumenMonitoring && (
                    <SubLink to="/dokumen/monitoring" label="Monitoring" />
                  )}
                </SidebarLink>
              )}

              {showAktivitas && <SidebarLink to="/aktivitas" icon="event_note" label="Aktivitas" />}

              {showBMN && (
                <SidebarLink icon="inventory_2" label="BMN" bukaAwal={IS_BMN_DEMO}>
                  {IS_BMN_DEMO ? (
                    submenuBmn.map((m) => <SubLink key={m.to} to={m.to} label={m.label} activePrefix={m.aktif} />)
                  ) : (
                    <>
                      <SubLink to="/bmn/monitoring" label="Monitoring" />
                      <SubLink to="/bmn/pengajuan" label="Pengajuan" />
                    </>
                  )}
                </SidebarLink>
              )}

              {showKeuangan && (
                <SidebarLink icon="payments" label="Keuangan">
                  <SubLink to="/keuangan/notifikasi" label="Notifikasi" />
                  <SubLink to="/keuangan/kategori" label="Kategori" />
                  <SubLink to="/keuangan/blast" label="Blast" />
                </SidebarLink>
              )}

              {(showMaster || showInformasi) && (
                <>
                  <SectionTitle title="MASTER" />
                  {showMaster && (
                    <SidebarLink icon="database" label="Data" tetapAktif={IS_BMN_DEMO} bukaAwal={bukaMasterAwal}>
                      {showSatuanKerja && <SubLink to="/master/satuan-kerja" label="Satuan Kerja" />}
                      {showTimKerja && <SubLink to="/master/tim-kerja" label="Tim Kerja" />}
                      {showPOK && <SubLink to="/master/pok" label="POK" />}
                      {showPegawai && <SubLink to="/master/pegawai" label="Pegawai" />}
                      {showMitra && <SubLink to="/master/mitra" label="Mitra" />}
                      {showStakeholder && <SubLink to="/master/stakeholder" label="Stakeholder" />}
                      {IS_BMN_DEMO && dataMasterBmn && <SubLink to={dataMasterBmn.to} label={dataMasterBmn.label} activePrefix={dataMasterBmn.aktif} />}
                      {showRapatRuangan && <SubLink to="/master/ruangan" label="Ruangan" />}
                      {showZoomAccount && <SubLink to="/master/akun-zoom" label="Akun Zoom" />}
                      {showBankAccount && <SubLink to="/master/akun-bank" label="Akun Bank" />}
                      {showJabatanPerjadin && <SubLink to="/master/jabatan-perjadin" label="Perjadin" />}
                      {showPengguna && <SubLink to="/master/pengguna" label="Pengguna" />}
                      {showPengguna && <SubLink to="/master/configs" label="Configs" />}
                      {showOtorisasi && (
                        <details className="group/sub" open={isOtorisasiOpen || bukaMasterAwal}>
                          <summary className={`flex cursor-pointer items-center justify-between px-3 py-2 text-sm rounded-md transition-colors list-none ${
                            isOtorisasiOpen ? 'text-white font-medium' : 'text-slate-400 hover:text-white hover:bg-white/5'
                          }`}>
                            <span>Otorisasi</span>
                            <span className="material-symbols-outlined text-base transition-transform group-open/sub:rotate-180">expand_more</span>
                          </summary>
                          <div className="flex flex-col pl-4 mt-1 border-l-2 border-slate-700/60">
                            {showRoles && <SubLink to="/pengaturan/roles" label="Roles" />}
                            {showPermissions && <SubLink to="/pengaturan/permissions" label="Permissions" />}
                          </div>
                        </details>
                      )}
                    </SidebarLink>
                  )}
                  {showInformasi && (
                    <SidebarLink to="/master/informasi" icon="campaign" label="Informasi" />
                  )}
                </>
              )}

              {showPengaturan && (
                <>
                  <SectionTitle title="PENGATURAN" />
                  <SidebarLink icon="settings" label="Konfigurasi">
                    {showAppSettings && <SubLink to="/pengaturan/aplikasi" label="Aplikasi" />}
                    {showTheme && <SubLink to="/pengaturan/theme" label="Tema" />}
                    {showBackup && <SubLink to="/pengaturan/backup-restore" label="Backup Restore" />}
                  </SidebarLink>
                </>
              )}

              {showDokumentasi && (
                <>
                  <SectionTitle title="DOKUMENTASI" />
                  {(showPanduan || showDiskusi) && (
                    <SidebarLink icon="info" label="Pusat Informasi">
                      {showPanduan && <SubLink to="/dokumentasi/panduan" label="Panduan" />}
                      {showDiskusi && <SubLink to="/dokumentasi/diskusi" label="Diskusi" />}
                    </SidebarLink>
                  )}
                  {showLogPerubahan && (
                    <SidebarLink to="/dokumentasi/log-perubahan" icon="history" label="Log Perubahan" />
                  )}
                </>
              )}
            </div>
          </SidebarContext.Provider>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
