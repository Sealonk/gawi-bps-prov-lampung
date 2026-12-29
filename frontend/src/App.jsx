import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { ThemeProvider } from './contexts/ThemeContext';
import AuthProvider from './contexts/AuthProvider';
import ProtectedRoute from './components/layout/ProtectedRoute';
import RoleRoute from './components/layout/RoleRoute';
import Loading from './components/ui/Loading';
import {
  SUPERADMIN_ROLES,
  ADMIN_ROLES,
  KEPALA_EXCLUDED_ROLES,
  RAPAT_KEPALA_EXCLUDED_ROLES,
  AKTIVITAS_ACCESS_ROLES,
  MASTER_PERJADIN_ROLES,
  INFORMASI_ROLES,
  BMN_ADMIN_ROLES,
  BMN_TINDAK_LANJUT_ROLES,
  KEUANGAN_NOTIFIKASI_ROLES,
} from './constants/roles';
import {
  SuratMasuk,
  SuratKeluar,
  Sertifikat,
  Penghargaan,
  LaporanDokumen,
  NotaDinas,
  Memo,
  SOP,
  Koperasi,
  DWP,
  FPBOS,
} from './pages/dokumen';

// Lazy imports
const Login = lazy(() => import('./pages/auth/Login'));
const SsoCallback = lazy(() => import('./pages/auth/SsoCallback'));
const Dashboard = lazy(() => import('./pages/dashboard/Dashboard'));

// Penugasan (Permohonan & Surat Tugas)
const Permohonan = lazy(() => import('./pages/penugasan/Permohonan'));
const PermohonanCreate = lazy(() => import('./pages/penugasan/PermohonanCreate'));
const PermohonanEdit = lazy(() => import('./pages/penugasan/PermohonanEdit'));
const PermohonanDetail = lazy(() => import('./pages/penugasan/PermohonanDetail'));
const PermohonanVerify = lazy(() => import('./pages/penugasan/PermohonanVerify'));
const PermohonanCreateSurat = lazy(() => import('./pages/penugasan/PermohonanCreateSurat'));
const SuratTugas = lazy(() => import('./pages/penugasan/SuratTugas'));
const SuratTugasCreate = lazy(() => import('./pages/penugasan/SuratTugasCreate'));
const SuratTugasEdit = lazy(() => import('./pages/penugasan/SuratTugasEdit'));
const SuratTugasDetail = lazy(() => import('./pages/penugasan/SuratTugasDetail'));
const Laporan = lazy(() => import('./pages/perjalanan-dinas/Laporan'));
const LaporanCreate = lazy(() => import('./pages/perjalanan-dinas/LaporanCreate'));
const LaporanEdit = lazy(() => import('./pages/perjalanan-dinas/LaporanEdit'));
const LaporanDetail = lazy(() => import('./pages/perjalanan-dinas/LaporanDetail'));
const LaporanPublic = lazy(() => import('./pages/perjalanan-dinas/LaporanPublic'));
const Aktivitas = lazy(() => import('./pages/aktivitas/Aktivitas'));
const AktivitasCetakQr = lazy(() => import('./pages/aktivitas/AktivitasCetakQr'));
const AktivitasPublic = lazy(() => import('./pages/aktivitas/AktivitasPublic'));
const RincianBiaya = lazy(() => import('./pages/perjalanan-dinas/RincianBiaya'));
const RincianBiayaDetail = lazy(() => import('./pages/perjalanan-dinas/RincianBiayaDetail'));
const RekapAkun = lazy(() => import('./pages/perjalanan-dinas/RekapAkun'));
const RekapPegawai = lazy(() => import('./pages/perjalanan-dinas/RekapPegawai'));

// Monitoring
const Kalender = lazy(() => import('./pages/monitoring/Kalender'));
const Matriks = lazy(() => import('./pages/monitoring/Matriks'));

// Master Data
const SatuanKerja = lazy(() => import('./pages/master/SatuanKerja'));
const TimKerja = lazy(() => import('./pages/master/TimKerja'));
const POK = lazy(() => import('./pages/master/POK'));
const Pegawai = lazy(() => import('./pages/master/Pegawai'));
const Mitra = lazy(() => import('./pages/master/Mitra'));
const Stakeholder = lazy(() => import('./pages/master/Stakeholder'));
const RapatRuangan = lazy(() => import('./pages/master/RapatRuangan'));
const AkunZoom = lazy(() => import('./pages/master/AkunZoom'));
const AkunBank = lazy(() => import('./pages/master/AkunBank'));
const JabatanPerjadin = lazy(() => import('./pages/master/JabatanPerjadin'));
const Pengguna = lazy(() => import('./pages/master/Pengguna'));
const Configs = lazy(() => import('./pages/master/Configs'));
const Informasi = lazy(() => import('./pages/master/Informasi'));

// Rapat
const RapatBooking = lazy(() => import('./pages/rapat/Booking'));
const RapatBookingCreate = lazy(() => import('./pages/rapat/BookingCreate'));
const RapatBookingEdit = lazy(() => import('./pages/rapat/BookingEdit'));
const RapatBookingDetail = lazy(() => import('./pages/rapat/BookingDetail'));
const RapatBookingSubmit = lazy(() => import('./pages/rapat/BookingSubmit'));
const RapatTindakLanjut = lazy(() => import('./pages/rapat/TindakLanjut'));
const RapatKalender = lazy(() => import('./pages/rapat/Kalender'));
const RapatMonitoring = lazy(() => import('./pages/rapat/Monitoring'));
const RapatRekapitulasi = lazy(() => import('./pages/rapat/Rekapitulasi'));

// Dokumentasi
const Panduan = lazy(() => import('./pages/dokumentasi/Panduan'));
const Diskusi = lazy(() => import('./pages/dokumentasi/Diskusi'));
const LogPerubahan = lazy(() => import('./pages/dokumentasi/LogPerubahan'));

// Dokumen
const DokumenMonitoring = lazy(() => import('./pages/dokumen/Monitoring'));

// BMN (Barang Milik Negara)
const BmnMonitoring = lazy(() => import('./pages/bmn/BmnMonitoring'));
const BmnPengajuan = lazy(() => import('./pages/bmn/BmnPengajuan'));
const BmnPengajuanFormulir = lazy(() => import('./pages/bmn/BmnPengajuanFormulir'));
const BmnMasterBarang = lazy(() => import('./pages/bmn/BmnMasterBarang'));
const BmnMasterRekanan = lazy(() => import('./pages/bmn/BmnMasterRekanan'));
const BmnMasterRuangan = lazy(() => import('./pages/bmn/BmnMasterRuangan'));
const BmnTindakLanjut = lazy(() => import('./pages/bmn/BmnTindakLanjut'));
const BmnTindakLanjutDetail = lazy(() => import('./pages/bmn/BmnTindakLanjutDetail'));
const BmnUsulanPenghapusan = lazy(() => import('./pages/bmn/BmnUsulanPenghapusan'));
const BmnSkPenghapusan = lazy(() => import('./pages/bmn/BmnSkPenghapusan'));
const BmnScan = lazy(() => import('./pages/bmn/BmnScan'));
const BmnDbr = lazy(() => import('./pages/bmn/BmnDbr'));
const BmnDbrPublik = lazy(() => import('./pages/bmn/BmnDbrPublik'));

// Keuangan
const KeuanganNotifikasi = lazy(() => import('./pages/keuangan/KeuanganNotifikasi'));
const KeuanganKategori = lazy(() => import('./pages/keuangan/KeuanganKategori'));
const KeuanganBlast = lazy(() => import('./pages/keuangan/KeuanganBlast'));

// Pengaturan
const BackupRestore = lazy(() => import('./pages/pengaturan/BackupRestore'));
const Roles = lazy(() => import('./pages/pengaturan/Roles'));
const Permissions = lazy(() => import('./pages/pengaturan/Permissions'));
const Profil = lazy(() => import('./pages/pengaturan/Profil'));
const Theme = lazy(() => import('./pages/pengaturan/Theme'));
const PengaturanAplikasi = lazy(() => import('./pages/pengaturan/PengaturanAplikasi'));

// Alamat lama memakai ?tab=...; sekarang setiap tab adalah halaman sendiri
const BmnTabLama = ({ utama, lain, tabLain }) => {
  const [searchParams] = useSearchParams();
  return <Navigate to={searchParams.get('tab') === tabLain ? lain : utama} replace />;
};

// Stiker QR lama memakai alamat /bmn/qr/{token}
const BmnQrRedirect = () => {
  const { qrToken } = useParams();
  return <Navigate to={`/bmn/scan/${encodeURIComponent(qrToken)}`} replace />;
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <Router>
          <AuthProvider>
            <Suspense fallback={<Loading />}>
              <Routes>
                {/* Public Routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/auth/sso/callback" element={<SsoCallback />} />
                <Route path="/sso/callback" element={<SsoCallback />} />
                <Route path="/laporan-public/:token" element={<LaporanPublic />} />
                <Route path="/aktivitas-public/:token" element={<AktivitasPublic />} />
                {/* QR pintu ruangan BMN, dibuka dengan token acak tanpa login */}
                <Route path="/bmn/dbr/:token" element={<BmnDbrPublik />} />
                <Route path="/bmn/dbr/:token/snapshot/:snapshotId" element={<BmnDbrPublik />} />

                {/* Protected Routes */}
                <Route element={<ProtectedRoute />}>
                  <Route path="/" element={<Dashboard />} />

                  {/* Penugasan - Permohonan */}
                  <Route path="/penugasan/permohonan" element={<Permohonan />} />
                  <Route path="/penugasan/permohonan/create" element={<PermohonanCreate />} />
                  <Route path="/penugasan/permohonan/edit/:slug" element={<PermohonanEdit />} />
                  <Route path="/penugasan/permohonan/view/:slug" element={<PermohonanDetail />} />
                  <Route path="/penugasan/permohonan/verify/:slug" element={<PermohonanVerify />} />
                  <Route path="/penugasan/permohonan/:slug/create-surat" element={<PermohonanCreateSurat />} />

                  {/* Backwards compatibility: old Perjalanan Dinas URLs for Permohonan */}
                  <Route path="/perjalanan-dinas/permohonan" element={<Permohonan />} />
                  <Route path="/perjalanan-dinas/permohonan/create" element={<PermohonanCreate />} />
                  <Route path="/perjalanan-dinas/permohonan/edit/:slug" element={<PermohonanEdit />} />
                  <Route path="/perjalanan-dinas/permohonan/view/:slug" element={<PermohonanDetail />} />
                  <Route path="/perjalanan-dinas/permohonan/verify/:slug" element={<PermohonanVerify />} />
                  <Route path="/perjalanan-dinas/permohonan/:slug/create-surat" element={<PermohonanCreateSurat />} />

                  {/* Penugasan - Surat Tugas: Excluded for Kepala */}
                  <Route element={<RoleRoute excluded={KEPALA_EXCLUDED_ROLES} />}>
                    <Route path="/penugasan/surat-tugas" element={<SuratTugas />} />
                    <Route path="/penugasan/surat-tugas/create" element={<SuratTugasCreate />} />
                    <Route path="/penugasan/surat-tugas/edit/:slug" element={<SuratTugasEdit />} />
                    <Route path="/penugasan/surat-tugas/view/:slug" element={<SuratTugasDetail />} />

                    {/* Backwards compatibility: old Perjalanan Dinas URLs for Surat Tugas */}
                    <Route path="/perjalanan-dinas/surat-tugas" element={<SuratTugas />} />
                    <Route path="/perjalanan-dinas/surat-tugas/create" element={<SuratTugasCreate />} />
                    <Route path="/perjalanan-dinas/surat-tugas/edit/:slug" element={<SuratTugasEdit />} />
                    <Route path="/perjalanan-dinas/surat-tugas/view/:slug" element={<SuratTugasDetail />} />
                  </Route>

                  {/* Laporan: Accessible to all (based on 'kecuali surat laporan' for Kepala) */}
                  <Route path="/perjalanan-dinas/laporan" element={<Laporan />} />
                  <Route path="/perjalanan-dinas/laporan/create" element={<LaporanCreate />} />
                  <Route path="/perjalanan-dinas/laporan/edit/:slug" element={<LaporanEdit />} />
                  <Route path="/perjalanan-dinas/laporan/view/:slug" element={<LaporanDetail />} />

                  {/* Rincian Biaya: Excluded for Kepala */}
                  <Route element={<RoleRoute excluded={KEPALA_EXCLUDED_ROLES} />}>
                    <Route path="/perjalanan-dinas/rincian-biaya" element={<RincianBiaya />} />
                    <Route path="/perjalanan-dinas/rincian-biaya/:slug" element={<RincianBiayaDetail mode="view" />} />
                    <Route path="/perjalanan-dinas/rincian-biaya/edit/:slug" element={<RincianBiayaDetail mode="edit" />} />
                  </Route>

                  <Route path="/perjalanan-dinas/rekap/akun" element={<RekapAkun />} />
                  <Route path="/perjalanan-dinas/rekap/pegawai" element={<RekapPegawai />} />

                  {/* Monitoring Routes */}
                  <Route path="/monitoring/kalender" element={<Kalender />} />
                  <Route path="/monitoring/matriks" element={<Matriks />} />

                  {/* Aktivitas Pegawai: superadmin, admin, kepala, operator */}
                  <Route element={<RoleRoute allowed={AKTIVITAS_ACCESS_ROLES} />}>
                    <Route path="/aktivitas" element={<Aktivitas />} />
                    <Route path="/aktivitas/cetak-qr" element={<AktivitasCetakQr />} />
                  </Route>

                  {/* Master Data */}
                  <Route element={<RoleRoute excluded={KEPALA_EXCLUDED_ROLES} />}>
                    <Route path="/master/satuan-kerja" element={<SatuanKerja />} />
                    <Route path="/master/tim-kerja" element={<TimKerja />} />
                    <Route path="/master/pok" element={<POK />} />
                    <Route path="/master/pegawai" element={<Pegawai />} />
                    <Route path="/master/mitra" element={<Mitra />} />
                    <Route path="/master/stakeholder" element={<Stakeholder />} />
                    <Route path="/master/ruangan" element={<RapatRuangan />} />
                  </Route>

                  <Route element={<RoleRoute allowed={MASTER_PERJADIN_ROLES} />}>
                    <Route path="/master/akun-bank" element={<AkunBank />} />
                    <Route path="/master/jabatan-perjadin" element={<JabatanPerjadin />} />
                  </Route>

                  {/* Akun Zoom, Pengguna, Configs: Only for Admins/Superadmins */}
                  <Route element={<RoleRoute allowed={ADMIN_ROLES} />}>
                    <Route path="/master/akun-zoom" element={<AkunZoom />} />
                    <Route path="/master/pengguna" element={<Pengguna />} />
                    <Route path="/master/configs" element={<Configs />} />
                  </Route>

                  {/* Informasi: For Admins/Superadmins and informasi-* roles */}
                  <Route element={<RoleRoute allowed={INFORMASI_ROLES} />}>
                    <Route path="/master/informasi" element={<Informasi />} />
                  </Route>

                  {/* Rapat */}
                  <Route element={<RoleRoute excluded={RAPAT_KEPALA_EXCLUDED_ROLES} />}>
                    <Route path="/rapat/booking" element={<RapatBooking />} />
                    <Route path="/rapat/booking/create" element={<RapatBookingCreate />} />
                    <Route path="/rapat/booking/edit/:slug" element={<RapatBookingEdit />} />
                    <Route path="/rapat/booking/view/:slug" element={<RapatBookingDetail />} />
                    <Route path="/rapat/booking/submit/:slug" element={<RapatBookingSubmit />} />
                    <Route path="/rapat/tindak-lanjut" element={<RapatTindakLanjut />} />
                    <Route path="/rapat/monitoring/kalender" element={<RapatKalender />} />
                    <Route path="/rapat/monitoring/statistik" element={<RapatMonitoring />} />
                    <Route path="/rapat/monitoring/rekapitulasi" element={<RapatRekapitulasi />} />
                  </Route>
                  <Route path="/rapat/kalender" element={<Navigate to="/rapat/monitoring/kalender" replace />} />
                  <Route path="/rapat/monitoring" element={<Navigate to="/rapat/monitoring/statistik" replace />} />
                  <Route path="/rapat/rekapitulasi" element={<Navigate to="/rapat/monitoring/rekapitulasi" replace />} />

                  {/* Dokumentasi: All */}
                  <Route path="/dokumentasi/panduan" element={<Panduan />} />
                  <Route path="/dokumentasi/diskusi" element={<Diskusi />} />
                  <Route path="/dokumentasi/log-perubahan" element={<LogPerubahan />} />

                  {/* Dokumen */}
                  <Route path="/dokumen/pengajuan/surat-masuk" element={<SuratMasuk />} />
                  <Route path="/dokumen/pengajuan/surat-keluar" element={<SuratKeluar />} />
                  <Route path="/dokumen/pengajuan/sertifikat" element={<Sertifikat />} />
                  <Route path="/dokumen/pengajuan/penghargaan" element={<Penghargaan />} />
                  <Route path="/dokumen/pengajuan/laporan" element={<LaporanDokumen />} />
                  <Route path="/dokumen/pengajuan/nota-dinas" element={<NotaDinas />} />
                  <Route path="/dokumen/pengajuan/memo" element={<Memo />} />
                  <Route path="/dokumen/pengajuan/sop" element={<SOP />} />
                  <Route path="/dokumen/pengajuan/koperasi" element={<Koperasi />} />
                  <Route path="/dokumen/pengajuan/dwp" element={<DWP />} />
                  <Route path="/dokumen/pengajuan/fp-bos" element={<FPBOS />} />
                  <Route path="/dokumen/monitoring" element={<DokumenMonitoring />} />

                  {/* BMN (Barang Milik Negara) - Semua pegawai */}
                  <Route path="/bmn" element={<Navigate to="/bmn/monitoring" replace />} />
                  <Route path="/bmn/monitoring" element={<BmnMonitoring />} />
                  <Route path="/bmn/monitoring/dbr/:ruanganId" element={<BmnDbr />} />
                  <Route path="/bmn/pengajuan" element={<BmnPengajuan />} />
                  <Route path="/bmn/pengajuan/formulir" element={<BmnPengajuanFormulir />} />
                  <Route path="/bmn/scan" element={<BmnScan />} />
                  <Route path="/bmn/scan/:qrToken" element={<BmnScan />} />
                  <Route path="/bmn/qr/:qrToken" element={<BmnQrRedirect />} />

                  {/* BMN - Admin TI & Admin BMN */}
                  <Route element={<RoleRoute allowed={BMN_TINDAK_LANJUT_ROLES} />}>
                    <Route path="/bmn/tindak-lanjut" element={<BmnTindakLanjut />} />
                    <Route path="/bmn/tindak-lanjut/:id" element={<BmnTindakLanjutDetail />} />
                  </Route>

                  {/* BMN - Admin BMN */}
                  <Route element={<RoleRoute allowed={BMN_ADMIN_ROLES} />}>
                    <Route path="/bmn/data-master" element={<BmnTabLama utama="/bmn/data-master/barang" lain="/bmn/data-master/rekanan" tabLain="rekanan" />} />
                    <Route path="/bmn/data-master/barang" element={<BmnMasterBarang />} />
                    <Route path="/bmn/data-master/ruangan" element={<BmnMasterRuangan />} />
                    <Route path="/bmn/data-master/rekanan" element={<BmnMasterRekanan />} />
                    <Route path="/bmn/penghapusan" element={<BmnTabLama utama="/bmn/penghapusan/usulan" lain="/bmn/penghapusan/sk" tabLain="sk" />} />
                    <Route path="/bmn/penghapusan/usulan" element={<BmnUsulanPenghapusan />} />
                    <Route path="/bmn/penghapusan/sk" element={<BmnSkPenghapusan />} />
                  </Route>

                  {/* Keuangan - Superadmin, Admin, Keuangan Roles */}
                  <Route element={<RoleRoute allowed={KEUANGAN_NOTIFIKASI_ROLES} />}>
                    <Route path="/keuangan/notifikasi" element={<KeuanganNotifikasi />} />
                    <Route path="/keuangan/kategori" element={<KeuanganKategori />} />
                    <Route path="/keuangan/blast" element={<KeuanganBlast />} />
                    <Route path="/keuangan" element={<Navigate to="/keuangan/notifikasi" replace />} />
                  </Route>

                  {/* Pengaturan */}
                  <Route element={<RoleRoute allowed={SUPERADMIN_ROLES} />}>
                    <Route path="/pengaturan/aplikasi" element={<PengaturanAplikasi />} />
                    <Route path="/pengaturan/theme" element={<Theme />} />
                    <Route path="/pengaturan/tema" element={<Navigate to="/pengaturan/theme" replace />} />
                    <Route path="/pengaturan/backup-restore" element={<BackupRestore />} />
                    <Route path="/pengaturan/roles" element={<Roles />} />
                    <Route path="/pengaturan/permissions" element={<Permissions />} />
                  </Route>

                  {/* Profil: All */}
                  <Route path="/pengaturan/profil" element={<Profil />} />
                </Route>
              </Routes>
            </Suspense>
          </AuthProvider>
        </Router>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;