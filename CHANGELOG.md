# Changelog

Semua perubahan signifikan pada GAWI Apps akan dicatat di sini.
Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.1.0/) dan [Semantic Versioning](https://semver.org/lang/id/).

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
