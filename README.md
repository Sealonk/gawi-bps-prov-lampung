# GAWI — Gerakan Administrasi Wujudkan Integrasi

Aplikasi terintegrasi untuk mengelola berbagai modul administratif di lingkungan **BPS Provinsi Lampung**, termasuk Perjalanan Dinas, Rapat, Pelatihan, Zoom Meeting, dan hal-hal administratif lainnya.

## Struktur Proyek

```
gawi-app/
├── backend/          # Laravel API (PHP 8.2+)
├── frontend/         # React + Vite (JavaScript)
├── PRD.md            # Project Requirements Document
├── TDD.md            # Test Driven Development Document
└── README.md         # File ini
```

## Modul Utama

| Modul | Deskripsi |
|-------|-----------|
| **Dashboard** | Ringkasan statistik, chart, dan highlight kegiatan hari ini |
| **Master Data** | Pegawai, Satuan Kerja, Tim Kerja, Mitra, Pengguna, Zoom Account, POK, Rekening Bank, Jabatan Perjadin, Ruangan Rapat |
| **Perjalanan Dinas** | Permohonan, Surat Tugas, Laporan, Rincian Biaya, Monitoring, Rekapitulasi |
| **Rapat** | Booking ruangan, Approval workflow, Dokumentasi, Monitoring kalender, Rekapitulasi |
| **Zoom** | Booking akun Zoom Meeting, Approval |
| **Dokumentasi** | Panduan/SOP, Diskusi internal dengan voting |
| **Pengaturan** | Konfigurasi aplikasi, Role & Permission, Backup & Restore |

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
- **Import/Export**: Seluruh master data dan modul utama (Permohonan, Surat Tugas) mendukung import/export Excel. Import Permohonan dan Surat Tugas hanya dapat dilakukan oleh superadmin.

## Dokumentasi

- [PRD (Project Requirements Document)](./PRD.md) — Spesifikasi kebutuhan dan arsitektur sistem
- [TDD (Test Driven Development)](./TDD.md) — Strategi pengujian dan test cases
- [Backend README](./backend/README.md) — Panduan instalasi dan penggunaan backend
- [Frontend README](./frontend/README.md) — Panduan frontend dan fitur UI

## Quick Start

### Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Lisensi

Proyek ini menggunakan lisensi MIT.
