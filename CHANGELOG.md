# Changelog

Semua perubahan signifikan pada GAWI Apps akan dicatat di sini.
Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.1.0/) dan [Semantic Versioning](https://semver.org/lang/id/).

## [Unreleased]

### Added
- **(FE & BE)** Modul **BMN** terhubung penuh ke API: data master (barang, ruangan, rekanan), monitoring, pengajuan, tindak lanjut dan perbaikan, perpindahan, penghapusan dan SK kolektif, DBR beserta snapshot, BAST PDF, rekap pemeliharaan, notifikasi, dan pencarian cepat.
- **(FE & BE)** Halaman **Master Ruangan** dan DBR publik lewat QR pintu tanpa login (token acak per ruangan, tanpa nama pemegang).
- **(BE)** Role `bmn-superadmin`, `bmn-admin`, dan `bmn-operator-ti`, serta 7 migrasi `2026_12_29_10000x`.

### Changed
- **(FE & BE)** Pengelolaan BMN hanya untuk role `bmn-*` dan `*superadmin`. Admin modul lain menjadi pengguna biasa di modul BMN.
- **(BE)** Test berjalan di database `db_gawi_test`, bukan `db_gawi`. Test berhenti bila nama database tidak memuat `_test`.

### Removed
- **(FE)** Mode demo BMN beserta data contoh, simulasi scan, dan variabel `VITE_BMN_*`.
- **(BE)** Endpoint BMN lama `approve`, `reject`, `complete`, `qr/labels`, serta import dan template Excel di server (kini diproses di browser).

---

## [1.16.1] - 2026-12-15

### Added
- **(FE & BE)** Filter **Tanggal Permohonan Dibuat** pada menu Permohonan (`PermohonanSuratTugasService.php`, `Permohonan.jsx`):
  - Menambahkan filter `tanggal_dibuat` (`whereDate('created_at', ...)`) yang tersinkronisasi antara daftar tabel, ringkasan status pill tabs, dan filter tahun.
- **(FE & BE)** Filter **Tanggal Surat Tugas** pada menu Surat Tugas (`SuratTugasController.php`, `SuratTugasService.php`, `SuratTugas.jsx`):
  - Menambahkan filter `tgl_surat` (`whereDate('tgl_surat', ...)`) pada query utama & ringkasan status, lengkap dengan sinkronisasi otomatis ke filter tahun.
- **(FE & BE)** Filter **Bulan** (ditempatkan sebelum filter Tahun) pada menu Booking Rapat (`Booking.jsx`, `RapatBookingController.php`):
  - Menambahkan dropdown pilih bulan (`Semua Bulan`, `Januari`–`Desember`) dan menyelaraskan perhitungan `$summaryQuery` untuk rapat multi-hari saat bulan dan tahun dipilih bersamaan.

### Fixed
- **(FE & BE)** Anomali Booking Rapat Tidak Muncul di Daftar Booking (`RapatBookingController.php`, `RapatBookingService.php`, `Booking.jsx`):
  - Memperbaiki bug SQL `Unknown column 'penanggung_jawab'` pada pencarian (`search`) menjadi pencarian ke `nama_kegiatan`, `penanggung_jawab_nip_baru`, dan relasi `penanggungJawab` (`nama`/`nama_gelar`).
  - Membuka akses pilihan **Semua Satuan Kerja** pada filter satker untuk `admin`, `superadmin`, `rapat-operator-ti`, dan `rapat-operator-umum` agar selaras dengan Monitoring Statistik.
- **(BE)** Nomor Surat Tugas Sisipan (mis. `B-123.a`) Dianggap Duplikat (`SuratTugasController.php`, `PelaksanaParserService.php`):
  - Mempertahankan akhiran sisipan setelah angka urutan yang dipad 2 digit (mis. `B-123.a` → `B-123.a/18000/KP.650/2026`, `5.a` → `B-05.a/18000/KP.650/2026`).
- **(FE)** Error Validasi `pegawai.0.pegawai_id is invalid` pada Tambah Surat Tugas (`SuratTugasCreate.jsx`, `SuratTugasEdit.jsx`):
  - Mengubah nilai opsi dropdown Pegawai dari `nip_baru` menjadi `id` (sambil menyimpan `nip` terpisah untuk `nip_nik` dan `ketua_tim_nip_baru`) serta menambahkan `initialLabel` saat edit pelaksana.

---

## [1.16.0] - 2026-12-07

### Added
- **(FE & BE)** Dukungan **Multi-Ruangan Booking Rapat** (maksimal 2 ruangan dalam satu Satuan Kerja yang sama dengan 1x approval Umum) (`2026_12_02_100001_create_rapat_booking_rooms_table.php`, `RapatBooking.php`, `RapatBookingController.php`, `DashboardService.php`, `AktivitasService.php`, `rapatRoomHelper.js`, `Step1.jsx`, `BookingCreate.jsx`, `BookingEdit.jsx`, `Booking.jsx`, `BookingTable.jsx`, `BookingInfoCards.jsx`, `KalenderModals.jsx`).
- **(FE & BE)** Dukungan Pelaksana **Stakeholder** secara menyeluruh pada **Surat Tugas** dan **Laporan Perjalanan Dinas (Internal & Publik)**:
  - Menambahkan pilihan `Stakeholder` dengan pencarian async (`lookupStakeholder`) pada tambah/edit Surat Tugas (`SuratTugasCreate.jsx`, `SuratTugasEdit.jsx`), badge jumlah & modal detail (`SuratTugas.jsx`), serta badge warna amber pada Laporan Publik (`LaporanPublic.jsx`).
  - Menambahkan relasi `stakeholder()`, `resolveStakeholder()` (fallback `STK-{id}`), dan `resolveNama()` pada `PerjadinPelaksana.php`, serta dukungan penuh di `PelaksanaController.php`, `PelaksanaService.php`, `SuratTugasController.php`, `SuratTugasService.php`, `SuratTugasMutationService.php`, `SuratTugasDocumentService.php`, `LaporanController.php`, `LaporanPublicController.php`, `LaporanPublicService.php`, dan `LaporanDocumentService.php`.
- **(FE & BE)** Hak Akses **Hapus Booking Rapat Ter-approve** untuk `rapat-operator-umum` & `rapat-operator-ti` (`RapatBookingController.php`, `Booking.jsx`, `BookingDetail.jsx`, `useBookingDetail.js`):
  - Mengizinkan operator rapat menghapus booking yang sudah berstatus `disetujui` atau memiliki approval `approve` (selama belum `selesai`) untuk mengantisipasi pembatalan kegiatan rapat.
- **(FE & BE)** Akses **Verifikasi Booking Rapat** untuk `admin` & `superadmin` serta Penyempurnaan Verifikasi Hybrid (`config/roles.php`, `constants/roles.js`, `RapatBookingController.php`, `Booking.jsx`, `BookingTable.jsx`, `akunZoomService.js`):
  - Menambahkan `admin` dan `superadmin` ke grup `rapat_operator_ti` dan `rapat_operator_umum`.
  - Memastikan ikon verifikasi tetap tampil ketika approval TI atau Umum masih pending (termasuk pada rapat Hybrid), membatasi penyimpanan approval TI khusus `online`/`hybrid` dan Umum khusus `offline`/`hybrid`, serta menggunakan `/master/lookup/akun-zoom`.
- **(FE & BE)** Filter Satuan Kerja & Ketua Tim serta Tombol **Salin Template** & **Terapkan Template** pada Buat Laporan Perjalanan Dinas (`LaporanController.php`, `LaporanCreate.jsx`).
- **(BE)** Kredensial Opsional Terpisah untuk REST API Pegawai BPS (`SSO_BPS_API_CLIENT_ID` & `SSO_BPS_API_CLIENT_SECRET`) pada `config/services.php`, `BpsKeycloakPegawaiService.php`, dan `.env.example` (fallback otomatis ke `CLIENT_ID` / `CLIENT_SECRET`).

### Fixed
- **(FE & BE)** Pergeseran Tanggal (Off-by-One UTC) saat Edit Booking Rapat (`RapatBooking.php`, `BookingEdit.jsx`).
- **(FE)** Modal Edit Pelaksana Step 2 Permohonan (`PermohonanFormBase.jsx`, `MultiSelect.jsx`):
  - Menampilkan seluruh pelaksana terpilih (>1 orang) sebagai chip dan mengisi otomatis lokasi tujuan/tujuan lainnya saat modal edit dibuka.
- **(FE)** Pencocokan Role *Case-Insensitive* di `roleHelper.js` (`checkRole` & `hasExactRole`) agar selaras dengan backend.
- **(FE)** Password Autofill & Pesan Error Validasi 422 pada Master Pengguna (`Pengguna.jsx`):
  - Menambahkan `autoComplete="off"` pada form dan `autoComplete="new-password"` pada kolom password, serta menampilkan detail error validasi 422 per field.
- **(BE)** Nama Pelaksana Kosong pada PDF/Word Surat Tugas & Laporan Perjalanan Dinas (`SuratTugasController.php`, `SuratTugasDocumentService.php`, `LaporanController.php`, `LaporanPublicController.php`, `LaporanPublicService.php`, `LaporanDocumentService.php`):
  - Memperbaiki fallback `nama_gelar` kosong (`""`) agar jatuh ke `nama` dan meresolusi seluruh tipe pelaksana (`Organik`, `Mitra`, `Stakeholder`) melalui `PerjadinPelaksana::resolveNama()`.
- **(BE)** Error Foreign Key 1452 (`pembuat_laporan_nip_baru`) saat Submit Laporan Publik oleh Pelaksana Stakeholder/Mitra (`LaporanPublicController.php`, `LaporanPublicService.php`):
  - Memvalidasi kandidat NIP pembuat laporan terhadap `pegawais.nip_baru` dengan fallback ke pelaksana Organik lain → pembuat Surat Tugas → `null`.

---

## [1.15.2] - 2026-12-01

### Added
- **(FE & BE)** Dukungan Pemilik **Stakeholder** pada Master Akun Bank (`2026_12_01_100001_add_stakeholder_support_to_bank_accounts_table.php`, `BankAccount.php`, `SaveBankAccountRequest.php`, `BankAccountService.php`, `BankAccountController.php`, `BankAccountImport.php`, `useStakeholderLookup`, `AkunBank.jsx`, `AkunBankFormModal.jsx`, `AkunBankTable.jsx`):
  - Memperluas tipe pemilik rekening bank dari Pegawai & Mitra menjadi **Pegawai, Mitra, dan Stakeholder** (mendukung stakeholder dengan maupun tanpa NIP melalui relasi `stakeholder_id`), lengkap dengan tab ringkasan, filter, validasi duplikasi, impor Excel, dan pengujian `BankAccountTest`.
- **(FE & BE)** Opsi **Uang Representatif** pada Rincian Biaya khusus role `perjadin-operator-keuangan` (`config/roles.php`, `RincianBiayaController.php`, `roles.js`, `roleHelper.js`, `RincianBiayaDetail.jsx`, `RincianBiayaCreateModal.jsx`, `RincianBiayaEditModal.jsx`, `RincianBiayaItemsTable.jsx`):
  - Menambahkan jenis biaya `Uang Representatif` dengan proteksi ketat di UI (`hasExactRole`) dan API (HTTP 403 untuk selain `perjadin-operator-keuangan`).
- **(FE & BE)** **Summary Pill Tabs** & **Modal Daftar Pelaksana Surat Tugas** pada menu Rincian Biaya (`RincianBiayaService.php`, `RincianBiayaController.php`, `RincianBiaya.jsx`, `RincianBiayaTable.jsx`, `RincianBiayaModals.jsx`):
  - Menambahkan tab ringkasan status (`Semua`, `Menunggu Verifikasi`, `Disetujui`, `Perlu Revisi`, `Selesai`) dengan agregasi `summary` dari backend.
  - Badge jumlah pelaksana pada tabel Rincian Biaya kini dapat diklik untuk melihat daftar pelaksana lengkap (Nama, NIP/NIK, Ketua Tim, Tipe Pelaksana, dan Status Kehadiran).
- **(FE)** Dialog Pesan Terstruktur & Pengaturan Animasi Transisi di Tema (`sweetalert.js`, `alertTransition.js`, `AlertTransitionSection.jsx`, `Theme.jsx`, `index.css`, `errorHandler.js`):
  - Merombak tampilan alert menjadi struktur Header (ikon bulat semantik + judul), Content (rincian pesan & daftar poin validasi), dan Footer (tombol aksi berikon tanpa auto-dismiss untuk error/warning), dengan 5 pilihan animasi transisi (`Bottom-Up`, `Top-Down`, `Fade Halus`, `Slide Samping`, `Zoom Tengah`) di Pengaturan Tema.

### Changed
- **(FE)** Tata Letak & Visualisasi **Dashboard** (`Dashboard.jsx`, `StatCard.jsx`):
  - Memindahkan 4 kartu KPI utama ke bagian atas (di atas **Perlu Tindak Lanjut**), mengubah background kartu KPI menjadi gradien berwarna solid agar kontras dengan kartu outline **Perlu Tindak Lanjut**, serta memformat seluruh angka ribuan menggunakan pemisah titik (`id-ID`).
- **(FE)** Pembersihan Header **Kalender Rapat** & **Statistik Rapat** (`Kalender.jsx`, `Monitoring.jsx`):
  - Menghapus tombol dropdown **Aksi Lainnya** yang tidak diperlukan dari header kedua halaman tersebut.

### Fixed
- **(FE)** Filter **Cek Ketersediaan** Jadwal Rapat (`Step1.jsx`, `Step1Ketersediaan.jsx`):
  - Menyertakan jadwal **Hybrid** saat memilih jenis rapat **Offline** maupun **Online** (serta menampilkan seluruh jenis saat memilih **Hybrid**) lengkap dengan badge jenis rapat pada tabel ketersediaan.
- **(FE)** Format Batas Ukuran Berkas di `errorHandler.js`:
  - Memperbaiki tampilan batas ukuran `< 1024 KB` agar tampil dalam satuan `KB` (bukan `0 MB`) dan mengumpulkan daftar error validasi multi-field.

---

## [1.15.1] - 2026-11-30

### Added
- **(FE)** Tombol **Duplikat POK** pada Master POK (`PokTable.jsx`, `usePok.js`, `PokFormModal.jsx`, `POK.jsx`):
  - Menambahkan ikon aksi `Copy` pada setiap baris tabel untuk menduplikasi item POK ke modal *Duplikat POK* dengan seluruh field terisi otomatis agar mudah disesuaikan sebelum disimpan sebagai entri baru.
- **(FE)** Opsi **Masukkan ke Daftar Pengeluaran Riil (DPR)** pada Modal Tambah & Edit Rincian Biaya Tambahan (`RincianBiayaCreateModal.jsx`, `RincianBiayaEditModal.jsx`, `useRincianBiayaActions.js`, `useRincianBiayaDetail.js`, `RincianBiayaItemsTable.jsx`):
  - Memudahkan `perjadin-operator-keuangan` / admin menandai biaya tambahan (mis. transportasi tanpa bukti resmi) agar masuk ke halaman DPR langsung saat membuat atau mengubah item, disertai perhitungan live total di modal.

### Fixed
- **(FE)** Penamaan File Unduhan PDF Rincian Biaya (`useRincianBiaya.js`):
  - Mengembalikan unduhan langsung (`<a download>`) memakai nama file dari header `Content-Disposition` (`Rincian Biaya-{NoSurat}-{NamaPelaksana}.pdf`) menggantikan `window.open(blobUrl)` yang sebelumnya menghasilkan nama acak UUID.
- **(FE)** Dropdown Satuan Kerja pada Modal Form POK (`PokFormModal.jsx`):
  - Menambahkan fallback `kode_satuan_kerja || kode` dan `nama_satuan_kerja || nama` agar opsi satuan kerja tampil konsisten.

---

## [1.15.0] - 2026-11-30

### Added
- **(FE & BE)** Import Excel Template pada Master Stakeholder & Relasi Daerah:
  - Backend: `ImportStakeholderRequest`, `StakeholderImport` (`WithHeadingRow` & `WithMultipleSheets`, hanya membaca sheet pertama, normalisasi enum & label ramah untuk Jenis Kelamin, Tingkat Daerah, dan Status, upsert berdasarkan NIP atau Nama+Instansi, rollback atomik per baris), endpoint `POST /api/master/stakeholder/import`, serta Feature Test `StakeholderImportTest`.
  - Frontend: Utilitas `stakeholderExcel.js` (download `template_stakeholder.xlsx` beserta sheet *Petunjuk Pengisian* & format teks `@` untuk NIP/HP, plus validasi awal client) dan menu dropdown *Download Template Excel* / *Upload / Import Data Excel* di `Stakeholder.jsx`.
- **(FE & BE)** Pilihan Kategori **Stakeholder** pada Modal *Tambah Pelaksana, Lokasi, & Waktu* (`PermohonanFormBase.jsx`):
  - Dropdown Jenis Pelaksana kini mendukung **`Organik`**, **`Mitra`**, dan **`Stakeholder`** lengkap dengan pencarian live `lookupStakeholder`, penyimpanan `stakeholder_ids` di `PelaksanaParserService` & `PermohonanGeneratorService`, serta relasi `stakeholder()` pada `PerjadinPermohonanPelaksana`.
- **(BE)** Factory mPDF Terpusat (`MpdfFactory.php`) & Pengujian (`MpdfFactoryTest.php`):
  - Mendaftarkan font TrueType lokal (`Arial` & `Bookman Old Style` dari `backend/public/fonts`) secara otomatis ke seluruh generator PDF Perjalanan Dinas (`LaporanController`, `LaporanDocumentService`, `RincianBiayaPdfService`, `SuratPernyataanController`).

### Changed
- **(FE & BE)** Penyeragaman RBAC 3-Tingkat pada Master Data (`Pegawai`, `Mitra`, `Stakeholder`):
  - Dipusatkan di `backend/app/Support/MasterDataAccess.php`, `backend/config/roles.php`, dan `frontend/src/constants/roles.js`:
    1. `superadmin` & `admin`: akses penuh seluruh data (aktif & tidak aktif, seluruh satker) dan seluruh aksi CRUD/import/export/sync.
    2. `perjadin-operator-keuangan` & `general-operator-keuangan`: dapat tambah, edit, hapus, import, dan export khusus pada satuan kerjanya sendiri.
    3. `perjadin-operator` & `general-operator`: *read-only* (hanya lihat data aktif & tombol detail `Info`; seluruh endpoint mutasi mengembalikan HTTP 403).
- **(FE & BE)** Pencarian Pegawai Eksternal Murni via REST API Data Pegawai BPS (Keycloak):
  - Menghapus fallback API Wawai pada `PegawaiController::searchExternal()`, memperjelas pesan error saat gagal memperoleh token `client_credentials` di `BpsKeycloakPegawaiService`, mendukung seluruh endpoint (`/username`, `/email`, `/nip`, `/nipbaru`, `/unit`), serta menstandarkan form pencarian di `Pegawai.jsx` menggunakan `<Select>`, `<Input>`, dan `<Button>`.
- **(FE & BE)** Batas Ukuran Unggah Foto Dokumentasi Laporan menjadi **Maksimal 500 KB**:
  - Memperbarui keterangan form dan validasi client pada `LaporanCreate.jsx` & `LaporanPublic.jsx` serta validasi backend `foto_1..4` (`max:500`) di `LaporanController.php`.

### Fixed
- **(BE)** Perbaikan Font PDF Laporan Perjalanan Dinas (Arial Asli):
  - Mengganti file `backend/public/fonts/Arial - Regular.ttf` (yang sebelumnya keliru berisi `Arial Black`) dan varian Arial lainnya dengan font TrueType **Arial asli** (`ArialMT`), serta menerapkan `MpdfFactory` agar hasil generate PDF tidak lagi jatuh ke `DejaVuSans` maupun tampil tebal semua.
- **(FE)** Penyatuan Modal *Input Data SPD & Generate PDF* pada Rincian Biaya (`RincianBiayaModals.jsx`, `useRincianBiaya.js`, `RincianBiayaTable.jsx`):
  - Mengembalikan alur pilih Pelaksana + isi Nomor SPD & Tanggal SPD + Generate PDF dalam satu modal terpadu (dengan payload `{ no, tgl }` yang sesuai kontrak `PelaksanaController::updateSpd`) serta menyatukan ikon aksi ke kolom `Aksi`.
- **(FE & BE)** Visibilitas Data Menu Laporan Perjalanan Dinas untuk Superadmin & Admin:
  - Membuat pencocokan pola `RoleGroups::matchPattern()` bersifat *case-insensitive*, menambahkan `superadmin`/`Super Admin`/`admin`/`Admin` pada grup `perjadin_admin`, memperbaiki `LaporanController::index()` & `eligibleSuratTugas()`, serta menggunakan `ALL_ADMIN_ROLES` di `Laporan.jsx`.

---

## [1.14.0] - 2026-11-26

### Added
- **(Uploader & BE)** Integrasi Backup & Restore ZIP dengan Uploader API (Maks. 32 MB) & Isolasi Satker Dinamis:
  - Uploader (`uploader/app/config.py`, `storage.py`, `routes.py`, `.env.example`): Dukungan ekstensi `.zip` dengan batas `MAX_ZIP_SIZE_KB=32768` (32 MB), validasi *magic bytes* ZIP, endpoint baru `GET /api/v1/files/list` yang turut membaca metadata `manifest.json` di dalam arsip, serta pengecualian folder `pengaturan/backup/` dari backup media agar tidak rekursif.
  - Backend (`UploaderStorageService.php`, `BackupRestoreController.php`): Metode `uploadLocalFile()`, `listFiles()`, dan `downloadToTempFile()`; seluruh operasi backup (`store`, `upload`, `index`, `download`, `restore`, `destroy`) otomatis melalui Uploader API dengan kode satker dinamis per pengguna (`resolveBackupSatker`), bukan hardcoded `1800`.
- **(FE & BE)** Peningkatan Halaman Publik Aktivitas Pegawai (`/aktivitas-public/:token`, `v0.1.0`):
  - Backend (`AktivitasPublicController.php`): Menambahkan payload `bulan_ini`, `bulan_label`, dan `foto_url` pada respons detail publik tanpa login.
  - Frontend (`AktivitasPublic.jsx`, `AktivitasPublicNavbar.jsx`, `AktivitasPublicModals.jsx`, `useAktivitasPublic.js`): Mengikuti tema warna dinamis server (`--color-primary` → `--color-primary-hover`), menu titik tiga (`MoreVertical`) di pojok kanan atas dengan 3 modal slide-up berukuran seragam (`max-w-md`): **Scan QRCode** (kamera langsung, unggah gambar QR, atau tempel tautan), **Pilih Bulan** (bulan & tahun), dan **Tentang Aktivitas** (`v0.1.0`).
- **(FE)** Kolom **Pelaksana** & **Status** pada Tabel Rincian Biaya (`RincianBiayaTable.jsx`):
  - Menambahkan kolom **Pelaksana** di sebelah Satuan Kerja (menampilkan badge jumlah pelaksana beserta tooltip daftar nama) dan kolom **Status** laporan.

### Changed
- **(FE)** Penyempurnaan UX Mobile Halaman Publik Aktivitas (`AktivitasPublicNavbar.jsx`, `AktivitasPublicDirectory.jsx`, `AktivitasPublic.jsx`):
  - Mengganti ikon burger dengan ikon **GAWI** untuk membuka sidebar mobile; header sidebar bertema warna server dengan ikon GAWI + judul `AKTIVITAS PEGAWAI`, searchbar ukuran `sm`, ringkasan jumlah pegawai & satker, lalu heading `Daftar Pegawai`.
  - Memperbesar font judul `AKTIVITAS PEGAWAI` pada navbar, memindahkan **NIP** tepat di bawah nama pegawai, dan meringkas tampilan jabatan di frontend (`formatJabatanRingkas`) agar akhiran unit seperti `BPS Provinsi` / `BPS Kabupaten/Kota` tidak berulang.
- **(FE)** Standarisasi Ikon Aksi Tabel Rincian Biaya (`RincianBiayaTable.jsx`):
  - Menyeragamkan seluruh tombol aksi (Detail `Info`, Edit `Pencil`, PDF `PdfIcon`, Word `FileText`, SPD `FileCheck2`) ke gaya tombol ikon flat tanpa border berukuran seragam `20×20` mengikuti standar tabel Laporan.

### Fixed
- **(FE & BE)** Perbaikan Tabel, Rute Detail, dan Cetak PDF Kwitansi Rincian Biaya (`RincianBiayaService.php`, `RincianBiaya.jsx`, `useRincianBiaya.js`):
  - Melengkapi eager loading `suratTugas.satuanKerja:kode,nama`, filter `status`, serta field `id`, `nomor_surat_tugas`, `judul_kegiatan`, `satuan_kerja`, dan `total_biaya` agar kolom tabel tidak lagi kosong (`-` / `0`).
  - Memperbaiki rute navigasi detail & edit ke `/perjalanan-dinas/rincian-biaya/:slug` dan `/perjalanan-dinas/rincian-biaya/edit/:slug`.
  - Memperbaiki galat HTTP 422 saat cetak PDF Kwitansi dengan mengirim parameter `pelaksana_id`, `spd_no`, dan `spd_tanggal` beserta pembacaan pesan error JSON dari respons Blob.

---

## [1.13.0] - 2026-11-26

### Added
- **(FE & BE)** Standarisasi Komponen `SummaryPillTabs` pada 18 Halaman & 15 Controller:
  - Frontend: Komponen reusable `frontend/src/components/ui/SummaryPillTabs.jsx` (8 varian warna, ikon, badge jumlah, dan reset paginasi) diterapkan pada seluruh 14 submenu **Master → Data** (`SatuanKerja`, `TimKerja`, `POK`, `Pegawai`, `Mitra`, `Stakeholder`, `RapatRuangan`, `AkunZoom`, `AkunBank`, `JabatanPerjadin`, `Pengguna`, `Configs`, `Roles`, `Permissions`), serta `Informasi`, `BackupRestore`, `Panduan`, dan `Diskusi`.
  - Backend: Agregasi SQL `summary` dan parameter filter cepat pada 15 controller (`SatuanKerjaController`, `TimKerjaController`, `PokController`, `PegawaiController`, `MitraController`, `StakeholderController`, `RapatRoomController`, `ZoomAccountController`, `BankAccountController`, `PerjadinJabatanController`, `UserController`, `ConfigController`, `InformasiController`, `PanduanController`, dan `DiskusiController`).
  - Dokumentasi: Standar wajib `SummaryPillTabs` dituangkan di `docs/standards/CODING_STANDARDS.md`, `docs/templates/frontend/TableAndPaginationGuide.jsx`, `docs/templates/frontend/StandardPage.jsx`, dan `docs/templates/README.md`.
- **(FE)** Modal Sinkronisasi Pegawai Wawai (`SyncPegawaiModal.jsx`):
  - Mendukung mode ambil langsung dari browser (`VITE_PEGAWAI_SYNC_URL`) maupun tab **Upload / Paste JSON Wawai** (dilengkapi tombol buka JSON Wawai) sebagai solusi bila server hosting diblokir `DNS Sinkhole` atau CORS.

### Changed
- **(FE)** Tabel Statistik Rapat (`MonitoringTable.jsx`):
  - Kolom **Tanggal** digabungkan ke bawah nama kegiatan pada kolom **Kegiatan** (mendukung format rentang multi-hari), dan kolom **Penanggung Jawab** ditambahkan setelah kolom **Lokasi**.
- **(FE)** Avatar Profil Pegawai 3-Tier (`Header.jsx` & `ProfilAkunSection.jsx`):
  - Memprioritaskan `pegawai.foto_url` (HTTPS langsung) terlebih dahulu, lalu fallback ke proxy `/api/pegawai/{nip}/foto`, dan terakhir ke avatar inisial default.
- **(FE)** Default Periode Modal Detail Aktivitas (`useAktivitas.js`):
  - Disamakan menjadi tanggal 1 bulan berjalan s/d hari ini (mengikuti filter periode tabel utama).

### Fixed
- **(FE)** Sidebar Master Data untuk Superadmin (`Sidebar.jsx`):
  - Memperbaiki guard `hideAllMasters`, `hideSuratTugas`, dan `showPenugasan` agar akun `superadmin`/`admin` yang juga memiliki role operator/kepala tetap melihat seluruh menu Master Data dan Penugasan.
- **(BE)** Hardening Sinkronisasi Pegawai (`PegawaiController.php`):
  - Menambahkan `User-Agent`, `Accept: application/json`, fallback saat payload `data` kosong, serta pesan diagnostik HTTP 502 yang informatif jika respons Wawai bukan JSON valid.

---

## [1.12.0] - 2026-11-26

### Added
- **(FE & BE)** Statistik & Filter Pill Tabs pada Aktivitas Pegawai:
  - Backend: `AktivitasController::index()` menghitung `summary` lintas seluruh pegawai sesuai filter aktif (`total`, `ada_aktivitas`, `tanpa_aktivitas`, `perjalanan_dinas`, `penugasan`, `rapat`, `kegiatan`) serta mendukung parameter `status_aktivitas`, dilengkapi pengujian di `AktivitasTest`.
  - Frontend: Komponen `AktivitasStatsTabs.jsx` untuk mendeteksi pegawai **Tanpa Aktivitas** maupun memfilter per jenis aktivitas, serta Export Excel (`exportAktivitasExcel.js`) yang menghormati filter aktif.
- **(FE)** Download QR Code Aktivitas (PDF & PNG):
  - Utilitas `downloadAktivitasQr.js` untuk mengunduh kartu QR pegawai sebagai **PDF A4 multi-halaman** (3×4 kartu/halaman) maupun **gambar PNG** resolusi tinggi (massal & satuan per kartu), menggantikan alur auto-print browser.
- **(FE & BE)** Peserta Rapat 3 Kategori (`Organik`, `Stakeholder`, `Mitra`) & Simpan Cepat ke Master:
  - Backend: Migrasi `2026_11_26_100002_update_rapat_booking_pesertas_for_stakeholder.php` mengubah kolom `kategori` menjadi `VARCHAR(30)` agar mendukung `stakeholder` serta melepas FK `nip_baru -> pegawais` agar NIK non-pegawai aman tersimpan.
  - Frontend: `Step2PesertaModal.jsx` & `useStep2Peserta.js` mendukung kategori `Organik (BPS)`, `Stakeholder`, dan `Mitra`, input manual bagi peserta yang belum terdaftar di database, serta checkbox opsional **Sekalian simpan ke Master Stakeholder / Mitra**.
- **(FE)** Tab Daftar Rapat Selesai & Belum Selesai pada Monitoring → Statistik Rapat:
  - `MonitoringTable.jsx` & `useRapatMonitoring.js` menampilkan tab pill `Daftar Rapat (Selesai)` dan `Daftar Rapat (Belum Selesai)` lengkap dengan badge jumlah, kolom Status berwarna, dan filter Bulan/Tahun yang selaras dengan grafik.
- **(FE & BE)** Master Data Enhancements & Foto Profil Pegawai:
  - Backend: Migrasi `2026_11_25_100002_add_foto_url_to_pegawais_table.php` & `2026_11_25_100003_add_created_by_to_mitras_and_stakeholders.php`, `BpsKeycloakPegawaiService.php` (OAuth2 `client_credentials` pencarian pegawai BPS via username/email/NIP dengan fallback Wawai), proxy avatar HTTPS `GET /api/pegawai/{nipBaru}/foto`, endpoint pindah Mitra → Stakeholder (`POST /api/master/mitra/{id}/move-to-stakeholder`), serta Feature Test `MasterDataEnhancementTest`.
  - Frontend: Foto profil pegawai pada `Header.jsx` & `ProfilAkunSection.jsx`, modal `MoveToStakeholderModal.jsx`, input kode satker luar Lampung (`__LAINNYA__`) di `Pegawai.jsx`, serta hak tambah/edit/hapus milik sendiri bagi operator pada `Mitra.jsx` dan `Stakeholder.jsx`.
- **(FE & BE)** Opsi Checkbox `Masuk DPR` pada Rincian Biaya Perjalanan Dinas:
  - Backend: Migrasi `2026_11_26_100001_add_is_dpr_to_perjadin_rincian_biayas_table.php`, penyesuaian `RincianBiayaController`, `RincianBiayaService`, `RincianBiayaPdfService`, dan template `rincian_biaya.blade.php` sehingga halaman Daftar Pengeluaran Riil (DPR) hanya memuat item `Penginapan 30%` dan item Transport/E-Toll yang dicentang `is_dpr`.
  - Frontend: Checkbox `Masuk DPR` pada `RincianBiayaItemsTable.jsx` dan `RincianBiayaDetail.jsx` khusus untuk kewenangan admin/operator.

### Changed
- **(FE)** Formulir Booking Rapat Satu Halaman (`BookingFormSinglePage.jsx`):
  - `BookingCreate.jsx` dan `BookingEdit.jsx` diubah dari wizard 4 langkah menjadi formulir satu halaman terstruktur (Informasi Umum & Jadwal, Petugas & Peserta, Konsumsi & Catatan).
- **(FE)** Label Surat Tugas Tanpa Pembebanan pada Aktivitas Pegawai:
  - `AktivitasList.jsx` dan `exportAktivitasExcel.js` menampilkan **`Penugasan`** untuk surat tugas tanpa pembebanan dan **`Perjalanan Dinas`** untuk surat tugas dengan pembebanan.
- **(BE)** Lokasi Font Surat Tugas ke `backend/public/fonts/`:
  - `SuratTugasController.php` & `SuratTugasDocumentService.php` membaca font `.ttf` dari `public/fonts` (di luar `storage/`) dengan fallback aman ke `dejavuserif`.
- **(FE)** Pembersihan Tombol Detail & Tabel Pegawai:
  - Menghapus 3 tombol redundan pada `SuratTugasDetail.jsx` dan tombol cetak atas pada `LaporanDetail.jsx`; menyembunyikan email non-BPS pada tabel `Pegawai.jsx`.
- **(Repo)** Menambahkan `*.zip` ke `.gitignore` pada root, `backend/`, `frontend/`, dan `uploader/`.

### Fixed
- **(FE & BE)** Cek Ketersediaan Booking Rapat: Memperbaiki ketidaksesuaian parameter `month`/`year` vs `bulan`/`tahun` di `Step1.jsx` dan `RapatBookingController::index()` agar jadwal yang tampil sesuai bulan & tahun terpilih.
- **(FE)** Modal Bulk Role (`MultiSelect.jsx` via `createPortal` & `BulkRoleModal.jsx`): Menghilangkan *double scrollbar* pada dropdown role di dalam modal.
- **(FE)** Kalender Monitoring Perjalanan Dinas (`KalenderGrid.jsx`): Memulihkan tampilan multi-color spanning bar tanpa scrollbar di dalam sel tanggal.
- **(FE)** Matriks Detail Modal (`MatriksDetailModal.jsx`): Menambahkan pemisah koma (`', '`) antar nama pelaksana.
- **(BE)** Role Scoping Aktivitas (`AktivitasController.php` & `config/roles.php`): Memastikan `aktivitas-operator` hanya melihat aktivitas dirinya sendiri, `aktivitas-kepala` & `aktivitas-admin` melihat satu satker, dan `aktivitas-superadmin` melihat semua satker, dengan default rentang tanggal awal bulan s/d hari ini.

---

## [1.11.0] - 2026-11-25

### Added
- **(FE & BE)** Modul Aktivitas Pegawai & Halaman Publik QR Code:
  - Backend: Migrasi tabel `aktivitas_kegiatans` & kolom `aktivitas_token` pada `pegawais`, `AktivitasService` yang menggabungkan jadwal Perjalanan Dinas (termasuk penanda pembebanan biaya), Rapat, dan kegiatan manual (cuti, WFH, lapangan, pelatihan, lainnya), serta proxy foto Wawai dengan cache 30 menit.
  - Backend: Endpoint admin (`AktivitasController`) dengan Form Request terpisah (`StoreAktivitasKegiatanRequest`, `UpdateAktivitasKegiatanRequest`) dan endpoint publik QR tanpa login (`AktivitasPublicController`) lengkap dengan direktori pegawai per satuan kerja dan Feature Test (`AktivitasTest`).
  - Frontend: Halaman `Aktivitas.jsx` (modular `<300` baris dengan TanStack Query, debounce pencarian, `SearchableSelect` Satuan Kerja, modal detail + QR, modal kegiatan manual), `AktivitasCetakQr.jsx` (cetak QR massal/terpilih), dan `AktivitasPublic.jsx` (tampilan mobile-first dengan navigasi tanggal & direktori pegawai).
- **(FE & BE)** Konfigurasi Role Terpusat (Centralized RBAC):
  - Frontend: File `frontend/src/constants/roles.js` sebagai *single source of truth* untuk seluruh konstanta `ROLES` dan grup hak akses fitur (`PERMOHONAN_PENUGASAN_ROLES`, `PERJADIN_ADMIN_ROLES`, `AKTIVITAS_ADMIN_ROLES`, `RAPAT_ADMIN_ROLES`, dll.) — 72 file dimigrasi dengan 0 hardcoded role tersisa.
  - Backend: File `backend/config/roles.php` dan helper `App\Support\RoleGroups::hasGroup()` dengan dukungan wildcard — 24 file controller, model, dan service dimigrasi dengan 0 hardcoded role tersisa.
  - Dokumentasi: Aturan wajib RBAC terpusat ditetapkan di `docs/standards/CODING_STANDARDS.md` dan `AGENTS.md`.
- **(FE & BE)** Notifikasi Keuangan WhatsApp via Sadewa:
  - Kategori dan template dinamis, pengiriman notifikasi individu maupun kolektif langsung dari browser operator via Sadewa, serta rekap bulanan dari data impor yang memisahkan penghasilan, potongan, dan total bersih.
- **(FE & BE)** Tautan Publik Laporan Perjalanan Dinas v2 (PIN 6 Digit & Unggah PDF Bertanda Tangan):
  - Backend: Tabel khusus `perjadin_laporan_public_links` dengan PIN 6 digit, masa berlaku tautan, banner catatan penolakan (reject), dan endpoint streaming berkas bertanda tangan (`GET /api/laporan/publik/{token}/file-laporan`).
  - Frontend: Input PIN 6 kotak bergaya OTP (`PinBoxesInput`), sticky top menubar dengan indikator auto-save dan tombol Keluar, alur 5 langkah (Pelaksana Tugas → Hasil Perjalanan → Rincian Biaya → Review & Unduh PDF → Unggah PDF TTD/e-TTD & Submit), dropzone unggah bukti dukung, serta penyelarasan opsi Jenis Biaya mengikuti role `perjadin-operator`.
- **(BE & FE)** Backup & Restore Menyertakan Berkas Storage:
  - Arsip `.zip` backup database kini turut mencadangkan dan memulihkan file lampiran di `storage/app/public` sehingga berkas tetap dapat diakses setelah migrasi/restore aplikasi.
- **(FE)** Pilihan Animasi Loading Tema:
  - Opsi animasi pemuatan halaman (spinner tiga warna, tiga titik, bar tiga warna, dan dadu berputar) pada Pengaturan → Tema dengan pratinjau langsung dan penyimpanan per browser.

### Changed
- **(FE & BE)** Refactoring Menyeluruh Mengikuti Standar Coding (`CODING_STANDARDS.md`):
  - Modularisasi file besar menjadi komponen, custom hook, service, dan Form Request berukuran `<300` baris.
  - Adopsi TanStack Query (`useQuery`, `keepPreviousData`, invalidasi cache terstruktur) untuk lookup satuan kerja, pengaturan aplikasi, roles, `FILTER_TAHUN`, dashboard, informasi aktif, notifikasi, Aktivitas Pegawai, dan Permohonan Perjalanan Dinas.
  - Sentralisasi helper tanggal (`toIsoDate`, `addDaysIso`, `isValidIsoDate`, `formatTanggalIndo`) di `frontend/src/lib/dateUtils.js`.
  - Penambahan `docs/standards/CODING_STANDARDS.md` dan folder template siap pakai `docs/templates/`.
- **(FE)** Navigasi: Tombol Keluar di bagian bawah sidebar dihapus; aksi keluar tetap tersedia di menu profil header.

### Fixed
- **(FE)** Informasi Popup & Tabel: Perbaikan rendering konten `isi_berita` menggunakan `RichTextContent` dan pembersihan multi-pass `getPlainText` agar tag HTML mentah (`<p>...</p>`) tidak lagi tampil sebagai teks literal.
- **(BE)** Migrasi & Surat Tugas: Penambahan guard `Schema::hasTable` pada migrasi `rapat_booking_pesertas`, pengecekan aman drop index pada migrasi `perjadin_laporan_public_links`, perbaikan default `output_kegiatan` saat simpan surat tugas, serta perbaikan casting model (`Pegawai`, `SatuanKerja`, `TimKerja`, `User`).
- **(FE)** Perbaikan duplikasi ikon pada `Button.jsx` ketika custom icon dilewatkan, penghilangan prop `leftIcon`/`rightIcon` yang bocor ke DOM, serta perbaikan warna latar tombol Keluar pada halaman Laporan Publik.
- **(FE & BE)** Perbaikan respons non-array pada kategori Notifikasi Keuangan, pesan gagal lookup Satuan Kerja, dan pemisahan origin CORS pengembangan melalui `APP_ENV=local`.

---

## [1.10.0] - 2026-11-17

### Added
- **(FE & BE)** Entitas Baru Master Stakeholders (ASN Pemda, Forkopimda, Vertikal, Akademisi):
  - Backend: Migrasi tabel `stakeholders` untuk menampung personil eksternal BPS Provinsi Lampung (Pemerintah Daerah, Pejabat Daerah, Forkopimda, Instansi Vertikal seperti Kemenkeu/BPK/Kepolisian/TNI, BUMN/BUMD, dan Akademisi).
  - Backend: Model `Stakeholder.php` dengan UUID slug dan scope search, serta `StakeholderController.php` mendukung operasi CRUD lengkap, filter tingkat daerah (`provinsi`, `kabupaten_kota`, `pusat_lainnya`), dan kategori instansi.
  - Backend: Endpoint *Federated Unified Personil Lookup* (`/api/master/lookup/personil`) yang menyatukan pencarian Pegawai BPS, Mitra, dan Stakeholder dalam satu payload seragam untuk kebutuhan modul Rapat, Perjalanan Dinas, dan Notifikasi Keuangan.
  - Frontend: Halaman antarmuka `Stakeholder.jsx` dengan tabel modern, filter tingkat daerah, modal form lengkap, service API `stakeholderService.js`, serta rute navigasi pada Sidebar dan `App.jsx`.
- **(FE & BE)** Pengelolaan Kategori Mitra & Tahun Aktif SK:
  - Backend: Penambahan kolom `kategori_mitra` (`kepka` / `non_kepka`) dan `tahun` aktif SK pada tabel `mitras`, serta dukungan filter dan sorting pada `MitraController.php`.
  - Frontend: Penambahan filter cepat kategori dan tahun pada toolbar tabel `Mitra.jsx`, kolom tabel baru, serta input form modal tambah/edit.
- **(FE & BE)** Pencarian Eksternal Pegawai BPS (Wawai/SIMPEG) & Auto-Register Satker:
  - Frontend: Modal Tambah Pegawai pada `Pegawai.jsx` kini menyediakan mode pencarian langsung ke API Pegawai BPS via NIP Baru (18 digit), NIP Lama, atau Email BPS, lengkap dengan pratinjau kartu profil pegawai dan tombol tambah satu klik.
  - Backend: Endpoint `GET /api/master/pegawai/search-external` bertindak sebagai proxy server-to-server yang aman dengan caching memori ringan.
  - Backend: Endpoint `POST /api/master/pegawai/store-external` secara otomatis mendaftarkan satuan kerja ke tabel `satuan_kerjas` jika pegawai yang ditambahkan berasal dari luar Provinsi Lampung (BPS RI / Provinsi lain) guna mencegah kegagalan foreign key constraint.
- **(FE & BE)** Alur Cepat Tambah Pengguna Pegawai BPS:
  - Frontend: Modal Tambah Pengguna pada `Pengguna.jsx` menyediakan tab "Pegawai BPS" dengan autocomplete pencarian (nama, username, NIP lama, NIP baru) yang otomatis mengisi username, email BPS, satker, dan NIP akun pengguna, sehingga admin cukup memilih role yang diberikan.
  - Frontend: Tab "Bukan Pegawai (Manual)" untuk pendaftaran pengguna manual non-BPS.
  - Backend: Penambahan penyimpanan `pegawai_nip_baru` pada `UserController.php` (`store` dan `update`) untuk mengukuhkan relasi akun ke master pegawai.
- **(FE)** Inisialisasi Antarmuka Menu BMN (Initial):
  - Penambahan struktur menu bilah samping (Sidebar) dan kerangka antarmuka awal untuk modul Pengajuan BMN (`/bmn/pengajuan`) dan Monitoring Aset BMN (`/bmn/monitoring`).
  - *(Catatan: Modul BMN baru pada tahap initial / perancangan antarmuka awal dan belum diimplementasikan secara fungsional).*
- **(FE)** Inisialisasi Antarmuka Menu Keuangan (Initial):
  - Penambahan struktur menu bilah samping (Sidebar) dan kerangka antarmuka awal untuk modul Notifikasi Keuangan WhatsApp (`/keuangan/notifikasi`).
  - *(Catatan: Modul Keuangan baru pada tahap initial / perancangan antarmuka awal dan belum diimplementasikan secara fungsional).*

### Changed
- **(FE)** Komponen Dropdown Role Pengguna Multiple Selection:
  - Mengganti puluhan checkbox role yang memanjang pada modal `Pengguna.jsx` dengan komponen dropdown multiple selection (`MultiSelect.jsx`) yang ringkas, modern, searchable, dan dilengkapi badge chips interaktif yang dapat dihapus.
- **(BE & FE)** Transformasi Sistem Backup & Restore Database ke Format Multi-JSON ZIP:
  - Backend: Standardisasi pembuatan berkas cadangan database ke dalam format arsip `.zip` multi-file JSON per tabel bersama berkas `manifest.json`.
  - Backend: Proses restore dengan bypass foreign key checks (`SET FOREIGN_KEY_CHECKS=0`) untuk menjamin kelancaran pemulihan data relasional.
  - Frontend: Penambahan fitur unggah langsung berkas `.zip` cadangan pada modal restore, visualisasi metadata jumlah tabel dan jumlah record, filter pencarian, dan paginasi terstruktur.
- **(FE & BE)** Penambahan Kolom Email Pegawai:
  - Penambahan kolom Email BPS (`email_bps`) dan Email Personal setelah kolom NIP pada tabel data pegawai, lengkap dengan fungsi pengurutan dan ekspor data.

### Fixed
- **(BE & FE)** Penyelesaian Masalah CORS & Popup pada Sinkronisasi Pegawai:
  - Menyelaraskan alur sinkronisasi data pegawai Wawai menjadi proses server-to-server dari backend Laravel (`sync` di `PegawaiController.php`), meniadakan pemblokiran CORS browser dan mengatasi galat konflik SweetAlert2 popup.

---

## [1.9.6] - 2026-11-10

### Added
- **(BE & FE)** Modernisasi & Pembaruan Integrasi Login SSO BPS (Keycloak OIDC):
  - Backend: Migrasi `SsoController.php` ke arsitektur OpenID Connect murni berbasis Laravel HTTP client, menggantikan package wrapper lama dan meniadakan dependensi pihak ketiga yang usang.
  - Backend: Konfigurasi dinamis penuh pada `config/services.php` mendukung variabel environment resmi: `KEYCLOAK_URL` (`https://accounts.bps.go.id`), `REALM` (`pegawai`), `CLIENT_ID`, `CLIENT_SECRET`, `REDIRECT_URI`, dan `scope` (`openid profile email`), dengan kompatibilitas mundur ke variabel lawas.
  - Backend: Pengamanan state CSRF tangguh dengan mekanisme verifikasi ganda (PHP Session + Laravel Cache store berjangka waktu 15 menit sekali pakai) untuk mencegah kegagalan sesi saat pengalihan peramban lintas domain.
  - Backend: Pencocokan akun multi-level pada database GAWI berdasarkan email (case-insensitive), username, NIP baru, hingga data master pegawai.
  - Backend: Penambahan rute RP-Initiated Logout (`api/auth/sso/logout` & `auth/sso/logout`) ke endpoint logout Keycloak.
  - Frontend: Penyempurnaan tombol Login SSO pada `Login.jsx` dengan resolusi alamat backend yang adaptif dan penangkapan otomatis pesan error URL (`?error=...`) pada banner notifikasi login.
  - Frontend: Peningkatan fleksibilitas `SsoCallback.jsx` dalam memproses token langsung dari backend redirect maupun pertukaran authorization code via API SPA.

---

## [1.9.5] - 2026-11-09

### Added
- **(FE & BE)** Identitas Khusus Administrator pada Diskusi ("Mimin"):
  - Frontend: Saat pengguna dengan peran Superadmin (`*superadmin`) atau Admin (`*admin`) membalas diskusi pada menu Pusat Informasi &rarr; Diskusi, kartu balasan cepat maupun modal balasan menampilkan teks "Membalas sebagai: Mimin" serta inisial avatar 'M'.
  - Frontend: Pada daftar tanggapan/balasan dan detail diskusi, nama penulis dengan peran admin otomatis ditampilkan sebagai "Mimin" disertai lencana Admin.
  - Backend: Accessor `author_name` pada model `Diskusi.php` mengembalikan nama "Mimin" bagi pemilik topik/balasan yang memiliki peran admin atau superadmin, dengan eager loading relasi `roles` pada `DiskusiController.php`.
- **(FE & BE)** Hak Akses Edit dan Hapus bagi Pembuat Booking Rapat Berstatus Draf:
  - Frontend: Penambahan helper `isBookingCreator` pada `Booking.jsx` dan `BookingDetail.jsx` (berdasarkan kecocokan NIP baru `pembuat_booking_nip_baru`, email `created_by_email`, atau ID pengguna). Jika status booking masih draf (`draf` / `draft`), pembuat booking diberikan tombol aksi Edit (pensil) dan Hapus (tempat sampah) pada tabel dan detail booking.
  - Backend: Memperbarui otorisasi `canEditBooking` dan `canDeleteBooking` pada `RapatBookingController.php` untuk mengizinkan pembuat booking memperbarui dan menghapus data booking miliknya jika berstatus draf.

### Fixed
- **(BE)** Perbaikan Galat "Array to string conversion" pada Model Diskusi:
  - Mengatasi galat `ErrorException: Array to string conversion` pada `Diskusi.php` saat memuat diskusi buatan pengguna biasa (non-admin). Masalah terjadi akibat casting langsung objek `Illuminate\Support\Collection` dari `$user->role_names` menggunakan `(array)`, yang mengekspos properti internal `$items`.
  - Memperbaiki pembacaan koleksi menggunakan `$user->role_names->all()` serta menambahkan pengecekan keamanan `is_string($roleName)`.
  - Menerapkan perlindungan pembacaan nama peran yang sama pada `RapatBookingController.php`.

---

## [1.9.4] - 2026-11-02

### Added
- **(FE & BE)** Pengecekan Hak Edit Laporan Perjalanan Dinas Berstatus Draft & Reject:
  - Frontend: Pengguna dengan peran Superadmin (`*superadmin`) maupun Admin (`*admin`) kini dapat melihat tombol/ikon edit (`Pencil`) pada tabel daftar laporan (`Laporan.jsx`) dan halaman detail laporan (`LaporanDetail.jsx`) untuk laporan yang berstatus `Draft` atau `Reject`.
  - Backend: Method `update` pada `LaporanController.php` menyelaraskan variabel `$isAdmin` untuk mencakup peran wildcard `*admin` dan `*superadmin`.
- **(FE & BE)** Logika Cerdas Pratinjau Surat Tugas (E-TTD vs Draf Belum E-TTD):
  - Backend: Endpoint `/perjalanan-dinas/surat-tugas/{id}/download` secara otomatis mengalirkan (*inline stream*) berkas PDF E-TTD jika sudah diunggah ke storage, atau melakukan fallback meng-generate draf PDF surat tugas jika belum diunggah.
  - Frontend: Halaman detail surat tugas (`SuratTugasDetail.jsx`) secara dinamis menampilkan label tombol dan kartu status ("Lihat Surat Tugas (E-TTD)" & "Download File" jika sudah diunggah, atau lencana "Belum E-TTD" dengan keterangan draf jika belum diunggah).
  - Backend Model: Menambahkan accessor `$appends = ['file_surat_tugas']` pada `PerjadinSuratTugas.php` yang memetakan kolom `file_path` untuk keseragaman integrasi frontend.

### Fixed
- **(BE)** Perbaikan Galat Autentikasi Unduh / Pratinjau Surat Tugas:
  - Mengatasi pesan kesalahan `{"status":"error","message":"Unauthenticated. Please login to continue."}` saat membuka berkas surat tugas di tab baru via `window.open` dengan memindahkan rute `perjalanan-dinas/surat-tugas/{id}/download` ke rute publik serta memperbaiki middleware `DecodePayload` untuk query token.
- **(BE & FE)** Integritas Data Daftar Pejabat yang Dikunjungi (Pencegahan Pemotongan Tanda Koma):
  - Menggantikan logika pemecahan string berbasis tanda koma (`explode(',', ...)`) pada pembuatan dokumen PDF (mPDF) dan Word (OpenTBS) di `LaporanController.php` dengan fungsi `parseDaftarPejabat`.
  - Gelar akademis dan nama jabatan yang mengandung tanda koma (misal: `Mujiono, S. Kom, Kepala Pusat Layanan Terpadu`) kini tetap utuh sebagai satu entri pejabat dan tidak lagi terpecah menjadi beberapa baris.
  - Menyelaraskan parsing daftar pejabat pada `LaporanPublicController.php`, `LaporanDetail.jsx`, `LaporanCreate.jsx`, dan `LaporanPublic.jsx`.
- **(FE & BE)** Tampilan Konten Teks Kaya (Rich Text) & Eliminasi Tag HTML Mentah:
  - Memperbaiki parsing HTML pada ringkasan hasil kegiatan / agenda di `LaporanDetail.jsx`, `LaporanCreate.jsx`, dan `LaporanPublic.jsx` menggunakan `RichTextContent` sehingga tag HTML seperti `<p>`, `<strong>`, `<ul>`, `<ol>` tidak lagi tampil sebagai teks literal mentah.
  - Memperbarui fungsi `slateToHtml` pada `LaporanController.php` dan CSS template PDF `laporan.blade.php` agar paragraf dan daftar terformat dengan rapi dan terjustifikasi saat digenerate menjadi PDF.
- **(BE)** Perbaikan Impor Namespace Class PerjadinPelaksana:
  - Menambahkan import `use App\Models\PerjadinPelaksana;` pada `LaporanController.php` untuk mengatasi error `Class "App\Http\Controllers\PerjalananDinas\PerjadinPelaksana" not found` saat submit atau simpan draft laporan perjalanan dinas.
- **(FE)** Pembersihan Teks Penanda Ketua Tim:
  - Menghapus label atau badge teks kata `(Ketua)` atau `(Ketua Tim)` yang berlebih pada daftar pelaksana di modul surat tugas dan laporan.

---

## [1.9.3] - 2026-10-31

### Added
- **(FE & BE)** Filter Segmentasi Status & Ringkasan Metrik Booking Rapat:
  - Backend: Method `RapatBookingController@index` kini mengembalikan objek `summary` berisi jumlah data per status (`total`, `draf`, `menunggu_approval`, `disetujui`, `ditolak`, `dokumentasi`, `tindak_lanjut`, `selesai`) yang responsif terhadap filter satuan kerja, tahun, bulan, jenis rapat, tanggal, dan kata kunci pencarian.
  - Frontend: Menambahkan Segmented Status Tabs / Filter Pills interaktif di atas tabel pada halaman `Booking.jsx` dengan lencana jumlah (badge count) dan warna tematik yang selaras dengan modul Permohonan & Laporan.
- **(FE)** Modul Editor & Komponen Penampil Teks Kaya (Rich Text Format):
  - Komponen `RichTextEditor.jsx`: Peningkatan serializer dan deserializer HTML dua arah berbasis Slate. Mendukung pemformatan teks tebal, miring, garis bawah, daftar poin (bullet list), daftar nomor (numbered list), dan perataan paragraf (align).
  - Komponen `RichTextContent.jsx`: Penampil format HTML aman dan adaptif untuk tabel dan kartu informasi dengan styling tipografi otomatis (indentasi daftar poin/nomor konsisten) serta dukungan kompatibilitas balik terhadap teks biasa dan format Slate JSON lama.

### Changed
- **(FE)** Standarisasi Formulir Notulensi & Tindak Lanjut Rapat:
  - Mengubah input Ringkasan Notulensi pada formulir Submit Dokumen Rapat (`BookingSubmit.jsx` Step 2) dari teks biasa menjadi `RichTextEditor`.
  - Mengubah input Uraian Tindak Lanjut pada modal Tambah/Edit Tindak Lanjut (`BookingSubmit.jsx`) dan modal Edit Tindak Lanjut (`TindakLanjut.jsx`) menjadi `RichTextEditor`.
  - Menyesuaikan penampil Ringkasan Notulensi dan Uraian Tindak Lanjut pada tabel Step 2, Step 3 (Review), Halaman Detail Booking (`BookingDetail.jsx`), serta Halaman Tindak Lanjut (`TindakLanjut.jsx`) menggunakan `RichTextContent` agar seluruh pemformatan teks tampil rapi dan responsif.
  - Menghapus dropdown status berlebih pada toolbar Booking Rapat (`Booking.jsx`) karena telah digantikan oleh tab filter segmentasi status.

---

## [1.9.2] - 2026-10-30

### Added
- **(FE)** Modul Standardisasi Penanganan Pesan Error (`errorHandler.js`):
  - Menyediakan kamus pemetaan atribut teknis ke nama resmi Bahasa Indonesia yang ramah pengguna (`foto_1` -> *Foto Dokumentasi 1*, `file_laporan` -> *Berkas Laporan*, `ketua_tim_nip_baru` -> *Ketua Tim*, dsb.).
  - Menerjemahkan otomatis pesan validasi teknis bawaan ke Bahasa Indonesia baku (ukuran berkas melebihi batas MB, ekstensi berkas gambar/PDF, batas karakter, dan pilihan tidak valid).
  - Standarisasi pesan kode status HTTP (401 Sesi Berakhir, 403 Akses Ditolak, 404 Data Tidak Ditemukan, 422 Validasi Data Belum Sesuai, 500 Kesalahan Server, dan Gangguan Jaringan).
- **(BE)** Endpoint Akses Berkas Penyimpanan Publik:
  - Mendaftarkan rute `Route::get('storage/{path}', ...)` pada `routes/api.php` untuk melayani berkas bukti fisik langsung dari disk penyimpanan `public`. Hal ini mengatasi kegagalan akses URL yang diawali `/api/storage/...`.

### Changed
- **(BE)** Optimalisasi Respons Unduhan Berkas Laporan:
  - Mengubah metode unduhan `Storage::disk('public')->download(...)` menjadi `Storage::disk('public')->response(..., 'inline')` pada `LaporanController.php` agar berkas dapat langsung ditampilkan di tab baru browser dengan judul dan nama berkas unduhan resmi (`Laporan_{no_surat}.pdf`).
- **(FE)** Penerapan Error Handling Terstandarisasi pada Modul Laporan:
  - Mengintegrasikan modul `errorHandler.js` ke formulir pembuatan/pengeditan laporan (`LaporanCreate.jsx`), laporan publik mitra (`LaporanPublic.jsx`), dan daftar laporan (`Laporan.jsx`).

### Fixed
- **(BE)** Penyelarasan Rute Pembuatan PDF ke Jalur API:
  - Memindahkan rute `generations/surat-tugas/{slug}/generate-pdf`, `generations/laporan/{slug}/generate-pdf`, dan `generations/rincian-biaya/{slug}/generate-pdf` dari `routes/web.php` ke `routes/api.php`.
  - Memastikan middleware API (khususnya `DecodePayload`) berjalan sempurna saat preview/generate berkas dibuka lewat tab baru browser dengan parameter query `?token=...`, sehingga tidak lagi terjadi galat `Unauthenticated` maupun respon binary Blob JSON.

---

## [1.9.1] - 2026-10-21

### Added
- **(BE & FE)** Pengaturan Tema Global Terpusat:
  - Backend: Menambahkan controller `ThemeController` dengan endpoint `GET /pengaturan/theme` (akses publik untuk memuat tema global di seluruh halaman), `POST /pengaturan/theme`, dan `POST /pengaturan/theme/reset` dengan otorisasi khusus Superadmin. Konfigurasi tersimpan di tabel `configs` dengan kunci `APP_THEME`.
  - Frontend: Penambahan service `themeService.js` untuk komunikasi API tema global. Integrasi `ThemeContext.jsx` memuat tema global otomatis dari server saat aplikasi pertama kali dibuka dan menyelaraskan ke `localStorage`.
  - Frontend: Tombol "Simpan Tema Global" dan "Reset Default" terhubung langsung ke backend pada halaman `/pengaturan/theme` sehingga perubahan dapat diberlakukan untuk seluruh pengguna sistem.

### Changed
- **(FE)** Standarisasi Filter Tahun Rapat:
  - Halaman Booking Rapat (`Booking.jsx`) dan Tindak Lanjut Rapat (`TindakLanjut.jsx`) kini menggunakan hook terpadu `useFilterTahunOptions()` menggantikan perulangan tahun statis.
- **(FE)** Antarmuka Aksi Monitoring Rapat:
  - Kolom aksi pada tabel Monitoring Rapat (`Monitoring.jsx`) disederhanakan dengan dua tombol utama yang rapi: Lihat Detail Rapat (ikon mata) dan Unduh Semua Dokumen ZIP (ikon unduh) yang dilengkapi indikator putar (spinner) saat proses pengunduhan berlangsung.

### Fixed
- **(BE)** Penyempurnaan Unduh Berkas ZIP Rapat:
  - `downloadAll` di `RapatBookingController.php` kini memeriksa ketersediaan berkas fisik dokumen pada multi-jalur penyimpanan (`Storage::disk('public')`, `storage_path`, `public_path`).
  - Menghapus file ZIP kosong dan mengembalikan response error 404 berformat JSON terstruktur jika berkas fisik tidak ditemukan di penyimpanan server.
  - Perbaikan query `findBookingByIdOrSlug` agar pencarian ID numerik diprioritaskan sebelum fallback ke slug.
- **(FE)** Sinkronisasi Kehadiran Pelaksana & Penyimpanan Draft Laporan Perjalanan:
  - Menghapus pemanggilan API individual per-klik kotak centang kehadiran pelaksana pada formulir laporan perjalanan dinas (`LaporanCreate.jsx`) guna menghilangkan latensi dan kegagalan status jaringan.
  - Perubahan checklist kehadiran disinkronkan secara aman sekaligus saat mengklik tombol Berikutnya, Kembali, atau Submit, dengan status tombol dinonaktifkan (`disabled`) selama proses simpan draft berlangsung.

---

## [1.9.0] - 2026-10-16

### Added
- **(FE)** Sistem Tema & Kustomisasi UI:
  - Context tema (`ThemeContext.jsx`) menyediakan 8 palet warna pilihan: Oranye GAWI (`#f27f0d`), Biru Samudera (`#1d68cd`), Hijau Zamrud (`#059669`), Indigo Modern (`#4f46e5`), Ungu Royal (`#7c3aed`), Teal Pesisir (`#0d9488`), Mawar Anggun (`#e11d48`), dan Sian Segar (`#0891b2`).
  - Dukungan mode Gelap / Terang (Dark / Light Mode) terintegrasi Tailwind CSS `dark:` dan variabel warna CSS.
  - Halaman Pengaturan Tema (`/pengaturan/tema`) baru dengan kartu pratinjau interaktif, switch palet langsung, dan tata letak layar penuh (`w-full`). Menu Konfigurasi > Tema dan akses halaman dibatasi khusus untuk pengguna dengan role `*-superadmin`.
  - Preferensi tema dan mode tersimpan aman di `localStorage`.
- **(FE)** Indikator Pemuatan Halaman Global (PageLoading):
  - Menggunakan React Portal (`createPortal`) ke `document.body` dengan lapisan `z-[99999]`.
  - Efek blur halus (`backdrop-blur-xs`) dan lapisan latar belakang semi-transparan (`bg-slate-900/25 dark:bg-black/45`) yang menutupi 100% viewport hingga area footer.
  - Animasi tiga titik bergelombang (biru, hijau, oranye) dan ring denyut, dengan `pointer-events-auto` untuk mencegah klik menu lain secara tidak sengaja selama proses transisi halaman berlangsung.
- **(FE)** Pencarian Cepat Global (QuickSearchModal):
  - Akses modal pencarian cepat di seluruh aplikasi menggunakan pintasan keyboard `Ctrl+K` / `⌘K` atau tombol pencarian di Header.
  - Mengindeks jalan pintas pembuatan dokumen (Permohonan, Surat Tugas, Booking Rapat), navigasi modul operasional, master data, arsip, dokumentasi, dan pengaturan sesuai peran pengguna.
- **(FE)** Standarisasi Komponen UI Header & Aksi:
  - `PageHeader.jsx`: Standarisasi header halaman di seluruh modul aplikasi (judul, subjudul, ikon tematik, badge, dan breadcrumb).
  - `ActionDropdown.jsx`: Komponen dropdown menu aksi baris tabel yang konsisten, responsif, dan ramah aksesibilitas (klik luar / ESC).
- **(BE & FE)** Dukungan Booking Rapat Multi-Hari:
  - Penambahan kolom `tanggal_selesai` (date nullable, default ke `tanggal`) pada migrasi dan model `RapatBooking`.
  - Validasi form store & update (`tanggal_selesai nullable|date|after_or_equal:tanggal`).
  - Pengecekan jadwal ketersediaan ruangan (`checkAvailability`) dan kalender (`schedule` & `kalender`) disesuaikan untuk mendeteksi tumpang-tindih rentang tanggal multi-hari (`tanggal <= endDate AND COALESCE(tanggal_selesai, tanggal) >= startDate`).
- **(BE & FE)** Pengelolaan Foto Dokumentasi Laporan Perjalanan Dinas:
  - Mendukung unggah hingga 4 foto dokumentasi dengan keterangan (caption) individual.
  - Pembaruan dinamis via `fotos_meta` (memperbarui caption foto yang disimpan), penghapusan foto spesifik, dan unggah foto pengganti.
  - Response submit pada laporan publik mengembalikan data relasi `fotos`.

### Changed
- **(FE)** Penamaan Modul Dokumen menjadi Arsip:
  - Menu navigasi sidebar "Dokumen" diubah menjadi "Arsip" dengan ikon Material Symbols `archive`.
  - Remah roti (breadcrumbs) pada halaman Dokumen (`DokumenPage.jsx`) dan Monitoring (`Monitoring.jsx`) diperbarui menjadi Arsip.
  - Kategori dan lencana filter pada `QuickSearchModal.jsx` disesuaikan menjadi Arsip.
- **(FE)** Peta Sebaran Arsip (Monitoring) Mengikuti Tema:
  - Skala warna heatmap dan legenda sebaran arsip per bulan diubah dari palet oranye kaku menjadi dinamis sesuai tema aktif pengguna (8 varian tema).
  - Tampilan sel kosong dan teks label disesuaikan dengan kontras mode gelap (`dark:bg-slate-800/80`).
- **(FE)** Tombol Menu Bilah Samping (Burger Toggle):
  - Menampilkan ikon panah kiri (`<`) saat bilah samping terbuka/tampil.
  - Menampilkan ikon panah kanan (`>`) saat bilah samping tertutup/menciut (menggunakan inversi horisontal `-scale-x-100`).
  - Diterapkan secara seragam pada `Sidebar.jsx` dan tombol toggle responsif di `Header.jsx`.

### Fixed
- **(FE)** Pembersihan Nilai Bawaan / Mock pada 4 Halaman:
  - `Dashboard.jsx`: Menghapus data mock hardcoded (152 pegawai, 320 ST, 285 laporan, mock kegiatan rapat, perjadin, penugasan). Seluruh kartu statistik dan agenda murni bersumber dari API database dengan status kosong bersih bila belum ada data.
  - `Panduan.jsx`: Menghapus konstanta `DEFAULT_GUIDES`. Menampilkan pesan state kosong bersih jika materi di database belum ada. Fallback unduh materi berupa dokumen teks penjelasan jika file fisik belum diunggah.
  - `Diskusi.jsx`: Menghapus konstanta `DEFAULT_DISCUSSIONS` dan dummy ID (`disc-`, `rep-`). Operasi topik diskusi, balasan, dan voting langsung terhubung ke API backend.
  - `LogPerubahan.jsx`: Menghapus konstanta `DEFAULT_CHANGELOGS`. Mengambil data log perubahan murni dari konfigurasi database (`CHANGE_LOGS`).
- **(BE)** Sinkronisasi Otomatis Status Booking Rapat:
  - Apabila seluruh butir tindak lanjut pada suatu kegiatan rapat telah diselesaikan (`status === 'selesai'`), status booking rapat secara otomatis beralih menjadi `STATUS_SELESAI`.
- **(BE)** Perbaikan Filter Booking Rapat:
  - Mendukung saringan `tahun`, `bulan`, `status` bertingkat (array maupun string dipisah koma), dan pembungkusan query pencarian `search` dalam nested closure agar tidak merusak filter kriteria lainnya.
- **(BE)** Sinkronisasi Pegawai Wawai:
  - Menambahkan validasi kode satuan kerja ke referensi tabel `satuan_kerjas` sebelum disimpan untuk mencegah error foreign key.
  - Pemetaan nama gelar fallback ke nama lengkap jika kosong, serta penanganan atribut `pangkat`.
- **(FE)** Penyempurnaan Formulir Surat Tugas & Rapat:
  - Perbaikan pengeditan surat tugas (`SuratTugasEdit.jsx`).
  - Penyempurnaan template Excel peserta rapat dan pencarian mitra/pegawai aktif (`Step2.jsx`).
  - Penyesuaian pewarnaan lencana status booking rapat pada daftar kegiatan.

---

## [1.8.0] - 2026-10-02

### Added
- **(BE & FE)** Fitur Informasi — Menu baru di bawah Master untuk mengelola pemberitahuan/pengumuman yang tampil sebagai popup di Dashboard.
  - **Backend:** Migration tabel `informasis` (judul, kategori, isi_berita longText/richtext, cloud_tags JSON, pembuat_berita, is_tampil, status, tampil_dari/tampil_sampai, created_by, approved_by, approved_at, rejected_reason, timestamps). Model `Informasi` dengan relasi `creator`/`approver`, scope `aktif()` untuk query published + is_tampil + dalam rentang durasi. Controller `InformasiController` dengan full CRUD, endpoint approval workflow (`submit`, `approve`, `reject`, `publish`), `aktif` untuk dashboard popup, dan `lookup` untuk kategori.
  - **API Routes:** `GET /master/informasi/lookup`, `GET /master/informasi/aktif`, `POST /master/informasi/{id}/submit`, `POST /master/informasi/{id}/approve`, `POST /master/informasi/{id}/reject`, `POST /master/informasi/{id}/publish`, dan `apiResource /master/informasi`.
  - **Frontend:** Halaman `Informasi.jsx` dengan CRUD lengkap, RichText Editor (Slate), TagInput component untuk cloud tags, filter pencarian/kategori/status, pagination, toggle is_tampil, status badge (Draft/Menunggu Persetujuan/Disetujui/Dipublikasikan/Ditolak/Diarsipkan), detail modal dalam format tabel metadata + isi berita.
  - **Dashboard Popup:** Komponen `InformasiPopup.jsx` menampilkan informasi aktif sebagai popup carousel di halaman Dashboard setiap kali user mengunjungi dashboard. Navigasi prev/next dengan dot indicators, slide animation, header berwarna berdasarkan kategori, rendering richtext, dan cloud tags.
  - **Sidebar & Routing:** Menu "Informasi" dengan icon `campaign` di section MASTER (sejajar dengan Data). Sidebar menampilkan section MASTER jika user memiliki role master ATAU informasi. Route `/master/informasi` aksesibel oleh `*superadmin`, `*admin`, dan `informasi-*`.
- **(BE & FE)** Sistem Role & Approval Informasi — 3 role baru: `informasi-superadmin`, `informasi-admin`, `informasi-operator`.
  - **informasi-operator:** Bisa membuat berita (status draft), mengajukan persetujuan (submit → pending), mengedit berita sendiri yang berstatus draft/rejected. Tidak bisa set is_tampil atau publish langsung.
  - **informasi-admin / informasi-superadmin:** Full access — bisa approve, reject (dengan alasan penolakan wajib), publish, archive, edit, hapus semua informasi. Bisa approve & publish langsung dalam satu aksi. Bisa set is_tampil.
  - **Status flow:** `draft` → `pending` (operator submit) → `approved`/`rejected` (admin review) → `published` (admin publish) → `archived`.
  - **Backend:** Role-based authorization di setiap endpoint controller. Operator hanya lihat data sendiri, admin lihat semua. Delete hanya admin.
  - **Frontend:** UI adaptif berdasarkan role — operator melihat tombol Submit (Send icon) untuk draft/rejected, admin melihat tombol Approve (Check), Reject (XCircle), Publish (Globe). Modal reject dengan textarea alasan penolakan wajib diisi. Form status dropdown dibatasi sesuai role.
- **(BE)** Seed data 3 role baru (`informasi-superadmin`, `informasi-admin`, `informasi-operator`) ditambahkan ke `database/data/roles.csv`.

---

## [1.7.1] - 2026-09-30

### Fixed
- **(BE & FE)** Tindak Lanjut Rapat Data Tidak Muncul.
  - **Akar Masalah 1 — Payload Double-Wrapped API:** Hook `useDataTable` sebelumnya hanya menangani payload single-level `{data: [...], total: N}`. Namun `rapatService.getRapatTindakLanjut()` mengembalikan wrapper ganda `{ status: 'success', data: { data: [...], total: N, last_page, ...paginator } }` → array items selalu `[]` → tampilan kosong.
  - **Perbaikan:** `useDataTable.js` sekarang mendeteksi wrapper `hasOwnProperty(status)` dan otomatis unwrap sebelum ekstrak paginator.
  - **Akar Masalah 2 — Visibilitas Terlalu Ketat:** Sebelumnya non-PIC / non-owner booking dengan role `rapat-*` biasa mendapatkan `whereRaw('1=0')` → 0 rows. Padahal user rule: semua role `rapat-*` dan pegawai BPS bisa LIHAT SEMUA data (READ ONLY), hanya PIC yang bisa edit progres.
  - **Perbaikan BE Visibilitas Baru:** `isAdminRapat`? ALL data. Else: `$userNip` ada **ATAU** user punya role diawali `rapat-` → BISA LIHAT SEMUA TL. Hanya user tanpa NIP + tanpa role `rapat-*` (guest) = 0 rows.
  - **FE canEditProgressOf:** `canEditProgressOf(item) = isPicOf(item) = String(item.pic_nip_baru ?? item.penanggung_jawab_nip_baru) === String(currentUserNip)` → Button 3 aksi (Tambah/Edit/Hapus) HANYA muncul untuk PIC asli.
  - **BE Filter String Kosong:** Semua filter `index` & `export` diganti `has()` → `filled()` (tahun/satuan_kerja/status/search). Sebelumnya `filterParams.tahun=''` (Semua) → `has()` return TRUE → Laravel jalankan `whereYear(tahun,'')` → 0 rows.
- **(BE & FE)** Penyesuaian rename kolom `rapat_tindak_lanjut.penanggung_jawab_nip_baru` → `pic_nip_baru` (sesuai perubahan DB user).
  - **Model RapatTindakLanjut:** Relasi baru `pic()` (belongsTo Pegawai, `pic_nip_baru`, `nip_baru`). Accessor backward compat `getPenanggungJawabNipBaruAttribute()` + Mutator `setPenanggungJawabNipBaruAttribute()` → mapping ke `pic_nip_baru` (payload lama tetap jalan).
  - **BE Controller:** Semua eager-load `with('penanggungJawab')` diganti `with('pic')`. Search nama PIC `orWhereHas('pic', ...)`. Store/update accept 2 nama field (`pic_nip_baru` & alias `penanggung_jawab_nip_baru`). Export Excel NIP PIC ambil `pic_nip_baru ?? penanggung_jawab_nip_baru`.
  - **RapatBooking submitDokumen & saveDraft:** Create TindakLanjut accept 2 nama, simpan ke `pic_nip_baru`.
  - **FE TindakLanjut.jsx:** `isPicOf()` accept 2 nama kolom (backward). Nama PIC 3 fallback: `item.pic.nama || penanggungJawab?.nama || penanggung_jawab?.nama || '-'`.
- **(FE)** TindakLanjut.jsx Lupa import `Input` → modal "Tindak Lanjuti" crash saat render `<Input type="number">`. Ditambahkan `import Input from '../../components/ui/Input'`.
- **(FE)** TindakLanjut.jsx Bug signature `checkRole(roles)` tanpa argumen pertama user → `checkRole(user, roles)` → admin rapat TIDAK lagi difilter otomatis satuan kerja, dan bisa lihat semua satker.
- **(BE & FE)** Rule Icon Upload Peserta Booking Rapat Disesuaikan User:
  - Sebelumnya: admin/pembuat (email OR nip match) saat jumlah_peserta <= 0. Admin rapat bisa bypass upload.
  - **Rule BARU sesuai user:** HANYA user login yang `nip_baru == pembuat_booking_nip_baru ATAU notulis_nip_baru` → bisa lihat icon Upload Peserta (role admin/superadmin rapat **DIHAPUS** dari permission).
  - **BE RapatBooking index:** jumlah_peserta pada list SEKARANG DIISI dari COUNT RELASI PESERTA REAL (`jumlah_peserta_relasi` = `withCount('peserta')`). Sebelumnya `max(kolom_jumlah_peserta_cache, count_relasi)` → jika cache diset > 0 tapi tabel peserta 0 row → max() > 0 → icon hilang (salah). Sekarang: jika tabel peserta ADA → pakai COUNT REAL row. Jika belum di-migrate → fallback ke kolom cache biasa (jaga backward production).
- **(FE)** BookingSubmit.jsx `showAlert.confirm(...)` default param ke-3 = `'Ya, Hapus!'` (karena pattern umum hapus). Dipanggil Submit Dokumen HANYA kirim 2 arg → tombol konfirmasi "Ya, Hapus!" saat submit. Diisi 3rd arg eksplisit: `'Ya, Submit!'`.

---

## [1.7.0] - 2026-09-26

### Added
- **(BE & FE)** Restruktur 4-Step Form Booking Rapat.
  - Step 1 (Umum): layout 9:3 Nama Kegiatan:Jenis Rapat, hapus input manual `jumlah_peserta` (otomatis count dari tabel peserta Step 2).
  - Step 2 (Petugas & Peserta): 3 `SearchableSelect` (PJ, Pemimpin Rapat, Notulis) berdasarkan nama pegawai (kolom `nama` tanpa gelar), tabel peserta dengan modal CRUD, fitur Import CSV dengan validasi per baris, serta tombol Download Template CSV (header: `nama,nip_nik,jabatan,satker,kategori`). Kategori peserta = Organik (`bps`) / Mitra (`non_bps`).
  - Step 3 (Konsumsi & Lainnya): checklist jenis konsumsi, `jumlah_konsumsi` hanya muncul jika ada yang dicentang, field `catatan` selalu tersedia.
  - Step 4 (Review & Submit): ringkasan lengkap data booking, jumlah peserta otomatis dari count tabel peserta Step 2.
- **(FE)** Standarisasi Header Back Button (← Arrow Left) 4 halaman Rapat: BookingDetail, BookingSubmit, BookingCreate, dan BookingEdit. Pattern: `Button` variant `outline`, `rounded-full w-10 h-10 p-2`, icon `ArrowLeft` size 20, onClick `navigate('/rapat/booking')` kembali ke list booking. Disejajarkan di kiri Title + Subtitle (flex gap-4).
- **(FE)** Step 1 Booking: Dropdown Bulan pada Cek Ketersediaan menampilkan nama bulan (Januari–Desember). Field Waktu Mulai & Waktu Selesai (`<Input type=time>`) ditambahkan `step="900"` (menit kelipatan 00 / 15 / 30 / 45).
- **(FE)** BookingSubmit.jsx — Dua tombol footer dibedakan visual: `Simpan Sebagai Draft` (variant `outline` abu) vs `Submit Dokumen Rapat` (solid oranye `!bg-orange-600 !text-white !border-orange-700 shadow-sm`).
- **(BE)** Model `RapatBooking` accessor alias field: `getNotulenAttribute()` / `setNotulenAttribute()` memetakan `$booking->notulen` ke kolom DB `notulen_content` (backward compatible controller lama).
- **(BE)** Endpoint `POST /api/rapat/bookings/{id}/save-draft` untuk menyimpan file dokumen + notulen tanpa mengubah status booking (perilaku Simpan Sebagai Draft).
- **(BE & FE)** Perluasan akses role `rapat-superadmin` & `rapat-admin` sebagai admin penuh booking rapat:
  - Bisa tambah / edit / hapus SEMUA booking di status apa pun.
  - Bisa submit dokumen rapat untuk booking siapa pun.
  - Filter Satuan Kerja pada list booking dapat diubah (bukan disabled).
  - Bisa mengakses detail booking (Lihat Detail).
  - Semua role `rapat-*` (kecuali `rapat-kepala`) tetap bisa melihat detail; Pembuat booking biasa hanya bisa edit booking jika status masih `draft`.
- **(FE)** Tabel Booking list kolom Aksi: Icon `Upload` (intent `info`, size 16) sebagai aksi tambah peserta — HANYA muncul jika:
  - `canUploadPeserta` = role `rapat-superadmin/rapat-admin` **atau** user == pembuat booking rapat (email match `created_by_email` **atau** nip match `pembuat_booking_nip_baru`).
  - `isPesertaKosong` = `jumlah_peserta <= 0` (peserta masih kosong).
- **(BE & FE)** Sidebar Rapat restruktur: group Monitoring expandable di bawah Tindak Lanjut dengan 3 submenu: Kalender → Statistik → Rekapitulasi (sesuai pattern Monitoring Perjalanan Dinas). Route `App.jsx` baru `/rapat/monitoring/kalender`, `/rapat/monitoring/statistik`, `/rapat/monitoring/rekapitulasi` dengan 3 `<Navigate replace>` backward-compat dari route lama. Breadcrumb tiap halaman Monitoring = `[Home, Rapat, Monitoring, submenu]`.
- **(FE)** BookingDetail.jsx: Panel Status Approval dipindahkan dari kolom tengah ke sidebar kanan bawah (setelah Ringkasan & Submit Dokumen). Layout diubah dari Table 4-kolom menjadi **compact stacked list** per jenis approval (Approval Umum & Approval TI block vertikal) menggunakan flexbox untuk status badge + catatan box — agar muat di lebar sidebar 1/3.
- **(BE)** PermohonanSuratTugasController composite key grouping: `implode('|', [$block_index, $tgl_berangkat, $tgl_pulang, $lokasi_tujuan])` di `groupPelaksanasToBlocks()` dan `createSuratTugas()` — 3 lokasi beda menghasilkan 3 Surat Tugas terpisah (bukan menyatu 1). Sekaligus fix `Cannot use stdClass as array` (ubah akses group dari syntax array `$group['field']` menjadi object `$group->field`).
- **(BE & FE)** Role `perjadin-operator-keuangan` override `hasPermission` di `AuthProvider.jsx` untuk `master.pegawai.create` & `master.mitra.create`. Guard `!isReadOnlyRole` dihapus dari button Tambah pada `Pegawai.jsx` dan `Mitra.jsx` sehingga operator keuangan bisa create master pegawai & mitra.
- **(FE & BE)** 3-tier Fallback Nama Pelaksana SELALU STRING (DILARANG fallback angka ID): 1. `pegawai.nama` (DB kolom tanpa gelar, priority utama), 2. `pelaksana_label.split(',')[0]`, 3. `'-'`.
- **(FE)** `pelaksanaUtils.groupPelaksanasByBlock` composite key 4 field sama dengan backend, sehingga Step 2 Permohonan table menampilkan 3 baris terpisah.

### Fixed
- **(BE)** RapatTindakLanjutController — `SQLSTATE 42S22 Unknown column rapat_bookings.tanggal`: filter tahun tindak lanjut menggunakan `orWhereHas('rapatBooking', fn($subQ) => $subQ->whereYear('tanggal', $tahun))` tanpa direct whereYear tanpa join (fix index & export).
- **(BE)** RapatDocumentController + RapatBooking saveDraft/submit — 9 tempat `RapatDocument::create()` menyuntikkan `(string) user()->email` ke field `uploaded_by` → fix `SQLSTATE HY000 Field 'uploaded_by' doesn't have default`.
- **(BE)** RapatBookingController sync peserta: (a) Schema guard `Schema::hasTable('rapat_booking_pesertas')` sebelum eager load / bulk insert delete+reinsert; (b) Nama tabel diganti ke PLURAL `rapat_booking_pesertas` di semua `DB::table()` (fix `SQLSTATE 42S02 Base table or view not found` akibat singular name). Migration peserta juga di-rename dari singular ke plural.
- **(FE)** Kalender.jsx — event rapat masuk ke tanggal sehari sebelumnya: helper `toLocalDateKey()` menggunakan local getter `getFullYear/getMonth()+1/getDate()` (bukan UTC method), karena model `$casts['tanggal']='date'` serialize ke ISO UTC (jam 00:00 WIB = 17:00 UTC hari sebelumnya). `getBookingsForDay` juga membandingkan local key string tersebut.
- **(FE)** Modal Kalender Rapat: Waktu format `HH.MM WIB – HH.MM WIB`, lokasi selalu tampil (nama ruangan untuk offline, `'-'` untuk online). Button footer `Lihat Detail` navigate ke `/rapat/booking/view/${slug || id}`.
- **(FE)** BookingDetail.jsx — `useAuth is not exported by AuthProvider.jsx`: import path diganti menjadi `../../contexts/AuthContext` (nama file benar `AuthContext.jsx`, bukan `AuthProvider.jsx`).
- **(BE)** RincianBiayaController lookup bank mitra: `nik_nip` (bukan `nip_baru`) sebagai kunci pencarian → fix info bank pada kwitansi bayar mitra tidak muncul.
- **(FE)** LogPerubahan.jsx: `formatTanggalRilis` → `toLocaleDateString('id-ID', {day:'numeric', month:'long', year:'numeric'})` (contoh: `5 September 2026`, bukan `2026-09-05`).
- **(BE & FE)** Dashboard Booking Rapat Hari Ini: HomeController `rapatToday()` return `slug` + nama Penanggung Jawab (relasi `penanggungJawab.nama`, fallback nip). Frontend `Dashboard.jsx` onClick card navigate ke `/rapat/booking/view/${slug}` (bukan `/rapat/booking/${id}` integer).
- **(BE & FE)** Lookup pegawai / mitra default `active_only=1` di service `lookupPegawai()` & `lookupMitra()` (filter status aktif). Khusus list Master Data Pegawai & Mitra menggunakan endpoint berbeda yang menampilkan semua status termasuk non-aktif.
- **(FE & BE)** Guard submit dokumen rapat 2-layer: Role `rapat-superadmin/rapat-admin` **atau** `nip_baru` user berada di {pembuat booking, notulis, penanggung jawab}. Frontend: hide button + redirect ke detail saat mount jika tidak memenuhi. Backend: `canSubmitDokumen()` return 403 di endpoint submit & save-draft.
- **(BE)** RapatBooking store/update `jumlah_peserta`: backend **double-check** `count($peserta)` dari array yang dikirim (bukan mempercayai nilai manual dari frontend).

### Changed
- **(BE & FE)** Migration `rapat_booking_peserta` table di-rename ke `rapat_booking_pesertas` (plural, sesuai convention Laravel). Semua `DB::table()` pada `RapatBookingController` sync peserta disesuaikan menggunakan nama plural.

---

## [1.6.1] - 2026-09-05

### Added
- **(BE)** `LaporanPublicController::getKetuaTimList()` endpoint untuk dropdown ketua tim berbasis data TimKerja.
- **(BE)** Field `ketua_tim` (nama ketua tim dari relasi TimKerja) ditambahkan ke respons `show()` dan `verifyNoSurat()`.
- **(FE)** Dropdown ketua tim di LaporanPublic menggunakan data dari `getKetuaTimList()` (bukan dari pelaksanas).
- **(FE)** Field "Lokasi" pada modal Daftar Pelaksana (SuratTugas.jsx).

### Fixed
- **(BE)** Validasi bank account: field `nip_baru` dihapus dari rules `store()` dan `update()` karena frontend tidak mengirimkannya (backend sudah derive dari `nik_nip`).
- **(BE & FE)** ExcelJS `workbook.xlsx.load()` sekarang menggunakan `arrayBuffer()` sebagai ganti object `File` langsung — memperbaiki error `ArrayBuffer` pada 9 file (Mitra, TimKerja, SatuanKerja, RapatRuangan, POK, Pengguna, Pegawai, AkunZoom, PermohonanFormBase).
- **(FE)** LaporanPublic route: API calls diubah dari `public/laporan` ke `laporan/publik` sesuai route backend.

### Changed
- **(BE)** Route `public/laporan/{token}` → `laporan/publik/{token}` (konsistensi penamaan).
- **(FE)** LaporanPublic layout: nav buttons `mt-8 pt-6 border-t`, tabel rincian biaya `overflow-hidden rounded-lg border`, step 4 key-value table, modal `max-w-3xl`.
- **(FE)** Modal Daftar Pelaksana (SuratTugas.jsx): title diubah dari "Daftar Pelaksana - {no_surat}" menjadi "Daftar Pelaksana", info fields ditata vertikal (No Surat, Tujuan, Lokasi, Waktu).
- **(FE)** LaporanPublic: field `tujuan_kegiatan` digunakan sebagai fallback untuk "Tujuan" di summary.

---

## [1.6.0] - 2026-09-04

### Added
- **(BE & FE)** Master Data Akun Bank: dukungan Pegawai (Organik) dan Mitra. Kolom `tipe_pemilik` (Pegawai/Mitra) dan `nik_nip` ditambahkan ke tabel `bank_accounts`. Form, filter, tabel, import, dan export mendukung kedua tipe.
- **(FE)** Import Pelaksana (Step 2 Permohonan): validasi per baris sebelum import (kategori wajib Organik/Mitra, tidak boleh campur dalam 1 baris, NIP/NIK harus ditemukan di server). Preview modal menampilkan ringkasan jumlah surat tugas yang akan dibuat, detail per baris (nama, lokasi, tanggal), dan error/warning. Setiap baris Excel = 1 surat tugas.
- **(FE)** Template Import Pelaksana: mendukung multi-NIP/NIK dipisah koma dalam 1 baris untuk beberapa pelaksana dalam 1 surat tugas.
- **(FE)** Tabel Surat Tugas: kolom Jumlah Pelaksana dapat diklik untuk menampilkan modal daftar pelaksana (nama, NIP/NIK, kategori, ketua tim).
- **(BE)** LaporanController: logika search berdasarkan `no_surat` dan `judul` via relasi `suratTugas`.

### Fixed
- **(BE)** LaporanController: parameter `search` sebelumnya diabaikan total. Sekarang mencari berdasarkan `no_surat` dan `judul` surat tugas terkait.
- **(BE)** SuratTugasController: perbaikan dari `$request->has('search')` ke `$request->filled('search')` agar empty string tidak dianggap sebagai search.
- **(BE)** Pagination: backend sekarang menerima parameter `limit` dari frontend selain `per_page`, sehingga pagination size sesuai yang diminta frontend.

### Changed
- **(FE)** Footer versi diperbarui dari `v1.0.0` ke `v1.5.0`.
- **(FE)** Tambah Foto pada Laporan: tombol disabled jika sudah mencapai batas 4 foto.
- **(FE)** Tabel Laporan: kolom Tipe dihitung dari `p.pegawai` atau `p.mitra` jika `tipe_pelaksana` kosong.

---

## [1.5.0] - 2026-08-15

### Added
- **(BE)** Tabel `dokumens` untuk menyimpan data dokumen dengan field flexible (JSON detail).
- **(BE)** Tabel `dokumen_surat_kodes` untuk klasifikasi kode surat 3 tingkat (TK1/TK2/TK3).
- **(BE)** Model `Dokumen` dan `DokumenSuratKode`.
- **(BE)** Controller `DokumenController` dengan endpoint CRUD dan lookup kode surat.
- **(BE)** Routes API untuk modul dokumen (`/api/dokumen/*`).
- **(BE)** Seeder `DokumenSuratKodeSeeder` untuk data klasifikasi kode surat dari CSV.
- **(BE)** Seeder `DokumenDataSeeder` dengan 55 data contoh (5 per jenis dokumen).
- **(BE)** 5 role dokumen: `dokumen-superadmin`, `dokumen-admin`, `dokumen-kepala`, `dokumen-arsiparis`, `dokumen-operator`.
- **(BE)** 77 permission dokumen untuk 11 jenis dokumen (view-any, view, create, update, delete, download, verify).
- **(FE)** Service `dokumenService.js` untuk API calls.
- **(FE)** Komponen reusable `DokumenPage` untuk semua jenis dokumen dengan tabel, pagination, search, filter satker & tahun.
- **(FE)** Halaman `Monitoring.jsx` untuk statistik status dokumen.
- **(FE)** Lazy imports untuk 11 jenis dokumen di `index.js`.
- **(FE)** Routes untuk 11 jenis dokumen + monitoring di `App.jsx`.
- **(FE)** Menu sidebar Dokumen dengan submenu Pengajuan (11 item) dan Monitoring.
- **(FE)** Default permissions dan roles di `Permissions.jsx` dan `Roles.jsx`.

---

## [1.4.2] - 2026-08-01

### Added
- **(FE)** Halaman Log Perubahan (`/dokumentasi/log-perubahan`) untuk menampilkan changelog aplikasi.
- **(FE)** Menu Log Perubahan pada sidebar di bawah Dokumentasi (sejajar dengan Panduan dan Diskusi).
- **(BE)** Config `CHANGE_LOGS` ditambahkan ke `AVAILABLE_KEYS` di ConfigController untuk menyimpan data changelog.

### Fixed
- **(FE)** Responsive tabel: semua wrapper tabel diubah dari `overflow-hidden` ke `overflow-x-auto` sehingga tabel bisa digeser horizontal di tablet/smartphone (18 file).

### Changed
- **(FE)** Halaman Monitoring Rapat didesain ulang: filter diganti tombol dropdown (tidak selalu terlihat), layout chart 8:4 (line chart kiri, pie chart kanan), pie chart menggantikan stacked bar.
- **(FE)** Filter monitoring sekarang memiliki 3 opsi: Periode, Tahun, dan Bulan (Semua / Januari - Desember).
- **(BE)** Endpoint monitoring chart menambahkan parameter `bulan` (all/1-12), daily menampilkan hari dalam bulan yang dipilih, weekly menampilkan pekan dalam bulan yang dipilih.

---

## [1.4.1] - 2026-07-28

### Fixed
- **(BE)** Handle error `mpdf` saat list-item Slate tidak memiliki parent list (`list_style_type` undefined).
- **(BE)** Sinkronisasi pelaksana pada edit: hapus semua data lama sebelum simpan baru, izinkan list kosong.
- **(BE)** Decode payload eksplisit di store/update permohonan + perbaikan rapat.
- **(FE)** `status_kehadiran` harus boolean, cegah Enter submit di step 1-3, selalu panggil `savePelaksana` saat edit.

---

## [1.4.0] - 2026-07-16

### Added
- **(BE)** Peningkatan alur booking rapat, kontrol akses berbasis peran, dan penambahan tabel baru untuk rapat.
- **(FE)** Perbaikan UI booking rapat, edit pelaksana/biaya, dan akses berbasis peran.

---

## [1.3.2] - 2026-06-27

### Fixed
- **(BE)** Persist metadata SPD per-pelaksana.
- **(FE)** Persist data SPD dari modal rincian biaya.

---

## [1.3.1] - 2026-06-22 ~ 2026-06-25

### Added
- **(FE)** Tampilkan tombol hapus permohonan untuk perjadin-admin/perjadin-superadmin.
- **(BE)** Enforce aturan generate SPD per-pelaksana.

### Fixed
- **(FE)** Format nomor surat: normalisasi kode satker pada preview & submit.
- **(FE)** Perbaikan akses master untuk operator-keuangan (akun bank, jabatan perjadin).
- **(FE)** Perbaikan penomoran surat tugas, pagination matriks.
- **(FE)** Approve button bisa diklik saat tidak ada rincian biaya.
- **(BE)** Validasi keterangan wajib untuk jenis biaya Penginapan 30%.
- **(BE)** Sederhanakan tabel informasi pada PDF rincian biaya (hanya Nama dan NIP).

---

## [1.3.0] - 2026-06-20

### Added
- **(FE)** Step "Pelaksana Tugas" pada LaporanCreate (checklist dengan select-all, langsung update via API).
- **(FE)** Autosave debounce 2 detik di step 1 LaporanCreate.
- **(FE)** Preview laporan di step 4.
- **(FE)** Tombol preview surat tugas di halaman detail.
- **(FE)** Otorisasi edit button surat tugas berdasarkan pembuat.

### Fixed
- **(BE)** SuratTugasController: eager-load relasi permohonan di index; `status_kehadiran` default 0 jika ada pembebanan.
- **(BE)** PelaksanaController: perluas otorisasi update `status_kehadiran` agar pegawai organik lain pada surat tugas yang sama juga bisa mengupdate.
- **(BE)** LaporanController: filter `status_kehadiran==1` di `generateWord`/`generatePdf`.

---

## [1.2.1] - 2026-06-11 ~ 2026-06-13

### Fixed
- **(BE)** Generate PDF surat tugas dan laporan.
- **(BE)** Dashboard menggunakan cache.
- **(BE)** Perbaikan layout laporan, rincian biaya sesuai pelaksananya.
- **(FE)** Perbaikan loading surat tugas dan laporan, kolom tabel, serta dashboard.

### Changed
- **(BE)** Refactor: migrasi cache dari Redis ke file driver.

---

## [1.2.0] - 2026-06-08

### Added
- **(BE)** Notifikasi perjadin via Redis dengan mekanisme read-to-hide.
- **(FE)** Tampilan notifikasi perjadin di halaman notifikasi.

### Fixed
- **(FE)** Konfigurasi Redis untuk cache.

---

## [1.1.0] - 2026-06-06

### Added
- **(BE)** Status logs untuk perjalanan dinas (riwayat perubahan status).
- **(BE)** Perbaikan alur approval perjalanan dinas.
- **(FE)** Tampilan status logs di halaman detail perjalanan dinas.
- **(FE)** Perbaikan UX rincian biaya dan permohonan.

---

## [1.0.0] - 2026-06-01

> Rilis stabil pertama GAWI Apps.

### Fixed
- **(BE & FE)** Perbaikan status kehadiran saat pembuatan surat tugas.
- **(BE & FE)** Update template surat tugas.
- **(BE & FE)** Perbaikan draft di permohonan dan surat tugas.
- **(BE & FE)** Perbaikan rentang waktu.
- **(BE)** Fix jumlah pegawai aktif di dashboard, order by di mitra, pegawai, satuan kerja, timkerja, dan user.

---

## [0.26.0] - 2026-05-25 ~ 2026-05-26

### Fixed
- **(BE & FE)** Standardisasi UI elements dan icon button.
- **(BE & FE)** Perubahan `pegawai_id` menjadi menggunakan `nip_baru`.
- **(BE & FE)** Monitoring kalender, monitoring matriks (pembebanan/tidak), configs.
- **(BE & FE)** Pagination surat tugas, error page rekapitulasi.
- **(FE)** Update API service, update env files.

---

## [0.25.0] - 2026-05-04 ~ 2026-05-05

### Changed
- **(BE & FE)** Perubahan besar pada penggunaan Foreign Key (migrasi ulang seluruh tabel).
- **(BE & FE)** Implementasi rapat (penambahan module baru).
- **(BE & FE)** Perbaikan import data.
- **(FE)** Perubahan UI, integrasi API, dan sinkronisasi halaman login.

---

## [0.24.0] - 2026-04-09

### Changed
- **(BE & FE)** Update Kalender dan Laporan Create.
- **(FE)** Perbaikan range waktu di dateUtils.

---

## [0.23.0] - 2026-03-09 ~ 2026-03-13

### Added
- **(BE)** Fitur rapat: API booking ruangan, import rapat room.
- **(BE)** PDF kustom untuk perjalanan dinas (kuitansi, surat pernyataan).
- **(FE)** Standardisasi komponen UI.
- **(FE)** Master Akun Bank.
- **(FE)** Render multi-day events sebagai continuous blocks di kalender.

### Fixed
- **(BE & FE)** Perbaikan template kuitansi: nomor dan tanggal SPD, program.
- **(BE)** Tabel perjadin jabatan: ubah `nip_ppk_ppis` dan tambah `nip_ppk_dukman`.

---

## [0.22.0] - 2026-03-06 ~ 2026-03-07

### Added
- **(BE & FE)** Module Rapat (tambah API dan halaman).
- **(BE)** Slug-based URLs untuk perjalanan dinas.
- **(FE)** Booking rapat.

### Fixed
- **(BE)** Two-way sync dan admin role bypass.

---

## [0.21.0] - 2026-02-27 ~ 2026-02-28

### Added
- **(BE & FE)** SSO BPS (Single Sign-On).

### Fixed
- **(FE)** Filter di setiap tabel.
- **(FE)** Perjalanan dinas hari ini di dashboard.

---

## [0.20.0] - 2026-02-23 ~ 2026-02-25

### Added
- **(BE & FE)** Rekap akun dan pegawai.
- **(BE)** View PDF Surat Tugas dan Laporan.

### Changed
- **(FE)** Pindah menu permohonan dan surat tugas.
- **(FE)** Upload fitur generate PDF.
- **(FE)** Update form laporan.
- **(FE)** Konfigurasi Vite, sidebar, dan fonts.

### Fixed
- **(FE)** Icon create surat: semua kecuali supervisor, admin, dan kepala.

---

## [0.19.0] - 2026-02-20 ~ 2026-02-21

### Changed
- **(FE)** Update form create laporan dan surat tugas.

### Fixed
- **(BE & FE)** Perbaikan submit Laporan, Rincian Biaya, Fitur Upload, Download.
- **(BE & FE)** CSRF token mismatch.

---

## [0.18.0] - 2026-02-18 ~ 2026-02-19

### Fixed
- **(BE & FE)** Berhasil generate laporan Word dan perbaikan font sizing.
- **(BE & FE)** Generate surat tugas dan laporan Word, update rincian biaya.
- **(BE & FE)** Update view laporan.

---

## [0.17.0] - 2026-02-17

### Fixed
- **(BE & FE)** Perbaikan Permohonan, Surat Tugas, dan Laporan (migration files dan logic controllers).
- **(FE)** Mekanisme kirim data.

---

## [0.16.0] - 2026-02-15

### Fixed
- **(BE & FE)** Perbaikan master untuk fitur import.
- **(FE)** Perbaikan return data untuk pagination.
- **(FE)** Perbaikan form dengan membuat komponen baru.
- **(FE)** Penerapan clean code.

---

## [0.15.0] - 2026-02-13

### Fixed
- **(BE & FE)** Perbaikan API untuk Perjalanan Dinas dan Master (pagination, import, export).
- **(FE)** Pagination, export, dan import Perjalanan Dinas dan Master.

---

## [0.14.0] - 2026-02-12

### Added
- **(BE & FE)** POK (Pendataan Objek Kegiatan).
- **(FE)** Matriks, Kalender.

### Fixed
- **(BE & FE)** Matriks, Kalender, Satuan Kerja, Login.

---

## [0.13.0] - 2026-02-11

### Fixed
- **(BE & FE)** Pelaksana dan Zoom Booking.
- **(BE & FE)** Perjalanan Dinas.

---

## [0.12.0] - 2026-02-10

### Added
- **(BE)** API Dashboard, Perjalanan Dinas, Master, Pengaturan, Dokumentasi, Zoom.

---

## [0.11.0] - 2026-02-09

### Added
- **(BE)** RBAC dengan Laravel Spatie.
- **(BE)** Login, Logout, CORS.
- **(BE)** API Satuan Kerja.

### Changed
- **(BE)** Migrations dan seeders.

---

## [0.10.0] - 2026-02-09

### Added
- **(FE)** Login dan Dashboard.
- **(FE)** CRUD Master Satuan Kerja.
- **(FE)** Tim Kerja, Pegawai, dan Mitra.
- **(FE)** Semua halaman Master.
- **(FE)** Zoom Booking dan Monitoring.
- **(FE)** Halaman Dashboard, Pengaturan, Dokumentasi.
- **(FE)** Fitur Perjalanan Dinas dan Master.

### Changed
- **(BE)** Skema database, migrations, models, controllers, dan routes.
