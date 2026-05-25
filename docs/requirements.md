# PRD — Project Requirements Document

## 1. Overview

**GAWI (Gerakan Administrasi Wujudkan Integrasi)** adalah aplikasi berbasis web yang dirancang untuk mendigitalkan dan mengintegrasikan berbagai proses administratif di lingkungan **BPS Provinsi Lampung**. Aplikasi ini bertujuan untuk menggantikan proses manual yang selama ini dilakukan, sehingga meningkatkan efisiensi, transparansi, dan akurasi data dalam pengelolaan kegiatan operasional.

Masalah utama yang ingin diselesaikan:
- Proses pengajuan dan pengelolaan Perjalanan Dinas masih dilakukan secara manual atau semi-digital yang tidak terintegrasi.
- Pemesanan ruangan rapat dan akun Zoom belum terpusat, menyebabkan potensi bentrok jadwal.
- Dokumentasi panduan dan diskusi internal tersebar dan sulit dilacak.
- Tidak ada dashboard terpusat untuk monitoring seluruh kegiatan administratif.

Tujuan utama aplikasi adalah menyediakan platform terintegrasi bagi seluruh pegawai BPS Provinsi Lampung untuk mengelola modul-modul administratif dalam satu sistem yang terpadu.

Perubahan baseline terbaru:
- Booking Zoom standalone (`zoom_bookings`) tidak digunakan lagi; kebutuhan rapat online/hybrid dipusatkan di modul `Rapat`.
- Relasi pengguna pada modul Dokumentasi memakai natural key `users.email` (bukan `users.id`) untuk stabilitas data saat import/migrasi besar.
- Pengaturan Aplikasi backend menjadi source of truth identitas aplikasi di frontend, termasuk informasi yang tampil pada halaman login.

## 2. Requirements

Berikut adalah persyaratan tingkat tinggi untuk pengembangan sistem:

- **Aksesibilitas:** Aplikasi harus dapat diakses melalui Web Browser (desktop/laptop diutamakan untuk input data, mobile-friendly untuk viewing).
- **Pengguna:** Sistem mendukung multi-user dengan Role-Based Access Control (RBAC) menggunakan Spatie Permission.
- **Autentikasi:** Mendukung login konvensional (email + password) dan integrasi SSO BPS (Keycloak OAuth2).
- **Spesifisitas Data:** Setiap modul mencatat informasi mendetail seperti pegawai, satuan kerja, anggaran, dan dokumen pendukung.
- **Notifikasi:** Peringatan dan notifikasi ditampilkan secara visual di dashboard dan halaman terkait.
- **Integrasi Dokumen:** Mendukung generate dokumen Word/PDF dari template, upload, dan download file.
- **Import/Export:** Seluruh master data mendukung import dan export dalam format Excel.

## 3. Core Features

Fitur-fitur kunci yang harus ada dalam versi pertama (MVP):

### 3.1 Dashboard Utama
- Ringkasan statistik kegiatan (Perjalanan Dinas, Rapat).
- Panel kegiatan hari ini (Perjalanan Dinas aktif, Rapat hari ini).
- Chart visualisasi data penggunaan.

### 3.2 Modul Master Data
- **Pegawai:** CRUD, import/export Excel, lookup.
- **Satuan Kerja:** CRUD, import/export, kode unik.
- **Tim Kerja:** CRUD, import/export.
- **Mitra:** CRUD, import/export (pegawai non-BPS yang terlibat).
- **Pengguna (User):** CRUD, import/export, mapping ke pegawai via `email` = `email_bps`, role, dan satuan kerja.
- **Akun Zoom:** CRUD, import/export, manajemen lisensi Zoom.
- **POK (Program Output Kegiatan):** CRUD, import/export.
- **Rekening Bank:** CRUD, import/export, untuk keperluan pembayaran perjalanan dinas.
- **Jabatan Perjalanan Dinas:** CRUD, import/export, pengelolaan KPA, PPK PPIS, PPK Dukman, dan Bendahara per satker per tahun.
- **Ruangan Rapat:** CRUD, import/export, manajemen kapasitas dan fasilitas ruangan.

### 3.3 Modul Perjalanan Dinas
- **Permohonan Surat Tugas:**
  - Pengajuan permohonan oleh pegawai.
  - Alur approval (submit, approve, reject).
  - Sinkronisasi dua arah dengan Surat Tugas.
  - Manajemen pelaksana (pegawai dan mitra).
  - Import/Export Excel (khusus superadmin).
- **Surat Tugas:**
  - CRUD surat tugas.
  - Generate dokumen Word dari template.
  - Upload dan download PDF.
  - Penomoran otomatis.
  - Sinkronisasi field dengan Permohonan.
  - Import/Export Excel (khusus superadmin).
  - Template import mencakup: Output (Laporan/Sertifikat/Bahan Materi/Lainnya), Pelaksana Tugas (NIP, pisahkan koma), Kategori Pelaksana (mitra/organik), Pembebanan, Sumber Anggaran, Tahun Anggaran, Menimbang, Mengingat.
- **Pelaksana:** Manajemen daftar pelaksana per surat tugas.
- **Laporan Perjalanan:**
  - CRUD laporan.
  - Upload dan download laporan PDF.
  - Upload dan download kwitansi PDF.
  - Foto dokumentasi (maksimal 4 foto).
  - Status: draft, submit, approve, reject, finish.
- **Rincian Biaya:**
  - Input rincian biaya per pelaksana.
  - Generate PDF rincian biaya dengan format resmi.
  - Upload bukti pengeluaran.
- **Tindak Lanjut:** Pencatatan tindak lanjut dari laporan perjalanan.
- **Monitoring:**
  - Matriks perjalanan dinas.
  - Kalender perjalanan dinas.
- **Rekapitulasi:**
  - Rekap berdasarkan akun anggaran.
  - Rekap berdasarkan pegawai.
  - Export Excel dan download ZIP bukti.

### 3.4 Modul Rapat
- **Ruangan Rapat:** Pengelolaan data ruangan (kapasitas, lokasi, fasilitas).
- **Booking Rapat:**
  - Form pemesanan multi-langkah.
  - Jenis rapat: Online, Offline, Hybrid.
  - Pemilihan ruangan dan akun Zoom.
  - Penentuan petugas (PJ, pemimpin, notulis).
  - Kebutuhan konsumsi.
- **Approval Workflow:**
  - Alur persetujuan bertahap (Admin TI, Umum, Pimpinan).
  - Status: pending, approved, rejected, finished.
- **Dokumentasi Rapat:**
  - Upload dan download dokumen (undangan, notulensi, daftar hadir).
- **Monitoring:**
  - Kalender rapat bulanan dengan kode warna per jenis.
- **Rekapitulasi:**
  - Rekap per satuan kerja.
  - Rekap semua satuan kerja.
  - Export Excel.

### 3.5 Modul Zoom
- **Master Akun Zoom:**
  - CRUD akun Zoom/lisensi.
  - Digunakan sebagai referensi pada booking rapat online/hybrid.

### 3.6 Modul Dokumentasi
- **Panduan:**
  - CRUD panduan/SOP.
  - Upload, download, dan view file.
- **Diskusi:**
  - CRUD topik diskusi.
  - Reply/threaded discussion.
  - Voting pada diskusi.
  - Relasi user menggunakan `user_email -> users.email`.

### 3.7 Modul Pengaturan
- **Konfigurasi Aplikasi:** Pengaturan nama aplikasi, logo, dan parameter umum.
- **Role & Permission:**
  - Manajemen role dan permission (Spatie Permission).
  - Assignment role ke user.
- **Backup & Restore:**
  - Buat backup database.
  - Download backup file.
  - Restore dari backup.
  - Hapus backup.

### 3.8 Autentikasi & Profil
- Login dengan email dan password.
- Integrasi SSO BPS (Keycloak).
- Halaman login menampilkan informasi identitas aplikasi (nama, kepanjangan/tagline, deskripsi, versi) dari Pengaturan Aplikasi backend.
- Logout.
- Lihat dan update profil pegawai.

## 4. User Flow

### 4.1 Alur Perjalanan Dinas
1. **Login:** Pegawai masuk menggunakan email/password atau SSO BPS.
2. **Pengajuan Permohonan:** Pegawai membuat permohonan surat tugas baru, mengisi detail kegiatan, tujuan, anggaran, dan memilih pelaksana.
3. **Approval:** Admin/verifikator meninjau permohonan, lalu approve atau reject.
4. **Generate Surat Tugas:** Setelah disetujui, surat tugas dibuat (manual atau otomatis dari permohonan).
5. **Pelaksanaan:** Pegawai melaksanakan perjalanan dinas.
6. **Input Laporan:** Pegawai membuat laporan perjalanan, mengisi rincian biaya, upload bukti, dan foto dokumentasi.
7. **Verifikasi Laporan:** Admin memverifikasi laporan (approve/reject).
8. **Generate Kwitansi:** Setelah laporan disetujui, kwitansi dapat di-generate dan diunduh.
9. **Monitoring:** Admin dapat memantau seluruh perjalanan dinas melalui matriks dan kalender.

### 4.2 Alur Rapat
1. **Login:** Pegawai masuk ke sistem.
2. **Booking Rapat:** Pegawai mengisi form booking multi-langkah (informasi dasar, petugas & konsumsi, konfirmasi).
3. **Approval:** Booking melalui alur approval bertahap (Admin TI → Umum → Pimpinan).
4. **Pelaksanaan Rapat:** Rapat dilaksanakan sesuai jadwal.
5. **Upload Dokumen:** Notulis/upload dokumen rapat (notulensi, daftar hadir).
6. **Monitoring:** Admin memantau jadwal rapat melalui kalender.

### 4.3 Alur Zoom
1. **Kelola Master Akun Zoom:** Admin mengelola akun/lisensi Zoom.
2. **Penggunaan pada Rapat:** Saat booking rapat online/hybrid, operator TI memverifikasi ketersediaan akun Zoom.

## 5. Architecture

Berikut adalah gambaran arsitektur sistem dan aliran data secara teknis:

```mermaid
sequenceDiagram
    participant User as Pegawai (Browser)
    participant UI as Frontend (React + Vite)
    participant API as Backend API (Laravel)
    participant DB as Database (MySQL)
    participant SSO as SSO BPS (Keycloak)

    Note over User, SSO: Proses Pengajuan Perjalanan Dinas

    User->>UI: Login (Email/Password atau SSO)
    alt SSO Login
        UI->>API: Request SSO Redirect URL
        API-->>UI: Return auth_url
        UI->>SSO: Redirect to SSO
        SSO-->>UI: Callback with token
    else Normal Login
        UI->>API: POST /api/auth/login
        API->>DB: Validate credentials
        DB-->>API: User data
        API-->>UI: Return Sanctum token
    end

    User->>UI: Input Permohonan Surat Tugas
    UI->>API: POST /api/perjalanan-dinas/permohonan
    API->>DB: Validasi & Simpan Permohonan
    DB-->>API: Konfirmasi Sukses
    API-->>UI: Return status & data baru
    UI-->>User: Notifikasi "Permohonan Berhasil Diajukan"

    Note over User, DB: Proses Approval & Generate Surat Tugas

    User->>UI: Approve Permohonan
    UI->>API: POST /api/perjalanan-dinas/permohonan/{id}/approve
    API->>DB: Update status permohonan
    DB-->>API: Status terupdate
    API-->>UI: Return status sukses
    UI-->>User: Notifikasi "Permohonan Disetujui"
```

```mermaid
erDiagram
    users {
        int id PK
        string email PK
        string password_hash
        string satuan_kerja_kode FK
        boolean status
        datetime created_at
    }

    pegawais {
        int id PK
        string satuan_kerja_kode FK
        int tim_kerja_id FK
        string nip_baru
        string nama
        string email_bps
        string jabatan
        string golongan
        datetime created_at
    }

    satuan_kerjas {
        int id PK
        string kode UK
        string nama
        datetime created_at
    }

    tim_kerjas {
        int id PK
        string satuan_kerja_kode FK
        string nama
        datetime created_at
    }

    perjadin_permohonans {
        int id PK
        string satuan_kerja_kode FK
        string pembuat_nip_baru FK
        string judul
        string tujuan
        string anggaran
        string status
        date tanggal_mulai
        date tanggal_selesai
        datetime created_at
    }

    perjadin_surat_tugas {
        int id PK
        string satuan_kerja_kode FK
        int permohonan_id FK
        string nomor_surat
        string slug
        string judul
        string tujuan
        string status
        date tanggal_mulai
        date tanggal_selesai
        datetime created_at
    }

    perjadin_pelaksanas {
        int id PK
        int surat_tugas_id FK
        int pegawai_id FK
        int mitra_id FK
        string jabatan
        datetime created_at
    }

    perjadin_laporans {
        int id PK
        int surat_tugas_id FK
        string status
        string file_path
        string kwitansi_path
        datetime created_at
    }

    perjadin_rincian_biayas {
        int id PK
        int laporan_id FK
        int pelaksana_id FK
        string komponen
        string perhitungan
        decimal jumlah
        string bukti_file
        string status
        datetime created_at
    }

    rapat_rooms {
        int id PK
        string satuan_kerja_kode FK
        string nama
        string lokasi
        int kapasitas
        string fasilitas
        boolean tersedia
        datetime created_at
    }

    rapat_bookings {
        int id PK
        string satuan_kerja_kode FK
        int rapat_room_id FK
        int zoom_account_id FK
        string nama_kegiatan
        string jenis_rapat
        date tanggal
        time waktu_mulai
        time waktu_selesai
        string status
        datetime created_at
    }

    rapat_approvals {
        int id PK
        int booking_id FK
        string role
        string status
        string catatan
        datetime created_at
    }

    zoom_accounts {
        int id PK
        string satuan_kerja_kode FK
        string email
        string nama
        string license_type
        boolean tersedia
        datetime created_at
    }


    panduans {
        int id PK
        string judul
        string deskripsi
        string file_path
        datetime created_at
    }

    diskusis {
        int id PK
        string judul
        string konten
        string user_email FK
        int votes
        datetime created_at
    }

    users }o--|| pegawais : "linked via email = email_bps"
    pegawais }o--|| satuan_kerjas : "belongs to via kode"
    pegawais }o--|| tim_kerjas : "belongs to"
    tim_kerjas }o--|| satuan_kerjas : "belongs to via kode"
    perjadin_permohonans }o--|| satuan_kerjas : "belongs to via kode"
    perjadin_permohonans }o--|| pegawais : "created by via nip_baru"
    perjadin_surat_tugas }o--|| perjadin_permohonans : "generated from"
    perjadin_surat_tugas }o--|| satuan_kerjas : "belongs to via kode"
    perjadin_surat_tugas ||--o{ perjadin_pelaksanas : "has many"
    perjadin_pelaksanas }o--|| pegawais : "can be"
    perjadin_pelaksanas }o--|| mitras : "or"
    perjadin_surat_tugas ||--|| perjadin_laporans : "has one"
    perjadin_laporans ||--o{ perjadin_rincian_biayas : "has many"
    rapat_bookings }o--|| satuan_kerjas : "belongs to via kode"
    rapat_bookings }o--|| rapat_rooms : "uses"
    rapat_bookings }o--|| zoom_accounts : "uses"
    rapat_bookings ||--o{ rapat_approvals : "has many"
    zoom_accounts }o--|| satuan_kerjas : "belongs to via kode"
    rapat_rooms }o--|| satuan_kerjas : "belongs to via kode"
```

| Tabel | Deskripsi |
|-------|-----------|
| **users** | Data pengguna sistem. Relasi ke `pegawais` via `users.email` = `pegawais.email_bps`. Memiliki `satuan_kerja_kode` (nullable). |
| **pegawais** | Data pegawai BPS (NIP, nama, jabatan, golongan). Menggunakan `satuan_kerja_kode` sebagai FK natural key. |
| **satuan_kerjas** | Data satuan kerja/organisasi dengan `kode` unik sebagai natural key. |
| **tim_kerjas** | Data tim kerja di bawah satuan kerja. |
| **mitras** | Data mitra/pegawai non-BPS yang dapat menjadi pelaksana. |
| **perjadin_permohonans** | Permohonan surat tugas perjalanan dinas. Menggunakan `satuan_kerja_kode`. |
| **perjadin_surat_tugas** | Surat tugas yang dihasilkan dari permohonan. Menggunakan `satuan_kerja_kode`. |
| **perjadin_pelaksanas** | Daftar pelaksana per surat tugas. |
| **perjadin_laporans** | Laporan perjalanan dinas. |
| **perjadin_rincian_biayas** | Rincian biaya per pelaksana dalam laporan. |
| **rapat_rooms** | Data ruangan rapat. Menggunakan `satuan_kerja_kode`. |
| **rapat_bookings** | Booking/pemesanan rapat. Menggunakan `satuan_kerja_kode`. |
| **rapat_approvals** | Approval workflow untuk booking rapat. |
| **rapat_documents** | Dokumen terkait rapat (undangan, notulensi, daftar hadir). |
| **zoom_accounts** | Data akun Zoom Meeting. Menggunakan `satuan_kerja_kode`. |
| **panduans** | Dokumen panduan/SOP. |
| **diskusis** | Topik diskusi internal (relasi user via `user_email`). |
| **diskusi_votes** | Voting pada diskusi (relasi user via `user_email`). |
| **app_settings** | Pengaturan konfigurasi aplikasi. |
| **roles & permissions** | Role dan permission (Spatie). |
| **bank_accounts** | Rekening bank pegawai. Menggunakan `satuan_kerja_kode`. |
| **poks** | Data Program Output Kegiatan. Menggunakan `satuan_kerja_kode`. |
| **perjadin_jabatans** | Jabatan keuangan (KPA, PPK, Bendahara) per satker. Menggunakan `satuan_kerja_kode`. |

**Catatan Arsitektur:**
- Seluruh tabel master data menggunakan `satuan_kerja_kode` (natural key) sebagai pengganti `satuan_kerja_id` (surrogate key).
- `users` table tidak memiliki kolom `pegawai_id` atau `pegawai_nip_baru`. Relasi ke pegawai dilakukan via `users.email` = `pegawais.email_bps`.

## 6. Design & Technical Constraints

Bagian ini mengatur batasan teknis dan panduan desain yang harus dipatuhi:

### 6.1 Technology Stack

| Layer | Teknologi |
|-------|-----------|
| **Backend** | Laravel 12 (PHP 8.2+) |
| **Frontend** | React 19 + Vite 7 |
| **Database** | MySQL/MariaDB |
| **Autentikasi** | Laravel Sanctum + SSO BPS (Keycloak) |
| **Authorization** | Spatie Laravel Permission |
| **Styling** | Tailwind CSS v4 |
| **Charts** | ApexCharts |
| **Icons** | Lucide React |
| **Rich Text** | Lexical + Slate |
| **Export/Import** | Maatwebsite Excel |
| **PDF Generation** | mPDF |
| **Word Generation** | OpenTBS |
| **HTTP Client** | Axios |
| **Routing** | React Router DOM v7 |

### 6.2 Typography Rules

Sistem antarmuka (UI) wajib menggunakan konfigurasi font sebagai berikut:
- **Primary Font:** `Inter` (dimuat melalui CDN)
- **Icons:** `Material Symbols` (dimuat melalui CDN)
- **Sans:** `Geist Mono, ui-monospace, monospace`
- **Serif:** `serif`
- **Mono:** `JetBrains Mono, monospace`

### 6.3 Theme

- Dipaksakan menggunakan tema **Light Mode** secara global.
- Tailwind CSS dikonfigurasi untuk mendukung varian `dark` dengan kelas `.dark` jika diperlukan di masa depan.

### 6.4 API Conventions

- Seluruh API berada di bawah prefix `/api`.
- Autentikasi menggunakan Laravel Sanctum (Bearer token di header `Authorization`).
- Response format: JSON standar Laravel.
- Import/export tersedia untuk seluruh master data.

### 6.5 Security

- Password di-hash menggunakan bcrypt.
- SSL verification wajib aktif di production.
- Di environment local, SSL verification dapat dinonaktifkan untuk SSO.
- File upload divalidasi berdasarkan tipe dan ukuran.
- Akses API berdasarkan role dan permission.

### 6.6 File Naming Conventions

| Dokumen | Format Nama File |
|---------|-----------------|
| Surat Tugas PDF | `Surat_Tugas_{nomor_surat}.pdf` |
| Laporan PDF | `Laporan_{nomor_surat}.pdf` |
| Kwitansi PDF | `Kwitansi_{nomor_surat}.pdf` |
| Rincian Biaya | `Rincian_Biaya_{nomor_surat}.{ekstensi}` |

## 7. Roles & Permissions

Sistem menggunakan Role-Based Access Control (RBAC) dengan Spatie Permission.

### 7.1 Role Categories

| Kategori | Roles |
|----------|-------|
| **General** | `general-superadmin` |
| **Perjalanan Dinas** | `perjadin-superadmin`, `perjadin-admin` |
| **Rapat** | `rapat-superadmin`, `rapat-admin`, `rapat-kepala`, `rapat-supervisor`, `rapat-umum`, `rapat-operator` |
| **Zoom** | `zoom-superadmin`, `zoom-admin` |
| **Dokumentasi** | `dokumentasi-superadmin`, `dokumentasi-admin` |

### 7.2 Permission Rules

- **Superadmin** (general): Akses penuh ke seluruh modul.
- **Module Superadmin**: Akses penuh ke modul terkait.
- **Module Admin**: CRUD pada modul terkait, terbatas pada satuan kerja sendiri.
- **User biasa**: Hanya dapat membuat permohonan/booking untuk diri sendiri.
- **Approval roles**: Hanya dapat approve/reject sesuai tahapannya.
