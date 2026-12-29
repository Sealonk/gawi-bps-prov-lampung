<?php

use App\Http\Controllers\Aktivitas\AktivitasController;
use App\Http\Controllers\Aktivitas\AktivitasPublicController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\LogoutController;
// Master Controllers
use App\Http\Controllers\Auth\ProfilController;
use App\Http\Controllers\Auth\SsoController;
// BMN Controllers
use App\Http\Controllers\BMN\BmnBarangController;
use App\Http\Controllers\BMN\BmnBerkasController;
use App\Http\Controllers\BMN\BmnDbrController;
use App\Http\Controllers\BMN\BmnDbrPublikController;
use App\Http\Controllers\BMN\BmnPengajuanController;
use App\Http\Controllers\BMN\BmnPenghapusanController;
use App\Http\Controllers\BMN\BmnPerpindahanController;
use App\Http\Controllers\BMN\BmnRekananController;
use App\Http\Controllers\BMN\BmnRuanganController;
use App\Http\Controllers\BMN\BmnTindakLanjutController;
use App\Http\Controllers\Dashboard\HomeController;
use App\Http\Controllers\Dokumentasi\DiskusiController;
use App\Http\Controllers\Dokumentasi\DiskusiVoteController;
use App\Http\Controllers\Dokumentasi\PanduanController;
use App\Http\Controllers\FileProxyController;
use App\Http\Controllers\Keuangan\KeuanganNotifikasiController;
use App\Http\Controllers\Master\BankAccountController;
use App\Http\Controllers\Master\ConfigController;
use App\Http\Controllers\Master\InformasiController;
use App\Http\Controllers\Master\MitraController;
use App\Http\Controllers\Master\PegawaiController;
// Perjalanan Dinas Controllers
use App\Http\Controllers\Master\PerjadinJabatanController;
use App\Http\Controllers\Master\PokController;
use App\Http\Controllers\Master\SatuanKerjaController;
use App\Http\Controllers\Master\StakeholderController;
use App\Http\Controllers\Master\TimKerjaController;
use App\Http\Controllers\Master\UserController;
use App\Http\Controllers\Master\ZoomAccountController;
use App\Http\Controllers\Pengaturan\AplikasiController;
use App\Http\Controllers\Pengaturan\BackupRestoreController;
// Dokumentasi Controllers
use App\Http\Controllers\Pengaturan\PermissionController;
use App\Http\Controllers\Pengaturan\RoleController;
use App\Http\Controllers\Pengaturan\ThemeController;
use App\Http\Controllers\PerjalananDinas\LaporanController;
// Pengaturan Controllers
use App\Http\Controllers\PerjalananDinas\LaporanFotoController;
use App\Http\Controllers\PerjalananDinas\LaporanPublicController;
use App\Http\Controllers\PerjalananDinas\MonitoringController;
use App\Http\Controllers\PerjalananDinas\PelaksanaController;
use App\Http\Controllers\PerjalananDinas\PermohonanSuratTugasController;
use App\Http\Controllers\PerjalananDinas\RekapitulasiController;
// Rapat Controllers
use App\Http\Controllers\PerjalananDinas\RincianBiayaController;
use App\Http\Controllers\PerjalananDinas\SuratPernyataanController;
use App\Http\Controllers\PerjalananDinas\SuratTugasController;
use App\Http\Controllers\PerjalananDinas\TindakLanjutController;
use App\Http\Controllers\Rapat\RapatApprovalController;
use App\Http\Controllers\Rapat\RapatBookingController;
// Auth Controllers
use App\Http\Controllers\Rapat\RapatDocumentController;
use App\Http\Controllers\Rapat\RapatRoomController;
use App\Http\Controllers\Rapat\RapatTindakLanjutController;
use Illuminate\Http\Request;
// Dashboard Controllers
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

Route::middleware('auth:sanctum')->get('/user', function (Request $request) {
    return $request->user();
});

// Fallback for unauthorized API requests to return JSON instead of redirecting to [login] route
Route::get('/login', function () {
    return response()->json([
        'status' => 'error',
        'message' => 'Unauthenticated. Please login to continue.',
    ], 401);
})->name('login');

// Auth Routes
// Fixed: Using specific methods instead of apiResource to avoid excessive routes
Route::post('/auth/login', [LoginController::class, 'store']);

// Proxy read/download file terpusat (GAWI File Uploader + fallback storage lokal)
Route::get('/files/read', [FileProxyController::class, 'read']);
Route::get('/files/download', [FileProxyController::class, 'download']);
// Proxy foto profil pegawai berdasarkan nip_baru (HTTPS-safe, bebas blokir CORP Wawai)
Route::get('/pegawai/{nipBaru}/foto', [PegawaiController::class, 'foto']);
// Route::get('/auth/sso/redirect', [SsoController::class, 'redirect']);
// Route::get('/auth/sso/callback', [SsoController::class, 'callback']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [LogoutController::class, 'store']);
    Route::get('/auth/profil', [ProfilController::class, 'index']);
    Route::put('/auth/profil', [ProfilController::class, 'update']);
});
// Note: Keeping apiResource commented out for reference to original request
// Route::apiResource('/auth/login', LoginController::class);
// Route::apiResource('/auth/logout', LogoutController::class);
// Route::apiResource('/auth/sso', SsoController::class);
// Route::apiResource('/auth/profil', ProfilController::class);

// Dashboard Routes
// Fixed: Using specific method for Home
Route::middleware('auth:sanctum')->prefix('dashboard')->group(function () {
    Route::get('home', [HomeController::class, 'index']);
    Route::get('stats', [HomeController::class, 'stats']);
    Route::get('chart', [HomeController::class, 'chart']);
    Route::get('rapat-today', [HomeController::class, 'rapatToday']);
    Route::get('travel-today', [HomeController::class, 'travelToday']);
    Route::get('notifications', [HomeController::class, 'notifications']);
    Route::post('notifications/read', [HomeController::class, 'markNotificationRead']);
    Route::post('notifications/read-all', [HomeController::class, 'markAllNotificationsRead']);
});
// Route::apiResource('/dashboard/home', HomeController::class);

// Master Routes
Route::middleware('auth:sanctum')->prefix('master')->group(function () {
    Route::prefix('lookup')->group(function () {
        Route::get('satuan-kerja', [SatuanKerjaController::class, 'lookup']);
        Route::get('tim-kerja', [TimKerjaController::class, 'lookup']);
        Route::get('pegawai', [PegawaiController::class, 'lookup']);
        Route::get('pengguna', [UserController::class, 'lookup']);
        Route::get('pok', [PokController::class, 'lookup']);
        Route::get('akun-zoom', [ZoomAccountController::class, 'lookup']);
        Route::get('mitra', [MitraController::class, 'lookup']);
        Route::get('stakeholder', [StakeholderController::class, 'lookup']);
        Route::get('personil', [StakeholderController::class, 'unifiedPersonilLookup']);
        Route::get('ruangan', [RapatRoomController::class, 'lookup']);
    });
    Route::post('pegawai/import', [PegawaiController::class, 'import']);
    Route::match(['get', 'post'], 'pegawai/export', [PegawaiController::class, 'export']);
    Route::post('pegawai/sync', [PegawaiController::class, 'sync']);
    Route::get('pegawai/search-external', [PegawaiController::class, 'searchExternal']);
    Route::post('pegawai/store-external', [PegawaiController::class, 'storeFromExternal']);
    Route::apiResource('pegawai', PegawaiController::class);
    Route::post('satuan-kerja/import', [SatuanKerjaController::class, 'import']);
    Route::match(['get', 'post'], 'satuan-kerja/export', [SatuanKerjaController::class, 'export']);
    Route::get('satuan-kerja/kode/{kode}', [SatuanKerjaController::class, 'showByKode']);
    Route::apiResource('satuan-kerja', SatuanKerjaController::class);
    Route::post('tim-kerja/import', [TimKerjaController::class, 'import']);
    Route::match(['get', 'post'], 'tim-kerja/export', [TimKerjaController::class, 'export']);
    Route::apiResource('tim-kerja', TimKerjaController::class);
    Route::post('mitra/import', [MitraController::class, 'import']);
    Route::match(['get', 'post'], 'mitra/export', [MitraController::class, 'export']);
    Route::post('mitra/{id}/move-to-stakeholder', [MitraController::class, 'moveToStakeholder']);
    Route::apiResource('mitra', MitraController::class);
    Route::post('stakeholder/import', [StakeholderController::class, 'import']);
    Route::apiResource('stakeholder', StakeholderController::class);
    Route::post('pengguna/bulk-roles', [UserController::class, 'bulkAssignRoles']);
    Route::post('pengguna/import', [UserController::class, 'import']);
    Route::match(['get', 'post'], 'pengguna/export', [UserController::class, 'export']);
    Route::apiResource('pengguna', UserController::class); // Mapped to UserController
    Route::post('akun-zoom/import', [ZoomAccountController::class, 'import']);
    Route::match(['get', 'post'], 'akun-zoom/export', [ZoomAccountController::class, 'export']);
    Route::apiResource('akun-zoom', ZoomAccountController::class);
    Route::post('pok/import', [PokController::class, 'import']);
    Route::match(['get', 'post'], 'pok/export', [PokController::class, 'export']);
    Route::apiResource('pok', PokController::class);
    Route::post('bank-accounts/import', [BankAccountController::class, 'import']);
    Route::match(['get', 'post'], 'bank-accounts/export', [BankAccountController::class, 'export']);
    Route::apiResource('bank-accounts', BankAccountController::class);

    Route::get('configs/lookup', [ConfigController::class, 'lookup']);
    Route::get('configs/by-key/{key}', [ConfigController::class, 'getByKey']);
    Route::apiResource('configs', ConfigController::class);

    Route::get('informasi/lookup', [InformasiController::class, 'lookup']);
    Route::get('informasi/aktif', [InformasiController::class, 'aktif']);
    Route::post('informasi/{id}/submit', [InformasiController::class, 'submit']);
    Route::post('informasi/{id}/approve', [InformasiController::class, 'approve']);
    Route::post('informasi/{id}/reject', [InformasiController::class, 'reject']);
    Route::post('informasi/{id}/publish', [InformasiController::class, 'publish']);
    Route::apiResource('informasi', InformasiController::class);

    Route::get('perjadin/jabatan/template', [PerjadinJabatanController::class, 'downloadTemplate']);
    Route::post('perjadin/jabatan/import', [PerjadinJabatanController::class, 'import']);
    Route::match(['get', 'post'], 'perjadin/jabatan/export', [PerjadinJabatanController::class, 'export']);
    Route::apiResource('perjadin/jabatan', PerjadinJabatanController::class);
});

// Perjalanan Dinas Routes
// Public routes: tanpa login
Route::get('perjalanan-dinas/laporan-foto/{id}/view', [LaporanFotoController::class, 'view']);
Route::get('perjalanan-dinas/laporan/{slug}/generate-pdf', [LaporanController::class, 'generatePdf']);
Route::get('perjalanan-dinas/surat-tugas/{slug}/generate-pdf', [SuratTugasController::class, 'generatePdf']);
Route::get('perjalanan-dinas/surat-tugas/{id}/download', [SuratTugasController::class, 'download']);
Route::get('generations/surat-tugas/{slug}/generate-pdf', [SuratTugasController::class, 'generatePdf']);
Route::get('generations/surat-tugas/{id}/download', [SuratTugasController::class, 'download']);
Route::get('generations/laporan/{slug}/generate-pdf', [LaporanController::class, 'generatePdf']);
Route::get('generations/rincian-biaya/{slug}/generate-pdf', [RincianBiayaController::class, 'generatePdf']);

// Public File Storage Endpoint (melayani akses file storage melalui /api/storage/...)
Route::get('storage/{path}', function ($path) {
    if (! Storage::disk('public')->exists($path)) {
        abort(404, 'File not found');
    }

    return Storage::disk('public')->response($path);
})->where('path', '.*');

// Aktivitas pegawai: halaman publik hasil scan QR (tanpa auth)
Route::get('aktivitas/publik/{token}/direktori', [AktivitasPublicController::class, 'direktori'])->middleware('throttle:30,1');
Route::get('aktivitas/publik/{token}/foto', [AktivitasPublicController::class, 'foto'])->middleware('throttle:600,1');
Route::get('aktivitas/publik/{token}', [AktivitasPublicController::class, 'show'])->middleware('throttle:60,1');

// BMN: Daftar Barang Ruangan hasil scan QR pintu (tanpa auth, hanya baca)
Route::prefix('publik/dbr/{token}')->middleware('throttle:60,1')->group(function () {
    Route::get('/', [BmnDbrPublikController::class, 'show']);
    Route::get('snapshots/{id}', [BmnDbrPublikController::class, 'snapshot'])->whereNumber('id');
    Route::get('snapshots/{id}/pdf', [BmnDbrPublikController::class, 'pdf'])->whereNumber('id');
});

// Aktivitas pegawai: admin
Route::middleware('auth:sanctum')->prefix('aktivitas')->group(function () {
    Route::get('/', [AktivitasController::class, 'index']);
    Route::get('tokens', [AktivitasController::class, 'tokens']);
    Route::get('pegawai/{nip}', [AktivitasController::class, 'show']);
    Route::post('pegawai/{nip}/regenerate-token', [AktivitasController::class, 'regenerateToken']);
    Route::post('kegiatan', [AktivitasController::class, 'storeKegiatan']);
    Route::put('kegiatan/{slug}', [AktivitasController::class, 'updateKegiatan']);
    Route::delete('kegiatan/{slug}', [AktivitasController::class, 'destroyKegiatan']);
});

// Public laporan access routes (tanpa auth)
Route::get('laporan/publik/{token}', [LaporanPublicController::class, 'show']);
Route::get('laporan/publik/{token}/preview-pdf', [LaporanPublicController::class, 'previewPdf']);
Route::get('laporan/publik/{token}/file-laporan', [LaporanPublicController::class, 'viewFileLaporan']);
Route::post('laporan/publik/{token}/setup-pin', [LaporanPublicController::class, 'setupPin']);
Route::post('laporan/publik/{token}/verify-pin', [LaporanPublicController::class, 'verifyPin']);
Route::post('laporan/publik/{token}/verify-no-surat', [LaporanPublicController::class, 'verifyNoSurat']);
Route::post('laporan/publik/{token}/verify', [LaporanPublicController::class, 'verify']);
Route::get('laporan/publik/{token}/{nipNik}', [LaporanPublicController::class, 'laporan']);
Route::post('laporan/publik/{token}/submit', [LaporanPublicController::class, 'submit']);

Route::middleware('auth:sanctum')->prefix('perjalanan-dinas')->group(function () {
    Route::get('permohonan/template', [PermohonanSuratTugasController::class, 'downloadTemplate']);
    Route::post('permohonan/import', [PermohonanSuratTugasController::class, 'import']);
    Route::get('permohonan', [PermohonanSuratTugasController::class, 'index']);
    Route::post('permohonan', [PermohonanSuratTugasController::class, 'store']);
    Route::get('permohonan/{id}', [PermohonanSuratTugasController::class, 'show']);
    Route::put('permohonan/{id}', [PermohonanSuratTugasController::class, 'update']);
    Route::delete('permohonan/{id}', [PermohonanSuratTugasController::class, 'destroy']);
    Route::post('permohonan/{id}/submit', [PermohonanSuratTugasController::class, 'submit']);
    Route::post('permohonan/{id}/approve', [PermohonanSuratTugasController::class, 'approve']);
    Route::post('permohonan/{id}/reject', [PermohonanSuratTugasController::class, 'reject']);
    Route::post('permohonan/{id}/pelaksana', [PermohonanSuratTugasController::class, 'updatePelaksana']);
    Route::post('permohonan/{id}/create-surat', [PermohonanSuratTugasController::class, 'createSuratTugas']);

    Route::get('surat-tugas/last-number', [SuratTugasController::class, 'lastNumber']);
    Route::get('surat-tugas/template', [SuratTugasController::class, 'downloadTemplate']);
    Route::post('surat-tugas/import', [SuratTugasController::class, 'import']);
    Route::post('surat-tugas/{id}/upload', [SuratTugasController::class, 'uploadFile']);
    Route::get('surat-tugas/{id}/generate-word', [SuratTugasController::class, 'generateWord']);
    Route::post('surat-tugas/{id}/public-link/generate', [SuratTugasController::class, 'generatePublicLink']);
    Route::post('surat-tugas/{id}/public-link/revoke', [SuratTugasController::class, 'revokePublicLink']);
    Route::post('surat-tugas/{id}/public-link/reset-pin', [SuratTugasController::class, 'resetPublicPin']);
    Route::apiResource('surat-tugas', SuratTugasController::class);

    Route::apiResource('surat-tugas.pelaksana', PelaksanaController::class)->shallow();
    Route::put('pelaksana/{id}/spd', [PelaksanaController::class, 'updateSpd']);

    Route::get('laporan/eligible/surat-tugas', [LaporanController::class, 'eligibleSuratTugas']);
    Route::post('laporan/{id}/approve', [LaporanController::class, 'approve']);
    Route::post('laporan/{id}/unapprove', [LaporanController::class, 'unapprove']);
    Route::post('laporan/{id}/reject', [LaporanController::class, 'reject']);
    Route::post('laporan/{id}/finish', [LaporanController::class, 'finish']);
    Route::post('laporan/{id}/upload', [LaporanController::class, 'uploadFile']);
    Route::get('laporan/{id}/download', [LaporanController::class, 'download']);
    Route::post('laporan/{id}/upload-kwitansi', [LaporanController::class, 'uploadKwitansi']);
    Route::get('laporan/{id}/download-kwitansi', [LaporanController::class, 'downloadKwitansi']);
    Route::get('laporan/{id}/generate', [LaporanController::class, 'generateWord']);
    Route::apiResource('laporan', LaporanController::class);

    Route::post('surat-pernyataan/penginapan-30/generate', [SuratPernyataanController::class, 'penginapan30']);
    Route::post('surat-pernyataan/tidak-menggunakan-kendaraan-dinas/generate', [SuratPernyataanController::class, 'tanpaKendaraanDinas']);

    Route::post('laporan-foto', [LaporanFotoController::class, 'store']);
    Route::delete('laporan-foto/{id}', [LaporanFotoController::class, 'destroy']);

    Route::get('rincian-biaya/{id}/bukti/{index}/view', [RincianBiayaController::class, 'viewBukti']);
    Route::apiResource('rincian-biaya', RincianBiayaController::class);

    Route::get('monitoring/matriks', [MonitoringController::class, 'matrix']);
    Route::get('monitoring/kalender', [MonitoringController::class, 'calendar']);
    Route::get('monitoring/detail', [MonitoringController::class, 'detail']);

    Route::get('rekapitulasi/by-akun', [RekapitulasiController::class, 'byAkun']);
    Route::get('rekapitulasi/by-akun/export', [RekapitulasiController::class, 'byAkunExport']);
    Route::get('rekapitulasi/by-akun/download-zip', [RekapitulasiController::class, 'byAkunDownloadZip']);
    Route::get('rekapitulasi/by-pegawai', [RekapitulasiController::class, 'byPegawai']);
    Route::get('rekapitulasi/by-pegawai/export', [RekapitulasiController::class, 'byPegawaiExport']);
    Route::get('rekapitulasi/by-pegawai-detail', [RekapitulasiController::class, 'byPegawaiDetail']);
});

// Dokumentasi Routes
Route::middleware('auth:sanctum')->prefix('dokumentasi')->group(function () {
    // Add custom routes before apiResource to ensure they take precedence
    Route::post('diskusi/{id}/reply', [DiskusiController::class, 'reply']);
    Route::post('diskusi/{id}/vote', [DiskusiVoteController::class, 'vote']);
    Route::get('panduan/{id}/download', [PanduanController::class, 'download']);
    Route::get('panduan/{id}/view', [PanduanController::class, 'view']);
    Route::apiResource('panduan', PanduanController::class);
    Route::apiResource('diskusi', DiskusiController::class);
    Route::apiResource('diskusi-vote', DiskusiVoteController::class);
});

// Pengaturan Routes
Route::get('pengaturan/aplikasi', [AplikasiController::class, 'index']); // Public endpoint for login page
Route::get('pengaturan/theme', [ThemeController::class, 'index']); // Public endpoint for global theme

Route::middleware('auth:sanctum')->prefix('pengaturan')->group(function () {
    Route::post('aplikasi', [AplikasiController::class, 'update']); // Use POST for update (or PUT)
    Route::post('theme', [ThemeController::class, 'update']);
    Route::post('theme/reset', [ThemeController::class, 'reset']);

    Route::get('roles/lookup', [RoleController::class, 'lookup']);
    Route::apiResource('roles', RoleController::class);
    Route::apiResource('permissions', PermissionController::class);

    // Backup Restore Routes (alias cadangan-data untuk menghindari blokir WAF/ModSecurity pada segmen URL "backup")
    foreach (['backup', 'cadangan-data'] as $backupPrefix) {
        Route::get($backupPrefix, [BackupRestoreController::class, 'index']);
        Route::post($backupPrefix, [BackupRestoreController::class, 'store']);
        Route::post("{$backupPrefix}/restore", [BackupRestoreController::class, 'restore']);
        Route::post("{$backupPrefix}/upload", [BackupRestoreController::class, 'upload']);
        Route::delete("{$backupPrefix}/{filename}", [BackupRestoreController::class, 'destroy']);
        Route::get("{$backupPrefix}/{filename}/download", [BackupRestoreController::class, 'download']);
    }
});

// Dokumen Routes
Route::middleware('auth:sanctum')->prefix('dokumen')->group(function () {
    Route::get('kode-surat', [\App\Http\Controllers\Dokumen\DokumenController::class, 'kodes']);
    Route::get('monitoring', [\App\Http\Controllers\Dokumen\DokumenController::class, 'monitoring']);
    Route::apiResource('dokumens', \App\Http\Controllers\Dokumen\DokumenController::class);
});

// Rapat Routes
Route::middleware('auth:sanctum')->prefix('rapat')->group(function () {
    Route::get('rekapitulasi', [RapatBookingController::class, 'rekapitulasi']);
    Route::get('rekapitulasi/all-satker', [RapatBookingController::class, 'rekapitulasiAllSatker']);
    Route::get('rooms/lookup', [RapatRoomController::class, 'lookup']);
    Route::post('rooms/import', [RapatRoomController::class, 'import']);
    Route::apiResource('rooms', RapatRoomController::class);
    Route::get('bookings/availability', [RapatBookingController::class, 'checkAvailability']);
    Route::get('bookings/schedule', [RapatBookingController::class, 'schedule']);
    Route::get('bookings/kalender', [RapatBookingController::class, 'kalender']);
    Route::get('monitoring/stats', [RapatBookingController::class, 'monitoringStats']);
    Route::get('monitoring/chart', [RapatBookingController::class, 'monitoringChart']);
    Route::get('monitoring/tindak-lanjut', [RapatBookingController::class, 'monitoringTindakLanjut']);
    Route::post('bookings/{id}/verify', [RapatBookingController::class, 'verify']);
    Route::post('bookings/{id}/submit', [RapatBookingController::class, 'submit']);
    Route::post('bookings/{id}/save-draft', [RapatBookingController::class, 'saveDraft']);
    Route::get('bookings/{id}/download-all', [RapatBookingController::class, 'downloadAll']);
    Route::apiResource('bookings', RapatBookingController::class);
    Route::post('approvals/{id}/approve', [RapatApprovalController::class, 'approve']);
    Route::post('approvals/{id}/reject', [RapatApprovalController::class, 'reject']);
    Route::post('approvals/{id}/finish', [RapatApprovalController::class, 'finish']);
    Route::apiResource('approvals', RapatApprovalController::class);
    Route::get('documents/{id}/download', [RapatDocumentController::class, 'download']);
    Route::apiResource('documents', RapatDocumentController::class);
    Route::get('tindak-lanjut/export', [RapatTindakLanjutController::class, 'export']);
    Route::apiResource('tindak-lanjut', RapatTindakLanjutController::class);
});

// BMN (Barang Milik Negara) Routes. Izin per aksi diperiksa di FormRequest dan controller.
Route::middleware('auth:sanctum')->prefix('bmn')->group(function () {
    // Berkas foto dan dokumen
    Route::post('berkas', [BmnBerkasController::class, 'store']);
    Route::get('berkas/{id}', [BmnBerkasController::class, 'show'])->whereUuid('id');

    // Barang: monitoring, scan, dan data master
    Route::get('scan', [BmnBarangController::class, 'scan']);
    Route::prefix('barangs')->controller(BmnBarangController::class)->group(function () {
        Route::get('/', 'index');
        Route::get('summary', 'summary');
        Route::get('tipe', 'tipe');
        Route::get('terpilih', 'terpilih');
        Route::get('kelompok/{jenis}', 'kelompok')->whereIn('jenis', ['orang', 'ruangan']);
        Route::get('export', 'export');
        Route::get('nup-berikutnya', 'nupBerikutnya');
        Route::post('cek-nup', 'cekNup');
        Route::get('kondisi', 'kondisi');
        Route::post('kondisi', 'updateKondisi');
        Route::post('bulk', 'store');
        Route::get('{id}', 'show')->whereNumber('id');
        Route::put('{id}', 'update')->whereNumber('id');
        Route::delete('{id}', 'destroy')->whereNumber('id');
    });

    // Master ruangan, master rekanan, dan Daftar Barang Ruangan (DBR)
    Route::get('ruangans/pilihan', [BmnRuanganController::class, 'pilihan']);
    Route::post('ruangans/{id}/ganti-token', [BmnRuanganController::class, 'gantiToken'])->whereNumber('id');
    Route::apiResource('ruangans', BmnRuanganController::class)->except('show')->parameters(['ruangans' => 'id'])->whereNumber('id');
    Route::apiResource('rekanans', BmnRekananController::class)->except('show')->parameters(['rekanans' => 'id'])->whereNumber('id');
    Route::get('ruangans/{ruanganId}/dbr', [BmnDbrController::class, 'show'])->whereNumber('ruanganId');
    Route::post('ruangans/{ruanganId}/snapshots', [BmnDbrController::class, 'buatSnapshot'])->whereNumber('ruanganId');
    Route::get('snapshots/{id}', [BmnDbrController::class, 'snapshot'])->whereNumber('id');
    Route::put('snapshots/{id}/pdf', [BmnDbrController::class, 'simpanPdf'])->whereNumber('id');

    // Pengajuan pegawai
    Route::prefix('pengajuans')->controller(BmnPengajuanController::class)->group(function () {
        Route::get('/', 'index');
        Route::post('/', 'simpanDraft');
        Route::post('kirim', 'kirim');
        Route::get('pinjaman-aktif', 'pinjamanAktif');
        Route::get('{id}', 'show')->whereNumber('id');
        Route::put('{id}', 'simpanDraft')->whereNumber('id');
        Route::delete('{id}', 'destroy')->whereNumber('id');
        Route::get('{id}/draft', 'draft')->whereNumber('id');
        Route::post('{id}/kirim', 'kirim')->whereNumber('id');
        Route::get('{id}/bast', 'bast')->whereNumber('id');
    });

    // Tindak lanjut petugas
    Route::prefix('tindak-lanjut')->controller(BmnTindakLanjutController::class)->group(function () {
        Route::get('/', 'index');
        Route::get('rekap-pemeliharaan', 'rekap');
        Route::prefix('{id}')->whereNumber('id')->group(function () {
            Route::post('setujui', 'setujui');
            Route::post('tolak', 'tolak');
            Route::post('rekomendasi-ti', 'rekomendasi');
            Route::post('teruskan-rekanan', 'teruskan');
            Route::post('ganti-rekanan', 'gantiRekanan');
            Route::post('tunda', 'tunda');
            Route::post('selesaikan-langsung', 'selesaiLangsung');
            Route::post('selesaikan-perbaikan', 'selesai');
            Route::post('nota', 'nota');
            Route::post('serah-kembali', 'serahKembali');
            Route::post('tidak-bisa-diperbaiki', 'tidakBisa');
        });
    });

    // Barang Berpindah
    Route::get('perpindahans', [BmnPerpindahanController::class, 'index']);
    Route::post('barangs/{barangId}/perpindahan', [BmnPerpindahanController::class, 'store'])->whereNumber('barangId');
    Route::post('perpindahans/{id}/setujui', [BmnPerpindahanController::class, 'setujui'])->whereNumber('id');
    Route::post('perpindahans/{id}/tolak', [BmnPerpindahanController::class, 'tolak'])->whereNumber('id');

    // Penghapusan kolektif
    Route::prefix('penghapusan')->controller(BmnPenghapusanController::class)->group(function () {
        Route::get('penampungan', 'penampungan');
        Route::post('usulkan', 'usulkan');
        Route::post('batalkan', 'batalkan');
        Route::get('sk', 'daftarSk');
        Route::get('sk/kandidat', 'kandidatSk');
        Route::post('sk', 'simpanSk');
        Route::put('sk/{id}', 'simpanSk')->whereNumber('id');
        Route::delete('sk/{id}', 'hapusSk')->whereNumber('id');
        Route::post('sk/{id}/selesaikan', 'selesaikanSk')->whereNumber('id');
    });
});

// Keuangan Routes
Route::middleware('auth:sanctum')->prefix('keuangan')->group(function () {
    Route::get('notifikasis/summary', [KeuanganNotifikasiController::class, 'summary']);
    Route::get('notifikasis/template', [KeuanganNotifikasiController::class, 'downloadTemplate']);
    Route::get('notifikasis/template-pesan', [KeuanganNotifikasiController::class, 'getTemplateSetting']);
    Route::post('notifikasis/template-pesan', [KeuanganNotifikasiController::class, 'updateTemplateSetting']);
    Route::post('notifikasis/sync-contacts', [KeuanganNotifikasiController::class, 'syncContacts']);
    Route::post('notifikasis/import', [KeuanganNotifikasiController::class, 'import']);
    Route::post('notifikasis/send-batch', [KeuanganNotifikasiController::class, 'sendBatch']);
    Route::post('notifikasis/delete-batch', [KeuanganNotifikasiController::class, 'destroyBatch']);
    Route::post('notifikasis/manual', [KeuanganNotifikasiController::class, 'storeManual']);
    Route::post('notifikasis/kolektif', [KeuanganNotifikasiController::class, 'storeKolektif']);
    Route::get('notifikasis/recap', [KeuanganNotifikasiController::class, 'recapPenerima']);
    Route::post('notifikasis/recap/store', [KeuanganNotifikasiController::class, 'storeRekap']);
    Route::post('notifikasis/{id}/send', [KeuanganNotifikasiController::class, 'send']);
    Route::apiResource('notifikasis', KeuanganNotifikasiController::class);

    Route::get('kategoris/{id}/template', [KeuanganNotifikasiController::class, 'kategoriTemplate']);
    Route::post('kategoris/{id}/template', [KeuanganNotifikasiController::class, 'kategoriTemplateUpdate']);
    Route::get('kategoris', [KeuanganNotifikasiController::class, 'kategoriIndex']);
    Route::post('kategoris', [KeuanganNotifikasiController::class, 'kategoriStore']);
    Route::match(['put', 'patch'], 'kategoris/{id}', [KeuanganNotifikasiController::class, 'kategoriUpdate']);
    Route::delete('kategoris/{id}', [KeuanganNotifikasiController::class, 'kategoriDestroy']);
});