# GAWI — Gerakan Administrasi Wujudkan Integrasi (`v1.16.1`)

Aplikasi terintegrasi untuk mengelola berbagai modul administratif di lingkungan **BPS Provinsi Lampung**, termasuk Perjalanan Dinas, Rapat, Aktivitas Pegawai, Notifikasi Keuangan, Arsip, dan layanan administratif lainnya.

## Struktur Proyek

```
gawi-app/
├── backend/          # Laravel API (PHP 8.2+)
├── frontend/         # React + Vite (JavaScript)
├── uploader/         # Python FastAPI File Storage Microservice (cPanel /storage)
├── docs/             # Documentation
│   ├── standards/    # Standar penulisan kode (aturan 100-300 baris, komentar)
│   ├── templates/    # Template modular halaman, modal, tabel, service & controller
│   ├── requirements.md  # Product requirements document
│   └── design.md     # Technical design document
├── run.sh            # Run all services (backend, frontend, optional queue)
└── README.md         # File ini
```

## Standar Pengembangan & Kaidah Refactoring

Untuk menjaga kualitas, kerapian arsitektur, dan kemudahan pemeliharaan aplikasi jangka panjang, **seluruh pengembang dan AI Assistant wajib merujuk dan mematuhi panduan sebelum mulai menulis/mengubah kode**:

- **Batas Baris Kode (100 - 300 Baris):** Setiap file non-bawaan sistem (*custom code*) dibatasi maksimal 100–300 baris kode melalui modularisasi (komponen terpisah, custom hooks, dan service layer).
- **Caching Frontend (TanStack Query):** Data master dan data bervolume besar wajib di-cache di client menggunakan TanStack Query (`useQuery`) untuk mengurangi beban server dan memastikan UI instan.
- **Optimasi Query Backend (Laravel):** Seluruh query wajib efisien (bebas N+1 dengan *eager loading* terarah, seleksi kolom spesifik, chunking data masal, dan indeks database).
- **Transaksi Database & Keamanan:** Operasi multi-tabel wajib dibungkus `DB::transaction()`, Form Request validation mandatori, validasi ketat unggah berkas, enkripsi payload data sensitif, dan **RBAC Role Terpusat** (dilarang hardcode array role — gunakan `frontend/src/constants/roles.js` & `backend/config/roles.php` + `App\Support\RoleGroups`).
- **Konvensi Penamaan & Respon Seragam:** Standar penamaan terpadu (PascalCase/camelCase) dan format response API JSON seragam (`{ status, message, data, errors }`).
- **Standar Bahasa Komentar & Pesan Error:** Komentar kode dan pesan error/validasi wajib menggunakan **Bahasa Indonesia** yang komunikatif (istilah teknis Bahasa Inggris diizinkan jika ambigu saat diterjemahkan).
- **Kaidah Refactoring Resmi (Refactoring Guru):** Menerapkan 6 kelompok teknik refactoring (*Composing Methods*, *Moving Features between Objects*, *Organizing Data*, *Simplifying Conditional Expressions / Guard Clauses*, *Simplifying Method Calls*, *Dealing with Generalization*).
- **Standar UI:** Seluruh Modal wajib menggunakan animasi gerak bawah-ke-tengah (`animate-modal-slide-up`) dan seluruh tombol aksi wajib berikon (`leftIcon`/`rightIcon`).
- **Panduan Standar Lengkap:** Rujukan utama tersedia di [docs/standards/CODING_STANDARDS.md](file:///c:/Users/mreko/Workspaces/BPS/main-apps/gawi-app/docs/standards/CODING_STANDARDS.md).
- **Template Siap Pakai:** Template standar pembuatan Halaman, Modal, Tabel, Button, Service, dan Controller tersedia di [docs/templates/README.md](file:///c:/Users/mreko/Workspaces/BPS/main-apps/gawi-app/docs/templates/README.md).
- **Instruksi Agen AI:** Tersedia di `.cursorrules` dan `AGENTS.md` pada root repositori.

## Modul Utama

| Modul | Deskripsi |
|-------|-----------|
| **Dashboard** | Ringkasan statistik, chart, highlight kegiatan hari ini, dan popup informasi/pengumuman |
| **Master Data** | Pegawai (REST API Data Pegawai BPS Keycloak + foto profil), Satuan Kerja, Tim Kerja, Mitra (pindah ke Stakeholder), Stakeholder (import Excel template), Pengguna (bulk role), Zoom Account, POK, Rekening Bank, Jabatan Perjadin, Ruangan Rapat, Informasi — dengan RBAC 3-tingkat (Admin, Operator Keuangan per satker, Operator read-only) |
| **Perjalanan Dinas** | Permohonan (pelaksana Organik/Mitra/Stakeholder), Surat Tugas (pelaksana Organik/Mitra/Stakeholder, font `public/fonts`), Laporan (internal & publik ber-PIN 6 digit, template uraian kegiatan, foto maks. 500 KB, PDF Arial asli), Rincian Biaya (modal terpadu Input SPD & Generate PDF, opsi DPR manual, Uang Representatif), Monitoring, Rekapitulasi |
| **Aktivitas Pegawai** | Rekap lintas modul (Perjalanan Dinas, Penugasan, Rapat, kegiatan manual), statistik pill tabs (Ada/Tanpa Aktivitas), Export Excel, halaman publik QR Code bertema server (Scan QRCode, Pilih Bulan, Tentang Aktivitas `v0.1.0`), dan Download QR (PDF/PNG) |
| **Rapat** | Booking ruangan satu halaman (multi-hari, multi-ruangan maks. 2 ruang/satker, peserta Organik/Stakeholder/Mitra + simpan cepat ke Master), Approval workflow (Operator TI/Umum, Admin, Superadmin + hak hapus booking ter-approve), Dokumentasi, Tindak Lanjut, Statistik (tab Selesai & Belum Selesai), Kalender, Rekapitulasi |
| **BMN** | Data master (barang, ruangan, rekanan), monitoring per barang/orang/ruangan, pengajuan dan tindak lanjut perbaikan/peminjaman/penyerahan, BAST PDF, penghapusan dan SK kolektif, serta DBR dengan QR pintu yang terbuka tanpa login |
| **Keuangan** | Notifikasi Keuangan WhatsApp via Sadewa (kategori/template dinamis, individu/kolektif, rekap bulanan impor) |
| **Arsip** | Pengelolaan arsip dokumen (Surat Masuk, Surat Keluar, Sertifikat, Penghargaan, Laporan, Nota Dinas, Memo, SOP, Koperasi, DWP, FP BOS), Monitoring sebaran arsip |
| **Dokumentasi** | Panduan/SOP, Diskusi internal dengan voting, Log Perubahan |
| **Pengaturan** | Konfigurasi aplikasi, Pengaturan Tema, Role & Permission, Backup & Restore ZIP (maks. 32 MB terintegrasi Uploader API per satker) |

## Teknologi

| Layer | Teknologi |
|-------|-----------|
| **Backend** | Laravel 12, PHP 8.2+, MySQL |
| **Frontend** | React 19, Vite 7, Tailwind CSS v4 |
| **Autentikasi** | Laravel Sanctum + SSO BPS (Keycloak) |
| **Authorization** | Spatie Laravel Permission (RBAC) |

## Arsitektur Data

- **Natural Keys**: Seluruh tabel master data menggunakan `satuan_kerja_kode` (bukan `satuan_kerja_id`) sebagai foreign key ke `satuan_kerjas.kode`.
- **User-Pegawai Relation**: `users` table tidak memiliki `pegawai_id`. Relasi ke pegawai dilakukan via `users.email` = `pegawais.email_bps`.
- **Pelaksana & Identitas**: Modul Perjalanan Dinas menggunakan `nip_nik` tunggal dengan pembeda `tipe_pelaksana` (Organik/Mitra) untuk menyederhanakan struktur data dan integrasi.
- **Snapshot Histori**: Data `jabatan`, `pangkat_golongan`, dan `satuan_kerja_kode` disimpan sebagai snapshot pada tabel pelaksana saat penugasan dibuat untuk menjaga histori data meskipun pegawai mengalami mutasi atau kenaikan pangkat.
- **Dokumentasi Relation Key**: `panduans.user_email`, `diskusis.user_email`, dan `diskusi_votes.user_email` mereferensikan `users.email` (bukan `users.id`).
- **Import/Export**: Seluruh master data dan modul utama (Permohonan, Surat Tugas) mendukung import/export Excel. Import Permohonan dan Surat Tugas hanya dapat dilakukan oleh superadmin.

## Perubahan Terbaru (`v1.13.0` — 26 November 2026)

- **Standarisasi Summary Pill Tabs Lintas 18 Halaman & 15 Controller Backend (v1.13.0)**: Komponen reusable `SummaryPillTabs.jsx` diterapkan secara seragam pada seluruh 14 submenu **Master → Data** (Satuan Kerja, Tim Kerja, POK, Pegawai, Mitra, Stakeholder, Ruangan, Akun Zoom, Akun Bank, Jabatan Perjadin, Pengguna, Configs, Roles, Permissions), **Informasi**, **Backup & Restore**, **Panduan**, dan **Diskusi**, lengkap dengan agregasi `summary` SQL di backend serta dituangkan dalam `CODING_STANDARDS.md` dan `docs/templates/`.
- **Sinkronisasi Pegawai Wawai (Client-Side & Upload/Paste JSON) & Avatar Profil 3-Tier (v1.13.0)**: Modal `SyncPegawaiModal.jsx` mendukung pengambilan langsung dari browser dan *Upload/Paste JSON Wawai* (solusi server terkena DNS Sinkhole); avatar profil di `Header.jsx` dan `ProfilAkunSection.jsx` memprioritaskan `foto_url` HTTPS langsung sebelum proxy dan inisial default.
- **Perbaikan Sidebar Superadmin, Statistik Rapat, & Periode Detail Aktivitas (v1.13.0)**: Memperbaiki guard `hideAllMasters` di `Sidebar.jsx` agar akun `superadmin`/`admin` yang merangkap role operator tetap melihat seluruh menu Master Data; menggabungkan kolom Tanggal ke bawah Kegiatan serta menambah kolom Penanggung Jawab pada tabel Statistik Rapat; menyamakan periode default modal detail Aktivitas menjadi tanggal 1 s/d hari ini.

### Sebelumnya (`v1.12.0` — 26 November 2026)

- **Aktivitas Pegawai: Statistik Pill Tabs, Label Penugasan, Export Excel, & Download QR PDF/PNG (v1.12.0)**: Penambahan baris pill statistik & filter cepat (`Semua`, `Ada Aktivitas`, `Tanpa Aktivitas`, `Perjalanan Dinas`, `Penugasan`, `Rapat`, `Kegiatan`), perubahan label surat tugas tanpa pembebanan menjadi `Penugasan`, Export Excel mengikuti filter aktif, serta penggantian `Cetak QR` menjadi `Download QR` (PDF A4 multi-halaman & PNG resolusi tinggi).
- **Booking & Statistik Rapat v2 (v1.12.0)**: Formulir Tambah/Edit Booking Rapat diubah dari wizard 4 langkah menjadi formulir satu halaman terstruktur (`BookingFormSinglePage`), perbaikan filter bulan/tahun Cek Ketersediaan, dukungan peserta 3 kategori (`Organik`, `Stakeholder`, `Mitra`) dengan input manual + opsi simpan cepat ke Master Data, serta tab `Daftar Rapat (Selesai)` dan `Daftar Rapat (Belum Selesai)` pada Statistik Rapat.
- **Penyempurnaan Master Data & Foto Profil Pegawai (v1.12.0)**: Filter otomatis data aktif untuk role operator pada Pegawai/Mitra/Stakeholder, hak tambah/edit/hapus milik sendiri (`created_by`) bagi operator pada Mitra & Stakeholder, fitur pindah data Mitra ke Stakeholder, pencarian pegawai eksternal via API Keycloak BPS + satker luar Lampung, proxy foto profil pegawai dari Wawai, serta penyembunyian email non-BPS pada tabel Pegawai.
- **Perjalanan Dinas, Rincian Biaya DPR, & Font Surat Tugas (v1.12.0)**: Opsi checkbox `Masuk DPR` (khusus admin/operator) pada item Transport & E-Toll di Rincian Biaya, pemindahan font Surat Tugas ke `backend/public/fonts/` dengan fallback aman, pembersihan tombol redundan pada Detail Surat Tugas & Detail Laporan, perbaikan pemisah koma pada detail Matriks, serta penambahan `*.zip` ke `.gitignore` seluruh repositori.

### Sebelumnya (`v1.11.0` — 25 November 2026)

- **Konfigurasi Role Terpusat (Centralized RBAC) (v1.11.0)**: Seluruh hak akses role di frontend (72 file) dan backend (24 file) dimigrasikan 100% ke `frontend/src/constants/roles.js` dan `backend/config/roles.php` + `App\Support\RoleGroups` tanpa hardcoded role tersisa, serta ditetapkan di `CODING_STANDARDS.md`.
- **Aktivitas Pegawai & Halaman Publik QR Code (v1.11.0)**: Daftar aktivitas lintas modul (perjalanan dinas, rapat, kegiatan manual) dengan pencarian *debounce*, filter satuan kerja (`SearchableSelect`), rentang tanggal, halaman publik QR mobile-first, direktori pegawai, cetak QR massal/terpilih, dan Feature Test.
- **Laporan Publik Perjalanan Dinas v2 (v1.11.0)**: Tautan publik khusus dengan input PIN 6 kotak OTP, masa berlaku, banner catatan penolakan, sticky menubar (auto-save + tombol Keluar), alur 5 langkah (termasuk unggah PDF TTD/e-TTD), dan penyelarasan opsi Jenis Biaya sesuai `perjadin-operator`.
- **Keuangan → Notifikasi (v1.11.0)**: Kategori dan template dinamis, pengiriman WhatsApp individu atau kolektif yang dipicu operator lewat Sadewa dari browser, serta rekap bulanan dari data impor.
- **Backup & Restore Berkas Storage (v1.11.0)**: Arsip cadangan `.zip` kini mencakup berkas lampiran di `storage/app/public`.
- **Standarisasi Coding, TanStack Query, & Animasi Tema (v1.11.0)**: Modularisasi file `<300` baris, adopsi TanStack Query lintas modul, perbaikan render HTML pada Informasi, dan pilihan animasi pemuatan halaman (spinner, titik, bar, dadu) per browser.

Rincian lengkap setiap versi tersedia di [Changelog](CHANGELOG.md).

- **Modernisasi Integrasi Login SSO BPS (Keycloak OIDC) (v1.9.6)**: Migrasi alur autentikasi SSO ke standar OpenID Connect murni berbasis Laravel HTTP client tanpa dependensi wrapper usang. Mendukung konfigurasi dinamis via `.env` (`KEYCLOAK_URL`, `REALM`, `CLIENT_ID`, `CLIENT_SECRET`, `REDIRECT_URI`), validasi CSRF state ganda (session & cache store), resolusi pencocokan akun multi-level (email, username, NIP), dan penanganan error komunikatif pada halaman login.
- **Identitas Khusus Admin pada Diskusi ("Mimin") & Hak Edit/Hapus Booking Draft bagi Pembuat (v1.9.5)**: Pada menu Pusat Informasi &rarr; Diskusi, pengguna dengan peran Admin atau Superadmin otomatis memiliki nama samaran resmi "Mimin" pada kotak balasan cepat, modal balasan, serta daftar tanggapan. Pada tabel Booking Rapat dan halaman detail, pembuat booking yang sah kini memiliki tombol aksi Edit dan Hapus saat status booking masih berstatus Draf. Menyelesaikan galat *Array to string conversion* pada model Diskusi saat memproses pengguna non-admin.
- **Pencegahan Pemotongan Koma pada Daftar Pejabat & Pemformatan Rich Text Laporan (v1.9.4)**: Menggantikan pemecahan string berbasis tanda koma dengan fungsi `parseDaftarPejabat` berbasis JSON/baris baru sehingga nama pejabat dengan gelar dan jabatan (seperti `Mujiono, S. Kom, Kepala Pusat Layanan Terpadu`) tetap utuh dalam satu nomor urut pada PDF (mPDF), Word (OpenTBS), dan antarmuka web. Memperbaiki render HTML agenda/ringkasan kegiatan agar tag HTML terformat rapi dan tidak muncul mentah di halaman review detail maupun dokumen cetak PDF.
- **Hak Edit Laporan Draft untuk Admin/Superadmin & Pratinjau Surat Tugas E-TTD (v1.9.4)**: Menampilkan tombol edit pada laporan perjalanan dinas berstatus Draft dan Reject untuk peran Superadmin dan Admin. Menyempurnakan alur pratinjau surat tugas dengan menampilkan berkas E-TTD jika sudah diunggah atau fallback ke draf dokumen jika belum, serta memindahkan endpoint download ke rute publik untuk meniadakan galat `Unauthenticated` pada tab baru browser.
- **Format Rich Text pada Ringkasan Notulensi & Tindak Lanjut Rapat (v1.9.3)**: Formulir Ringkasan Notulensi dan Uraian Tindak Lanjut pada modul Booking Rapat (`BookingSubmit.jsx` & `TindakLanjut.jsx`) kini menggunakan `RichTextEditor` berbasis Slate dengan serializer/deserializer HTML yang lengkap (tebal, miring, garis bawah, list poin/angka, dan perataan teks). Tampilan pada tabel dan detail booking (`BookingDetail.jsx`) dirender menggunakan `RichTextContent` dengan tipografi otomatis yang rapi dan responsif.
- **Filter Segmentasi Status & Summary Metrik pada Rapat Booking (v1.9.3)**: Endpoint `GET /rapat/bookings` menyertakan metrik `summary` per kategori status yang responsif terhadap filter aktif. Halaman `Booking.jsx` dilengkapi Segmented Status Tabs / Filter Pills interaktif dengan badge count yang selaras dengan modul Permohonan & Laporan.
- **Standarisasi Error Handling & Perbaikan Unduh Berkas / Rute API PDF (v1.9.2)**: Modul `errorHandler.js` dengan kamus Bahasa Indonesia resmi untuk menerjemahkan validasi teknis dan kode status HTTP. Optimalisasi response inline pada unduhan laporan serta pemindahan rute generate-pdf ke `routes/api.php` agar pemrosesan token autentikasi berjalan sempurna.
- **Pengaturan Tema Global Terpusat & Sinkronisasi Server (v1.9.1)**: Konfigurasi tema aplikasi bawaan kini tersimpan di tabel database `configs` (kunci `APP_THEME`) dan disinkronkan otomatis ke seluruh pengguna saat mengakses aplikasi. Halaman `/pengaturan/tema` dilengkapi opsi "Simpan Tema Global" dan "Reset Default" yang diproteksi otorisasi Superadmin.
- **Penyempurnaan Unduh Berkas ZIP & Pencarian Dokumen Rapat (v1.9.1)**: Controller `RapatBookingController` mendukung multi-jalur deteksi file fisik di storage server, penanganan ZIP kosong dengan respon JSON 404, dan perbaikan query `findBookingByIdOrSlug`. Halaman Monitoring menyederhanakan kolom aksi dengan tombol Detail & Unduh Dokumen (ZIP) serta penanganan error response Blob yang informatif.
- **Sinkronisasi Checklist Kehadiran Pelaksana & Perlindungan Draft Laporan (v1.9.1)**: Mengeliminasi pemanggilan API per-klik checkbox kehadiran pelaksana pada formulir laporan perjalanan dinas (`LaporanCreate.jsx`). Perubahan kehadiran disimpan serentak saat navigasi step/submit dengan penonaktifan tombol navigasi selama proses penyimpanan draft.
- **Standarisasi Filter Tahun Rapat (v1.9.1)**: Halaman Booking Rapat dan Tindak Lanjut Rapat beralih menggunakan hook terpadu `useFilterTahunOptions()` secara konsisten.
- **Sistem Tema & Kustomisasi UI (v1.9.0)**: Context tema (`ThemeContext.jsx`) dengan 8 palet warna pilihan (Oranye GAWI, Biru Samudera, Hijau Zamrud, Indigo Modern, Ungu Royal, Teal Pesisir, Mawar Anggun, Sian Segar) serta Dark Mode / Light Mode toggle. Halaman `/pengaturan/tema` baru berlayout full-width (`w-full`) dengan pratinjau langsung dan penyimpanan lokal (menu dan akses dibatasi khusus untuk pengguna ber-role `*-superadmin`).
- **Indikator Pemuatan Halaman Global (v1.9.0)**: Indikator loading (`PageLoading`) berstandar modern menggunakan React Portal ke `document.body` dengan layer `z-[99999]`, backdrop blur halus (`backdrop-blur-xs`), background overlay menutup 100% viewport hingga footer, dan animasi 3 titik (biru, hijau, oranye) yang memblokir interaksi klik menu lain saat transisi halaman.
- **Pencarian Cepat Global (Ctrl+K) (v1.9.0)**: Fitur QuickSearch shortcut modal di header untuk navigasi instan ke aksi formulir (buat permohonan, buat surat tugas, booking rapat), master data, arsip, dokumentasi, dan pengaturan sesuai peran pengguna.
- **Standarisasi PageHeader & ActionDropdown (v1.9.0)**: Komponen header halaman seragam di seluruh modul dengan judul, subjudul, ikon, badge, dan breadcrumb, serta dropdown aksi tabel yang konsisten.
- **Renaming Dokumen menjadi Arsip & Dynamic Heatmap (v1.9.0)**: Menu Dokumen pada sidebar diubah menjadi Arsip (ikon archive). Skala warna heatmap peta sebaran arsip dan legenda pada halaman Monitoring kini dinamis mengikuti tema aktif pengguna (8 varian) dengan dukungan dark mode.
- **Burger Toggle Icon Dinamis (v1.9.0)**: Tombol burger menampilkan ikon `<` saat sidebar terbuka dan `>` saat sidebar tertutup (desktop maupun mobile).
- **Pembersihan Data Mock / Nilai Default (v1.9.0)**: Seluruh data dummy pada Dashboard, Panduan, Diskusi, dan Log Perubahan dihapus sehingga 100% membaca data murni dari database dengan clean empty state.
- **Dukungan Rapat Multi-Hari & Auto Status Selesai (v1.9.0)**: Penambahan atribut `tanggal_selesai` pada booking rapat, validasi rentang tanggal, deteksi tumpang-tindih multi-hari pada ketersediaan ruangan dan kalender. Status booking otomatis beralih ke `selesai` jika seluruh tindak lanjut tuntas.
- **Pengelolaan Foto Dokumentasi Laporan (v1.9.0)**: Fleksibilitas unggah hingga 4 foto per laporan dengan caption individual, pembaruan sebagian data foto (`fotos_meta`), dan integrasi pengajuan laporan publik.
- **Fitur Informasi — Menu Master & Dashboard Popup (v1.8.0)**: Menu Informasi baru di section MASTER untuk mengelola pemberitahuan/pengumuman. Data berupa judul, kategori, isi berita (richtext), cloud tags, pembuat, durasi tayang (dari/sampai kapan), dan status tampil. Informasi aktif (published + is_tampil + dalam rentang durasi) ditampilkan sebagai popup carousel di Dashboard setiap kali user mengunjungi halaman.
- **Sistem Role & Approval Informasi (v1.8.0)**: 3 role baru `informasi-superadmin`, `informasi-admin`, `informasi-operator`. Operator bisa membuat berita dan mengajukan persetujuan (draft → pending). Admin/Superadmin bisa menyetujui, menolak (dengan alasan wajib), dan mempublikasikan. Status flow: draft → pending → approved/rejected → published → archived. UI adaptif: operator lihat tombol Submit, admin lihat tombol Approve/Reject/Publish.
- **Fix Menu Tindak Lanjut Rapat Data Tidak Muncul (v1.7.1)**: Perbaiki root cause data kosong padahal DB ada: (1) useDataTable unwrapper double-wrapped API `{status:success, data: paginator_object}`; (2) visibilitas diatur ulang agar semua pegawai BPS & role `rapat-*` bisa lihat SEMUA tindak lanjut (READ-ONLY), HANYA PIC yang nip_baru cocok bisa edit progres; (3) filter `has()` → `filled()` agar pilihan "Semua" (string kosong) tidak hasilkan 0 rows.
- **Rename Kolom PIC → pic_nip_baru + Backward Compat (v1.7.1)**: Tabel `rapat_tindak_lanjut.penanggung_jawab_nip_baru` diganti menjadi `pic_nip_baru` sesuai perubahan DB user. Model & Controller memiliki accessor alias nama kolom lama agar payload lama tidak error. Nama PIC di FE fallback 3 level.
- **Rule Icon Upload Peserta Booking Rapat Disesuaikan (v1.7.1)**: Ikon Upload Peserta di list booking HANYA muncul JIKA (1) user nip login == `pembuat_booking_nip_baru` ATAU `notulis_nip_baru` booking (role admin/superadmin rapat TIDAK lagi bisa upload peserta); DAN (2) jumlah peserta pada tabel peserta BENAR-BENAR NOL (hitung dari row relasi real, bukan kolom cache).
- **Fix Teks Konfirmasi Submit Dokumen Rapat (v1.7.1)**: Tombol konfirmasi Submit Dokumen tadinya bertuliskan "Ya, Hapus!" (default alert hapus) → diganti menjadi "Ya, Submit!" agar sesuai aksi.
- **Fix FE TindakLanjut Missing Import Input + checkRole Arg (v1.7.1)**: Tambah `import Input` pada modal form tambah progres (sebelumnya crash). Signature `checkRole(user, roles)` benar (bukan cuma roles) → admin rapat tidak difilter satuan kerja otomatis.

- **4-Step Booking Rapat Redesign (v1.7.0)**: Form Tambah/Edit Booking dipecah menjadi 4 langkah (Step1 Umum: layout 9:3, jumlah_peserta otomatis count dari tabel Step2; Step2 Petugas & Peserta: 3 SearchableSelect nama pegawai, tabel peserta CRUD, Import CSV, Download Template CSV; Step3 Konsumsi: checkbox + jumlah conditional + catatan; Step4 Review & Submit).
- **Standarisasi Header Tombol Back (←) (v1.7.0)**: Arrow Left ditambahkan pada 4 halaman Rapat: BookingDetail, BookingSubmit, BookingCreate, dan BookingEdit (pattern Button `rounded-full w-10 h-10 p-2` outline + icon lucide size 20, onClick kembali ke list booking).
- **Step 1 UX: Bulan Nama & Menit Kelipatan 15 (v1.7.0)**: Dropdown Bulan Cek Ketersediaan menampilkan nama bulan (Januari–Desember). Field Waktu Mulai/Selesai `step="900"` — picker menit hanya 00 / 15 / 30 / 45.
- **BookingSubmit Draft vs Submit Beda Warna (v1.7.0)**: Button `Simpan Sebagai Draft` outline abu, `Submit Dokumen Rapat` solid oranye (`!bg-orange-600 !text-white !border-orange-700`). Endpoint backend `POST /api/rapat/bookings/{id}/save-draft` tersedia.
- **Role Admin Rapat Full Access (v1.7.0)**: `rapat-superadmin` & `rapat-admin` bisa CRUD semua booking, submit dokumen siapa pun, ubah filter Satker. List booking icon Upload Peserta hanya muncul untuk admin/pembuat saat peserta kosong.
- **Sidebar Monitoring Group (v1.7.0)**: Rapat Monitoring menjadi group expandable di bawah Tindak Lanjut: Kalender → Statistik → Rekapitulasi. Route `/rapat/monitoring/*` dengan backward compat.
- **BookingDetail Panel Approval ke Sidebar (v1.7.0)**: Status Approval pindah dari tengah ke sidebar kanan bawah dalam format compact list (bukan tabel). Panel ringkasan sidebar samping tombol Edit/Hapus + CTA Submit Dokumen oranye.
- **Permohonan 3 Lokasi = 3 Surat Tugas (v1.7.0)**: Composite key grouping (block_index | tgl_berangkat | tgl_pulang | lokasi_tujuan) di backend `PermohonanSuratTugasController` + frontend `pelaksanaUtils`. Fix `Cannot use stdClass as array`.
- **Operator Keuangan Bisa Create Master (v1.7.0)**: AuthProvider override `perjadin-operator-keuangan` izin `master.pegawai.create` & `master.mitra.create` (hapus guard `isReadOnlyRole`).
- **Nama Pelaksana Hanya Nama Tanpa Gelar (v1.7.0)**: Fallback 3-tier SELALU STRING: `pegawai.nama` → `pelaksana_label.split(',')[0]` → `'-'`. DILARANG `String(id)` integer.
- **Fix SQL Kalender Event Geser (v1.7.0)**: `Kalender.jsx` helper `toLocalDateKey()` local getter `getFullYear/getMonth+1/getDate` — agenda tidak lagi masuk ke tanggal sehari sebelumnya. Modal Kalender tampil format waktu WIB range, lokasi ruangan, `Lihat Detail` navigate ke slug.
- **Fix Guard Submit Dokumen (v1.7.0)**: 2-layer guard `canSubmitDokumen()` — hanya admin, pembuat, notulis, dan PJ. Frontend hide button + redirect; Backend return 403 di submit/save-draft.
- **Peserta Rapat Fallback Tabel Tidak Ada (v1.7.0)**: `Schema::hasTable('rapat_booking_pesertas')` guard di controller, nama tabel PLURAL. Accessor alias `RapatBooking.notulen` → `notulen_content`. 9 tempat `RapatDocument::create()` inject `uploaded_by = user()->email`.
- **Fix Tindak Lanjut SQL (v1.7.0)**: `RapatTindakLanjutController` filter tahun pakai `orWhereHas('rapatBooking', ...)` subquery (tidak lagi error `Unknown column rapat_bookings.tanggal`).
- **Dashboard Rapat Hari Ini (v1.7.0)**: HomeController return `slug` + nama PJ dari relasi. Frontend onClick card navigate ke `/rapat/booking/view/${slug}` (bukan id integer).
- **ExcelJS ArrayBuffer Fix (v1.6.1)**: Perbaikan import Excel pada 9 file frontend — `workbook.xlsx.load()` kini menggunakan `arrayBuffer()` alih-alih object `File` langsung, memperbaiki error `ArrayBuffer` saat import Mitra, Tim Kerja, Satuan Kerja, Rapat Ruangan, POK, Pengguna, Pegawai, Akun Zoom, dan Permohonan Form Base.
- **LaporanPublic — Ketua Tim dari TimKerja (v1.6.1)**: Dropdown ketua tim pada LaporanPublic kini bersumber dari data TimKerja (ketua tim kerja), bukan dari pelaksanas. Endpoint `getKetuaTimList()` ditambahkan.
- **Bank Account — Validasi (v1.6.1)**: Field `nip_baru` dihapus dari validasi store/update bank account karena backend sudah menderive-nya dari `nik_nip`.
- **LaporanPublic Route (v1.6.1)**: Route API diubah dari `public/laporan` ke `laporan/publik` untuk konsistensi penamaan.
- **Modal Daftar Pelaksana (v1.6.1)**: Title diubah menjadi "Daftar Pelaksana" (tanpa nomor surat), field Lokasi ditambahkan, info fields ditata vertikal.
- **Master Data Akun Bank — Mitra (v1.6.0)**: Akun bank kini mendukung dua tipe pemilik: Pegawai (Organik) dan Mitra. Form, filter, tabel, import, dan export telah diperbarui.
- **Import Pelaksana — Validasi & Preview (v1.6.0)**: Import pelaksana di Step 2 Permohonan kini memiliki validasi per baris (kategori, NIP/NIK, lokasi, tanggal), preview modal sebelum import, dan dukungan multi-NIP per baris (1 baris = 1 surat tugas).
- **Surat Tugas — Daftar Pelaksana (v1.6.0)**: Kolom Jumlah Pelaksana pada tabel Surat Tugas dapat diklik untuk menampilkan modal berisi daftar pelaksana beserta kategori dan status ketua tim.
- **Pencarian Laporan & Surat Tugas (v1.6.0)**: Perbaikan logika pencarian di tabel Laporan (berdasarkan no_surat dan judul) dan Surat Tugas (parameter search).
- **Log Perubahan (v1.4.2)**: Halaman baru `/dokumentasi/log-perubahan` menampilkan changelog aplikasi dari config `CHANGE_LOGS`. Menu di sidebar sejajar dengan Panduan dan Diskusi.
- **Monitoring Rapat Redesign (v1.4.2)**: Line chart + pie chart (layout 8:4), filter dengan tombol dropdown (Periode, Tahun, Bulan).
- **Cache Redis → File**: Migrasi cache dari Redis ke file driver (`CACHE_STORE=file`) karena Redis tidak tersedia di production. Semua kode caching (`rememberDashboard`, `rememberMonitoring`, notifikasi read-tracking) dialihkan ke default `Cache::` facade.
- **POK Form — Text Fields**: Form tambah/edit POK diubah dari cascading dropdown (`SearchableSelect`) menjadi text input biasa untuk semua field (kode + nama per level). Ukuran modal diperbesar (`max-w-6xl`) agar form lebih lega.
- **Surat Tugas PDF (mPDF) — Standarisasi Font**: Kop surat menggunakan Arial, konten menggunakan Bookman Old Style. Font di-load dari `backend/storage/app/public/fonts` (wajib tersedia: Regular/Bold/Italic/Bold Italic).
- **Notifikasi Perjadin (Redis)**: Notifikasi berbasis server + Redis (read → hilang). Muncul hanya untuk: (1) pembuat permohonan (submit), (2) `perjadin-ppk` atau `perjadin-sdm` sesuai pembebanan, (3) pembuat laporan (submit), (4) `perjadin-operator-keuangan` saat submit/simpan rincian biaya.
- **Filter Tahun Global Berbasis Config**: Opsi tahun tidak lagi hardcoded di halaman-halaman frontend; kini menggunakan config `FILTER_TAHUN` dari database (mendukung format JSON array, range, dan CSV) melalui hook `useFilterTahunOptions`.
- **Monitoring Kalender Perjadin**: Perbaikan agar penugasan bulan berjalan konsisten muncul (menggunakan filter range tanggal, bukan paginasi) dan label event diperjelas (No Surat Tugas + Tujuan), termasuk kasus penugasan lintas bulan.
- **Monitoring Matriks — “Ada Pembebanan”**: Definisi pembebanan diselaraskan ke kolom `kode_anggaran` pada `perjadin_surat_tugas` (kosong/null = tidak ada).
- **Rekapitulasi Per Akun (Kode Anggaran)**: Rekap Perjadin kini dapat dikelompokkan berdasarkan `satuan_kerja_kode` + `kode_anggaran`, menampilkan daftar nomor surat tugas beserta tautan dokumen (ST/Laporan/Kwitansi) per baris.
- **Zoom Account — Konsistensi Satuan Kerja**: Perbaikan integritas data agar relasi satker memakai `satuan_kerja_kode` (kode unit string) secara konsisten di backend dan frontend.
- **Refaktor Database Perjadin**: Migrasi menggunakan kolom `nip_nik` tunggal dan menyimpan histori snapshot pegawai (jabatan/pangkat) pada saat penugasan.
- **Peningkatan run.sh**: Mendukung lintas platform (Windows/macOS/Linux), perbaikan *PowerShell Execution Policy*, dan deteksi otomatis package manager (`bun`/`npm`).
- **Otorisasi Self-Update**: Pegawai organik kini dapat mengupdate status kehadiran mereka sendiri pada daftar pelaksana surat tugas.
- **Dashboard Kumulatif**: Statistik dashboard (Surat Tugas, Laporan, Booking Rapat) kini dihitung berdasarkan akumulasi tahun berjalan (YTD).
- **Cleanup**: Tabel dan modul `perjadin_tindak_lanjuts` dihapus karena tidak digunakan.
- Modul `zoom_bookings` dihapus. Booking rapat online/hybrid dipusatkan di modul `rapat_bookings`.

## Dokumentasi

- [Requirements](./docs/requirements.md) — Spesifikasi kebutuhan dan arsitektur sistem
- [Design](./docs/design.md) — Desain teknis dan arsitektur
- [Backend README](./backend/README.md) — Panduan instalasi dan penggunaan backend
- [Frontend README](./frontend/README.md) — Panduan frontend dan fitur UI

## Git Submodules

Proyek ini menggunakan **Git Submodules** untuk mengelola repository backend dan frontend secara terpisah. Direktori `backend/` dan `frontend/` merupakan submodule yang menunjuk ke repository masing-masing.

### Clone dengan Submodules

Untuk meng-clone repository beserta seluruh submodule:

```bash
git clone --recurse-submodules https://github.com/bps1800/gawi-app.git
```

Atau jika sudah di-clone tanpa submodule:

```bash
git submodule update --init --recursive
```

### Update Submodules

Untuk mengupdate semua submodule ke commit terbaru:

```bash
git submodule update --remote
```

Atau update submodule tertentu:

```bash
git submodule update --remote backend
git submodule update --remote frontend
```

### Menambah Perubahan di Submodule

Jika Anda melakukan perubahan di dalam direktori submodule, lakukan commit dan push dari dalam direktori submodule tersebut, lalu update referensi submodule di repository utama:

```bash
cd backend
# lakukan perubahan, commit, dan push
git add .
git commit -m "deskripsi perubahan"
git push

cd ..
git add backend
git commit -m "update backend submodule"
git push
```

## Quick Start

### Menggunakan Development Script

Jalankan semua service sekaligus (backend + frontend):

```bash
./run.sh
```

Opsi tersedia:

```bash
./run.sh --help
./run.sh --backend-port 8080 --frontend-port 3000
./run.sh --with-queue
```

### Manual

#### Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Lisensi

Proyek ini menggunakan lisensi MIT.
