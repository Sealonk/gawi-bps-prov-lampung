## GAWI – Gerakan Administrasi Wujudkan Integrasi

Aplikasi ini adalah backend berbasis Laravel untuk:

- Manajemen Perjalanan Dinas (Permohonan, Surat Tugas, Laporan, Monitoring).
- Modul Rapat (Booking multi-hari, Tindak Lanjut, Kalender, Monitoring).
- Modul Arsip (Pengelolaan 11 jenis dokumen: Surat Masuk, Surat Keluar, Sertifikat, Penghargaan, Laporan, Nota Dinas, Memo, SOP, Koperasi, DWP, FP BOS, serta Monitoring).
- Modul BMN (Data master, Pengajuan, Tindak Lanjut, Penghapusan, DBR).
- Modul Dokumentasi (Panduan, Diskusi).
- Modul Pengaturan (Role, Permission, Backup/Restore).
- Modul Master Data (Pegawai, Satuan Kerja, Tim Kerja, Mitra, Pengguna, Zoom Account, POK, Informasi).

Seluruh API berada di bawah prefix `/api` dan menggunakan autentikasi `Sanctum`.

---

## Fitur Utama

- **Auth & Profil**
  - Login (`/api/auth/login`), logout, SSO.
  - Profil pegawai (lihat & update).

- **Dashboard**
  - Ringkasan statistik, chart, dan highlight rapat & perjalanan dinas (`/api/dashboard/*`).
  - **Statistik Kumulatif**: Perhitungan `jumlah_surat_tugas_terbit`, `jumlah_laporan_submit`, dan `jumlah_booking_rapat` difilter berdasarkan akumulasi tahun berjalan (Year-to-Date).

- **Master Data (`/api/master/*`)**
  - Pegawai, Satuan Kerja, Tim Kerja, Mitra, Pengguna, Zoom Account, POK, Informasi.
  - Dukungan import/export (Excel/CSV) sesuai tiap modul.
  - **Sinkronisasi Pegawai Wawai**: Endpoint `/api/master/pegawai/sync` dengan validasi kode satuan kerja ke referensi tabel `satuan_kerjas`, penyesuaian pangkat, dan pemetaan nama gelar.
  - **Otorisasi Kepala Satker**: Update Kepala Satker dan Ketua Tim Kerja menggunakan referensi `nip_baru` untuk konsistensi data.

- **Perjalanan Dinas (`/api/perjalanan-dinas/*`)**
  - **Identifikasi Berbasis Slug**: Mendukung pencarian detail, update, dan delete menggunakan `slug` (UUID) di URL untuk keamanan dan keterbacaan (contoh: `/api/perjalanan-dinas/permohonan/{slug}`). Tetap mendukung `id` sebagai fallback.
  - **Sinkronisasi Data Dua Arah**:
    - Update pada **Permohonan** otomatis memperbarui **Surat Tugas** terkait (Judul, Tujuan, Anggaran, Output, Menimbang, Mengingat, dan Pelaksana).
    - Update pada **Surat Tugas** yang terhubung ke Permohonan otomatis memperbarui data di **Permohonan** (Judul, Tujuan, Anggaran, Output, Menimbang, Mengingat, dan Pelaksana).
  - **Kontrol akses Berbasis Peran (RBAC)**:
    - Role `perjadin-admin`, `perjadin-superadmin`, dan `general-superadmin` dapat melakukan edit/delete pada data yang sudah berstatus `finish` (Laporan/Surat Tugas) atau `created` (Permohonan) tanpa merubah status record tersebut.
    - **Self-Update Kehadiran**: Pegawai organik yang terdaftar sebagai pelaksana dapat melakukan update mandiri terhadap `status_kehadiran` mereka tanpa memerlukan hak akses admin. Selain itu, pegawai organik lain pada surat tugas yang sama juga dapat mengupdate status kehadiran pelaksana.
    - User biasa tetap dibatasi oleh aturan status (hanya bisa edit jika status `draft`, `submit`, atau `reject`).
  - **Permohonan Surat Tugas**: Create, approve, reject, submit, generate surat tugas.
  - **Surat Tugas**: CRUD, upload/download PDF, generate Word via template, sinkronisasi field `output_kegiatan`.
  - **Pelaksana Surat Tugas**: 
    - Struktur data disatukan menggunakan kolom `nip_nik` dengan pembeda `tipe_pelaksana` (Organik/Mitra).
    - **Snapshot Histori**: Menyimpan data `jabatan`, `pangkat_golongan`, and `satuan_kerja_kode` pada saat penugasan dibuat untuk menjaga akurasi histori dokumen.
  - **Laporan Perjalanan**:
    - CRUD laporan.
    - Rincian biaya per pelaksana dengan upload bukti (`bukti_file`).
    - **Kustomisasi PDF Perincian Biaya**:
      - Layout formal dengan perataan mata uang (Simbol Rp. kiri, Nilai kanan).
      - Format perhitungan biaya dinamis (Unit: Qty x Rp. Rate) yang sejajar secara vertikal.
      - Pengaturan border tabel minimalis (hanya pada bagian header, sub-total, dan terbilang).
      - Baris "Terbilang" terstruktur dengan titik dua sejajar.
      - Halaman 3 (Daftar Pengeluaran Riil) muncul secara kondisional berdasarkan kategori biaya transport/akomodasi.
      - Informasi "Yang Bepergian" dalam kotak (box) formal dengan detail bank/rekening.
      - **Logika PPK Otomatis**: Pemilihan PPK (PPIS/Dukman) berdasarkan kode program pada `kode_anggaran` (GG untuk PPIS, WA untuk Dukman).
      - **Nama Program Dinamis**: Jabatan PPK pada PDF menampilkan nama program secara dinamis yang diambil dari data POK.
      - **Parameter SPD Fleksibel**: Mendukung input `spd_no` and `spd_tanggal` dari client untuk kustomisasi nomor/tanggal dokumen tanpa mengubah data asli Surat Tugas.
    - **Foto Dokumentasi Laporan**: Mendukung hingga 4 foto dokumentasi per laporan dengan caption individual, pengelolaan update parsial caption (`fotos_meta`), penghapusan per slot, dan integrasi respon data foto pada submission laporan publik.
    - Upload & download file laporan PDF (`file_path`) dengan nama:
      - `Laporan_{nomor surat}.pdf`
    - Upload & download kwitansi PDF (`kwitansi_path`) dengan nama:
      - `Kwitansi_{nomor surat}.pdf`
    - Status laporan: `draft`, `submit`, `approve`, `reject`, `finish`.
  - **Rincian Biaya**: Modul verifikasi/keuangan, mendukung input `laporan_id` berbasis ID atau Slug.
  - Monitoring matriks & kalender perjalanan.

- **Dokumentasi (`/api/dokumentasi/*`)**
  - Panduan (CRUD, download, view).
  - Diskusi & vote.
  - Config `CHANGE_LOGS` untuk menyimpan data changelog aplikasi (diakses via `/api/master/configs`).

- **Arsip (`/api/dokumen/*`)**
  - **11 Jenis Dokumen**: Surat Masuk, Surat Keluar, Sertifikat, Penghargaan, Laporan, Nota Dinas, Memo, SOP, Koperasi, DWP, FP BOS.
  - **Tabel Dokumens**: Penyimpanan data dokumen dengan field flexible menggunakan JSON `detail` untuk atribut spesifik per jenis.
  - **Klasifikasi Kode Surat**: Tabel `dokumen_surat_kodes` untuk klasifikasi 3 tingkat (TK1/TK2/TK3) berdasarkan arsip BPS.
  - **Workflow Status**: draft → proses → approved → final (atau rejected).
  - **Fitur Sisip**: Kemampuan menyisipkan nomor di antara urutan yang ada (misal: 5a, 6a).
  - **ETTD**: Flag untuk persetujuan pimpinan elektronik.
  - **Roles**: 5 role khusus dokumen (superadmin, admin, kepala, arsiparis, operator).
  - **Permissions**: 77 permission untuk 11 jenis dokumen (view-any, view, create, update, delete, download, verify).

- **Rapat (`/api/rapat/*`)**
  - **Room Management**: Pengelolaan data ruangan rapat (Kapasitas, Lokasi, Fasilitas).
  - **Booking Rapat (Multi-Hari)**: Pemesanan ruangan dengan dukungan jenis rapat Online, Offline, atau Hybrid, serta opsi multi-hari (`tanggal_selesai`). Pengecekan availability dan schedule otomatis memperhitungkan tumpang-tindih rentang hari.
  - **Approval Workflow**: Notifikasi otomatis berdasarkan jenis rapat:
    - **Online** → `rapat-operator-ti` (verifikasi Zoom, buat meeting link).
    - **Offline** → `rapat-operator-umum` (verifikasi ruangan & konsumsi).
    - **Hybrid** → keduanya menerima notifikasi.
  - **Document Management**: Upload dan download dokumen terkait rapat. Hanya `rapat-pimpinan` dan `rapat-notulis` yang dapat upload setelah rapat selesai.
  - **Tindak Lanjut Rapat** (`/api/rapat/tindak-lanjut`):
    - CRUD tindak lanjut hasil rapat dengan status (`belum`, `sedang`, `selesai`) dan progress (0-100%).
    - **Auto Status Selesai**: Booking rapat otomatis beralih status ke `STATUS_SELESAI` saat seluruh butir tindak lanjut tuntas diselesaikan.
    - Filter berdasarkan status (array / koma), bulan, dan tahun dengan nested search query.
  - **Kalender Rapat** (`/api/rapat/bookings/kalender`):
    - Endpoint untuk mendapatkan jadwal rapat per bulan/tahun dengan filter rentang multi-hari, jenis rapat, dan satuan kerja.
  - **Monitoring Rapat** (`/api/rapat/monitoring/*`):
    - Statistik rapat (total, selesai, sedang berlangsung, akan datang).
    - Statistik tindak lanjut (selesai, sedang, belum).
    - Tren rapat per bulan dan distribusi jenis rapat.
  - **Role & Permissions**: Mendukung role khusus:
    - `rapat-superadmin` — Admin tertinggi modul rapat.
    - `rapat-admin` — Admin operasional rapat.
    - `rapat-kepala` — Kepala satuan kerja (view + approval final).
    - `rapat-pimpinan` — Pimpinan rapat (upload dokumen, notulensi, tindak lanjut).
    - `rapat-notulis` — Pembuat notulensi rapat.
    - `rapat-operator-ti` — Operator teknis (Zoom/IT).
    - `rapat-operator-umum` — Operator umum (ruangan/konsumsi).
    - `rapat-operator` — Pengaju/penyelenggara rapat.

- **Pengaturan (`/api/pengaturan/*`)**
  - Konfigurasi aplikasi.
  - Role & Permission (Spatie Permission).
  - Backup & Restore database (buat backup, download, restore).

---

## Perubahan Terbaru

- **Fitur Informasi — Menu Master (v1.8.0)**: Menambahkan modul backend untuk Informasi. (1) Migration `informasis` tabel dengan kolom judul, kategori, isi_berita (longText), cloud_tags (JSON), is_tampil, status, rentang durasi, dan field approval (created_by, approved_by, approved_at, rejected_reason). (2) Model `Informasi` dengan scope `aktif()` untuk dashboard popup dan relasi creator/approver. (3) `InformasiController` meng-handle CRUD penuh dengan role-based auth, serta endpoint alur approval (`submit`, `approve`, `reject`, `publish`). Endpoint `aktif` disediakan khusus untuk popup di frontend. (4) Tiga role baru ditambahkan di seeder: `informasi-superadmin`, `informasi-admin`, `informasi-operator`.
- **RapatTindakLanjut: Visibilitas + Rename Kolom pic_nip_baru + Filter filled() (v1.7.1)**: (1) Rename `penanggung_jawab_nip_baru` → `pic_nip_baru` (sesuai perubahan DB) dengan relasi baru `pic()` + accessor/mutator backward compat nama kolom lama (payload submitDokumen/saveDraft + store/update tetap jalan). (2) Atur ulang visibilitas index() & export(): Admin rapat = ALL rows; Non-admin user BISA LIHAT SEMUA TL jika punya nip_baru ATAU role diawali `rapat-`; Hanya user tanpa identitas = 0 rows. (3) Semua filter `has('tahun'|'satuan_kerja_kode'|'status'|'search'|'rapat_booking_id')` diganti `filled()` agar pilihan "Semua" (empty string) tidak hasilkan 0 rows akibat `whereYear(tahun, '')`.
- **RapatBooking index: Jumlah Peserta Real dari COUNT Relasi (v1.7.1)**: Jika tabel `rapat_booking_pesertas` tersedia, foreach booking pada list booking set `jumlah_peserta = jumlah_peserta_relasi` (withCount peserta real dari DB table), BUKAN `max(kolom_jumlah_peserta, count_relasi)`. Sehingga icon Upload Peserta di FE muncul BENAR hanya saat tabel peserta 0 row. Fallback kolom biasa tetap dipertahankan jika tabel belum dimigrasi.
- **Submit Dokumen Rapat TindakLanjut create field pic_nip_baru (v1.7.1)**: RapatBooking submitDokumen + saveDraft create tindak lanjut accept 2 nama field (pic_nip_baru + alias lama penanggung_jawab_nip_baru), disimpan ke kolom `pic_nip_baru` sesuai skema baru.

- **4-Step Booking Rapat (v1.7.0)**: Restruktur alur Booking Rapat menjadi 4 Step di frontend (controller store/update backend mengatur sync peserta bulk insert chunk 100, jumlah_peserta auto double check count array). Step 1 (Umum, layout 9:3, tanpa input manual jumlah_peserta), Step 2 (Petugas & Peserta: 3 SearchableSelect, tabel peserta CRUD + Import CSV + Template CSV), Step 3 (Konsumsi checkbox + jumlah conditional + catatan), Step 4 (Review & Submit).
- **Role rapat-admin & rapat-superadmin Full Access (v1.7.0)**: `RapatBookingController.canEditBooking`, `canDeleteBooking`, `canSubmitDokumen` diperluas: role admin rapat memiliki izin CRUD penuh untuk SEMUA booking rapat (tanpa batas status). Filter Satuan Kerja list booking aktif untuk mereka. Pembuat biasa hanya bisa edit saat `status === 'draft'`.
- **Rapat Submit Dokumen & Save Draft (v1.7.0)**: Endpoint `POST /api/rapat/bookings/{id}/save-draft` tersimpan dokumen & notulen tanpa ubah status. Endpoint submit & save-draft memiliki 2-layer guard `canSubmitDokumen()` return 403 bila user bukan `rapat-superadmin/rapat-admin` dan bukan salah satu dari {pembuat booking, notulis, penanggung jawab} (berdasarkan nip). Semua 9 titik `RapatDocument::create()` di-controller menyuntikkan `uploaded_by = (string) user()->email` — fix error SQL default field kosong.
- **RapatBooking Accessor & Fallback Peserta (v1.7.0)**: Accessor `getNotulenAttribute()` + `setNotulenAttribute()` alias `notulen` ↔ `notulen_content` backward-compat. Kolom `peserta_json` (cast `array`) dan `Schema::hasTable('rapat_booking_pesertas')` guard sebagai fallback saat tabel relasi belum dimigrasi di production. Semua sync peserta menggunakan `DB::table('rapat_booking_pesertas')` nama tabel PLURAL. Migration peserta juga di-rename ke `*_pesertas_table`.
- **RapatTindakLanjut Filter Tahun SQL Fix (v1.7.0)**: `RapatTindakLanjutController@index` & `@export` filter tahun menggunakan `orWhereHas('rapatBooking', fn($q) => $q->whereYear('tanggal', $tahun))` — bukan `whereYear('rapat_bookings.tanggal')` tanpa join.
- **HomeController rapatToday Dashboard Slug & PJ Nama (v1.7.0)**: API dashboard `rapatToday` eager-load relasi `penanggungJawab` & mengembalikan field `slug` (UUID) dan label nama PJ (bukan `-`).
- **Permohonan 3 Lokasi = 3 Surat Tugas (v1.7.0)**: `PermohonanSuratTugasController@groupPelaksanasToBlocks` & `@createSuratTugas` composite key grouping `implode('|', block_index|tgl_berangkat|tgl_pulang|lokasi_tujuan)`. Sekaligus fix error `Cannot use stdClass as array` (akses group syntax object `$group->lokasi_tujuan` bukan array).
- **PermohonanSuratTugas Operator Keuangan Master Create (v1.7.0)**: Role `perjadin-operator-keuangan` override `hasPermission` untuk `master.pegawai.create` & `master.mitra.create`.
- **RincianBiayaController Lookup Bank Mitra nik_nip (v1.7.0)**: Lookup bank untuk mitra berdasarkan `nik_nip` (bukan `nip_baru`) agar info bank kwitansi bayar muncul.

- **BankAccount — Mitra Support (v1.6.0)**: Tabel `bank_accounts` menambahkan kolom `tipe_pemilik` (Pegawai/Mitra) dan `nik_nip`. Model, controller, dan import/export mendukung kedua tipe pemilik. Validasi lookup Pegawai/Mitra berdasarkan `nik_nip`.
- **LaporanController — Search (v1.6.0)**: Endpoint `index` laporan kini mendukung parameter `search` untuk mencari berdasarkan `no_surat` dan `judul` surat tugas terkait via `whereHas('suratTugas')`.
- **SuratTugasController — Search Fix (v1.6.0)**: Perbaikan dari `$request->has('search')` ke `$request->filled('search')` agar empty string tidak dianggap sebagai search.
- **Pagination — Limit Parameter (v1.6.0)**: Backend sekarang menerima parameter `limit` dari frontend selain `per_page`, sehingga pagination size sesuai yang diminta frontend.
- **Config CHANGE_LOGS**: Menambahkan key `CHANGE_LOGS` ke `AVAILABLE_KEYS` di ConfigController untuk menyimpan data changelog aplikasi dalam format JSON array.
- **Monitoring Chart Bulan Filter**: Endpoint `monitoringChart()` menambahkan parameter `bulan` (all/1-12) untuk filtering data chart berdasarkan bulan.
- **Struktur Pelaksana Tunggal**: Penyatuan kolom identitas pelaksana menjadi `nip_nik` dengan snapshot histori data pegawai.
- **Statistik Dashboard YTD**: Akumulasi statistik dashboard dihitung berdasarkan tahun berjalan.
- **Otorisasi Self-Update**: Dukungan update status kehadiran mandiri bagi pegawai organik.
- **Cleanup**: Penghapusan tabel dan komponen `perjadin_tindak_lanjuts`.
- Modul `zoom_bookings` dihapus dari backend; pengajuan rapat online/hybrid memakai `rapat_bookings`.
- **LaporanController – status_kehadiran**: Endpoint `show` laporan kini mengembalikan field `status_kehadiran` pada data pelaksana (nilai `1` atau `0`), sehingga frontend dapat menampilkan status kehadiran pelaksana.
- **SuratTugasController – Eager-load Permohonan**: Endpoint `index` surat tugas kini eager-load relasi `permohonan` bersama `satuanKerja` dan `pembuat`, sehingga frontend dapat mengakses `permohonan.pembuat_nip_baru` untuk kontrol otorisasi edit.
- **SuratTugasController – status_kehadiran Default Pembebanan**: Saat update surat tugas, field `status_kehadiran` pada pelaksana otomatis di-reset: `0` jika ada pembebanan (`sumber_anggaran` atau `kode_anggaran` terisi), `1` jika tidak ada pembebanan.
- **PermohonanSuratTugasController – status_kehadiran Default Pembebanan**: Logika yang sama diterapkan pada update dan generate surat tugas dari permohonan.
- **LaporanController – Filter status_kehadiran**: Method `generateWord` dan `generatePdf` kini memfilter pelaksana hanya yang memiliki `status_kehadiran == 1` (berangkat) saat membuat dokumen laporan.

---

## Persyaratan

- PHP 8.x
- Composer
- MySQL/MariaDB

---

## Instalasi

1. Clone repository:

   ```bash
   git clone <repo-url>
   cd backend
   ```

2. Install dependency PHP:

   ```bash
   composer install
   ```

3. Salin file konfigurasi:

   ```bash
   cp .env.example .env
   ```

4. Atur koneksi database di `.env`:

   ```env
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=db_gawi
   DB_USERNAME=your_user
   DB_PASSWORD=your_password
   ```

5. Atur kredensial superadmin di `.env`:

   ```env
   SUPERADMIN_EMAIL=admin@example.com
   SUPERADMIN_PASS=your_secure_password
   SUPERADMIN_ROLES=perjadin-superadmin,general-superadmin,zoom-superadmin,rapat-superadmin,dokumentasi-superadmin
   ```

6. Generate application key:

   ```bash
   php artisan key:generate
   ```

7. Jalankan migrasi dan seeder:

   ```bash
   php artisan migrate --seed
   ```

   Perintah ini akan:

   - Membuat seluruh tabel aplikasi.
   - Menanam data Role & Permission dari `database/data/roles.csv` dan `database/data/permissions.csv`.
   - Membuat user superadmin berdasarkan konfigurasi `.env`.

---

## Integrasi SSO BPS

Aplikasi ini mendukung Single Sign-On (SSO) menggunakan OAuth2 dari BPS (Keycloak).

### Konfigurasi .env

Tambahkan variabel berikut ke file `.env` Anda:

```env
SSO_BPS_CLIENT_ID=your_client_id
SSO_BPS_CLIENT_SECRET=your_client_secret
SSO_BPS_REDIRECT_URI=http://localhost:8000/auth/sso/callback
FRONTEND_URL=http://localhost:5173
```

### Alur Login SSO

1. **Client (Frontend)**:
   - Request URL login ke API: `GET /auth/sso/redirect` (Header: `Accept: application/json`).
   - Response: `{ "auth_url": "https://sso.bps.go.id/..." }`.
   - Client redirect user ke `auth_url`.

2. **User**:
   - Login di halaman SSO BPS.

3. **Server (Backend)**:
   - Menerima callback di `GET /auth/sso/callback`.
   - Menukar authorization code dengan access token.
   - Mencocokkan user berdasarkan email dengan data Pegawai.
   - Redirect kembali ke Frontend dengan token: `{FRONTEND_URL}/auth/sso/callback?token={token}`.

### Catatan Penting

- **SSL Verification**:
  - Di environment `local`, verifikasi SSL dinonaktifkan (`verify => false`) untuk menghindari error `cURL error 60` akibat self-signed certificate.
  - Di environment `production`, verifikasi SSL **WAJIB** aktif. Pastikan server memiliki CA Bundle yang valid.

---

## Roles & Permissions

- File **roles**: `database/data/roles.csv`
- File **permissions**: `database/data/permissions.csv`

Seeder `RolePermissionSeeder` akan:

- Membuat Role sesuai `roles.csv`.
- Membuat Permission sesuai `permissions.csv`.

Apabila ada penambahan fitur/API baru:

- Tambahkan permission yang relevan ke `database/data/permissions.csv`.
- Jalankan ulang seeder permission bila diperlukan:

  ```bash
  php artisan db:seed --class=RolePermissionSeeder
  ```

---

## Menjalankan Aplikasi

### Menggunakan Development Script

Dari root repository:

```bash
./run.sh
```

Atau dengan opsi:

```bash
./run.sh --backend-port 8080 --with-queue
./run.sh --help
```

Script ini akan menjalankan backend, frontend, dan opsional queue worker dalam satu perintah.

### Manual

Jalankan server pengembangan Laravel:

```bash
php artisan serve
```

Secara default API dapat diakses melalui `http://127.0.0.1:8000/api`.

Untuk autentikasi API, gunakan Laravel Sanctum (login via `/api/auth/login` kemudian kirim token pada header `Authorization: Bearer <token>`).

---

## Lisensi

Proyek ini menggunakan lisensi MIT, mengikuti lisensi bawaan Laravel.
