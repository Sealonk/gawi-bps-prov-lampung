# GAWI — Gerakan Administrasi Wujudkan Integrasi

Aplikasi terintegrasi untuk mengelola berbagai modul administratif di lingkungan **BPS Provinsi Lampung**, termasuk Perjalanan Dinas, Rapat, Pelatihan, Zoom Meeting, dan hal-hal administratif lainnya.

## Struktur Proyek

```
gawi-app/
├── backend/          # Laravel API (PHP 8.2+)
├── frontend/         # React + Vite (JavaScript)
├── docs/             # Documentation
│   ├── requirements.md  # Product requirements document
│   └── design.md     # Technical design document
├── run.sh            # Run all services (backend, frontend, optional queue)
└── README.md         # File ini
```

## Modul Utama

| Modul | Deskripsi |
|-------|-----------|
| **Dashboard** | Ringkasan statistik, chart, dan highlight kegiatan hari ini |
| **Master Data** | Pegawai, Satuan Kerja, Tim Kerja, Mitra, Pengguna, Zoom Account, POK, Rekening Bank, Jabatan Perjadin, Ruangan Rapat |
| **Perjalanan Dinas** | Permohonan, Surat Tugas, Laporan, Rincian Biaya, Monitoring, Rekapitulasi |
| **Rapat** | Booking ruangan, Approval workflow, Dokumentasi, Monitoring kalender, Rekapitulasi |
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
- **Dokumentasi Relation Key**: `panduans.user_email`, `diskusis.user_email`, dan `diskusi_votes.user_email` mereferensikan `users.email` (bukan `users.id`).
- **Import/Export**: Seluruh master data dan modul utama (Permohonan, Surat Tugas) mendukung import/export Excel. Import Permohonan dan Surat Tugas hanya dapat dilakukan oleh superadmin.

## Perubahan Terbaru

- Modul `zoom_bookings` dihapus. Booking rapat online/hybrid dipusatkan di modul `rapat_bookings`.
- Urutan migration dinormalisasi: master data di awal, modul lainnya setelahnya, `add_relations_to_tables` paling akhir.
- Relasi dokumentasi dipindahkan ke natural key user email (`users.email`) untuk stabilitas import lintas environment.
- Pengaturan aplikasi backend (`/api/pengaturan/aplikasi`) menjadi sumber identitas aplikasi untuk frontend.
- Halaman login frontend menampilkan identitas aplikasi dinamis (nama, kepanjangan/tagline, deskripsi, versi) dari API Pengaturan Aplikasi dan tidak menampilkan link source code.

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
