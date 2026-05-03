# TDD — Technical Design Document

## 1. Overview

Dokumen ini menjelaskan desain teknis secara detail untuk aplikasi **GAWI (Gerakan Administrasi Wujudkan Integrasi)**. Dokumen ini menjadi panduan implementasi berdasarkan PRD, mencakup arsitektur sistem, desain database, API specification, struktur komponen frontend, alur data, dan detail teknis lainnya.

## 2. System Architecture

### 2.1 High-Level Architecture

```mermaid
graph TB
    subgraph CLIENT["CLIENT (Browser)"]
        subgraph FE["Frontend (React 19 + Vite 7)"]
            PAGES[Pages]
            COMPONENTS[Components]
            HOOKS[Hooks]
            SERVICES[Services]
            ROUTER[React Router DOM v7]
            TAILWIND[Tailwind CSS v4]
        end
    end

    subgraph BACKEND["BACKEND (Laravel 12)"]
        subgraph API["API Routes (/api/*)"]
            MW[Middleware<br/>auth:sanctum]
            CTRL[Controllers<br/>CRUD + Custom]
            SVC[Services<br/>Business Logic]
            MODEL[Models<br/>Eloquent ORM]
        end
        subgraph EXT["External Integrations"]
            SSO[SSO BPS<br/>Keycloak]
            MPDF[mPDF<br/>PDF Generation]
            OPENTBS[OpenTBS<br/>Word Generation]
        end
    end

    subgraph DB["DATABASE (MySQL/MariaDB)"]
        TABLES[Tables<br/>users, pegawais, satuan_kerjas<br/>perjadin_*, rapat_*, zoom_*<br/>panduans, diskusis, ...]
    end

    PAGES --- ROUTER
    COMPONENTS --- ROUTER
    HOOKS --- ROUTER
    SERVICES --- ROUTER
    ROUTER --- TAILWIND

    SERVICES -->|Axios HTTP<br/>Bearer Token| MW
    MW --> CTRL
    CTRL --> SVC
    SVC --> MODEL
    CTRL --> SSO
    SVC --> MPDF
    SVC --> OPENTBS
    MODEL -->|Eloquent ORM| TABLES
```

### 2.2 Data Flow Architecture

```mermaid
sequenceDiagram
    participant User as User (Browser)
    participant FE as Frontend (React)
    participant API as Backend API (Laravel)
    participant DB as Database (MySQL)
    participant SSO as SSO BPS (Keycloak)

    Note over User,SSO: Authentication Flow
    User->>FE: Input email + password
    FE->>API: POST /api/auth/login
    API->>DB: Validate credentials
    DB-->>API: User data
    API-->>FE: Return Sanctum token
    FE-->>User: Redirect to dashboard

    Note over User,SSO: Data Request Flow
    User->>FE: Navigate to page
    FE->>API: GET /api/master/pegawai<br/>Authorization: Bearer {token}
    API->>API: Middleware auth:sanctum
    API->>DB: Query data
    DB-->>API: Result set
    API-->>FE: JSON response
    FE-->>User: Render data table
```

### 2.3 Module Architecture

```mermaid
graph LR
    subgraph MASTER["Master Data"]
        M1[Pegawai]
        M2[Satuan Kerja]
        M3[Tim Kerja]
        M4[Mitra]
        M5[Pengguna]
        M6[Zoom Account]
        M7[POK]
        M8[Bank Account]
        M9[Jabatan Perjadin]
        M10[Rapat Room]
    end

    subgraph PERJADIN["Perjalanan Dinas"]
        P1[Permohonan]
        P2[Surat Tugas]
        P3[Pelaksana]
        P4[Laporan]
        P5[Rincian Biaya]
        P6[Monitoring]
        P7[Rekapitulasi]
    end

    subgraph RAPAT["Rapat"]
        R1[Booking]
        R2[Approval]
        R3[Documents]
        R4[Monitoring]
    end

    subgraph ZOOM["Zoom"]
        Z1[Booking]
        Z2[Approval]
    end

    subgraph DOKS["Dokumentasi"]
        D1[Panduan]
        D2[Diskusi]
    end

    subgraph SETTINGS["Pengaturan"]
        S1[Aplikasi]
        S2[Role & Permission]
        S3[Backup & Restore]
    end

    MASTER --> PERJADIN
    MASTER --> RAPAT
    MASTER --> ZOOM
    PERJADIN --> DOKS
    RAPAT --> ZOOM
    SETTINGS --> MASTER
    SETTINGS --> PERJADIN
    SETTINGS --> RAPAT
    SETTINGS --> ZOOM
    SETTINGS --> DOKS
```

### 2.2 Directory Structure

#### Backend (Laravel)

```mermaid
graph TB
    subgraph BACKEND["backend/"]
        subgraph APP["app/"]
            subgraph EXPORTS["Exports/"]
                PE[PegawaiExport.php]
                SKE[SatuanKerjaExport.php]
            end
            HELPERS["Helpers/"]
            subgraph HTTP["Http/"]
                subgraph CTRL["Controllers/"]
                    AUTH_C["Auth/"]
                    DASH_C["Dashboard/"]
                    MASTER_C["Master/"]
                    PD_C["PerjalananDinas/"]
                    RAPAT_C["Rapat/"]
                    ZOOM_C["Zoom/"]
                    DOKS_C["Dokumentasi/"]
                    SET_C["Pengaturan/"]
                end
                MW["Middleware/"]
                REQ["Requests/"]
            end
            subgraph IMPORTS["Imports/"]
                PI[PegawaiImport.php]
            end
            subgraph MODELS["Models/"]
                U[User.php]
                P[Pegawai.php]
                SK[SatuanKerja.php]
                PP[PerjadinPermohonan.php]
                ST[PerjadinSuratTugas.php]
                RB[RapatBooking.php]
            end
            PROV["Providers/"]
        end
        subgraph DB["database/"]
            MIG["migrations/"]
            SEED["seeders/"]
            DATA["data/"]
        end
        subgraph RES["resources/"]
            TPL["templates/"]
        end
        ROUTES["routes/api.php"]
        subgraph STORAGE["storage/app/public/"]
            ST_SURAT["surat-tugas/"]
            ST_LAP["laporan/"]
            ST_KWIT["kwitansi/"]
            ST_PHOTO["laporan-foto/"]
            ST_PAND["panduan/"]
            ST_RAPAT["rapat/"]
        end
    end
```

#### Frontend (React)

```mermaid
graph TB
    subgraph FRONTEND["frontend/src/"]
        ASSETS["assets/"]
        subgraph COMPONENTS["components/"]
            LAYOUT["Layout/"]
            UI["UI/"]
        end
        CONTEXTS["contexts/"]
        HOOKS["hooks/"]
        LIB["lib/"]
        subgraph PAGES["pages/"]
            AUTH_P["auth/"]
            DASH_P["dashboard/"]
            MASTER_P["master/"]
            PENUGASAN_P["penugasan/"]
            PD_P["perjalanan-dinas/"]
            RAPAT_P["rapat/"]
            ZOOM_P["zoom/"]
            DOKS_P["dokumentasi/"]
            SET_P["pengaturan/"]
            MON_P["monitoring/"]
        end
        subgraph SERVICES["services/"]
            API_S["api.js"]
            AUTH_S["auth.js"]
            MASTER_S["master.js"]
            PD_S["perjadin.js"]
            RAPAT_S["rapat.js"]
            ZOOM_S["zoom.js"]
            DOKS_S["dokumentasi.js"]
            SET_S["pengaturan.js"]
        end
        UTILS["utils/"]
        APP["App.jsx"]
        CSS["index.css"]
        MAIN["main.jsx"]
    end
```

## 3. Database Design

### 3.1 Foreign Key Convention

Semua foreign key (FK) menggunakan **natural key** (kolom bernilai unik bisnis), bukan kolom `id` auto-increment. Berikut aturan FK yang berlaku:

| Tabel Referensi | Kolom FK | Tipe | Keterangan |
|----------------|----------|------|------------|
| **users** | `email` | VARCHAR(255) | Email unik sebagai pengenal user |
| **pegawais** | `nip_baru` | VARCHAR(18) | NIP baru sebagai pengenal pegawai |
| **satuan_kerjas** | `kode` | VARCHAR(50) | Kode satuan kerja sebagai pengenal |
| **tim_kerjas** | `kode` | VARCHAR(50) | Kode tim kerja sebagai pengenal |
| **mitras** | `nik_nip` | VARCHAR(18) | NIK/NIP mitra sebagai pengenal |

#### Penerapan di Tabel Lain

Setiap tabel yang mereferensikan tabel master di atas menggunakan kolom FK sesuai natural key masing-masing:

```
REFERENSI ke users          → kolom: user_email (VARCHAR 255)
REFERENSI ke pegawais       → kolom: pegawai_nip_baru (VARCHAR 18)
REFERENSI ke satuan_kerjas  → kolom: satuan_kerja_kode (VARCHAR 50)
REFERENSI ke tim_kerjas     → kolom: tim_kerja_kode (VARCHAR 50)
REFERENSI ke mitras         → kolom: mitra_nik_nip (VARCHAR 18)
```

### 3.2 Complete Schema

#### 3.2.1 Auth & User Management

**users**
| Kolom | Tipe | Nullable | Default | Keterangan |
|-------|------|----------|---------|------------|
| id | BIGINT UNSIGNED | NO | AUTO_INCREMENT | Primary key (internal) |
| email | VARCHAR(255) | NO | - | **Natural key**, unik |
| password | VARCHAR(255) | NO | - | Hashed password |
| pegawai_nip_baru | VARCHAR(18) | YES | NULL | FK ke pegawais.nip_baru |
| status | BOOLEAN | NO | true | Status aktif |
| remember_token | VARCHAR(100) | YES | NULL | Remember me |
| created_at | TIMESTAMP | YES | NULL | - |
| updated_at | TIMESTAMP | YES | NULL | - |

**personal_access_tokens** (Sanctum)
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key |
| tokenable_type | VARCHAR(255) | NO | Model type |
| tokenable_id | BIGINT UNSIGNED | NO | Model ID |
| name | VARCHAR(255) | NO | Token name |
| token | VARCHAR(64) | NO | Hashed token (SHA-256) |
| abilities | TEXT | YES | JSON abilities |
| last_used_at | TIMESTAMP | YES | - |
| expires_at | TIMESTAMP | YES | - |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

#### 3.2.2 Master Data

**pegawais**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| nip_baru | VARCHAR(18) | NO | **Natural key**, unik |
| nip_lama | VARCHAR(18) | YES | NIP lama (jika ada) |
| nama | VARCHAR(255) | NO | Nama lengkap |
| satuan_kerja_kode | VARCHAR(50) | NO | FK ke satuan_kerjas.kode |
| tim_kerja_kode | VARCHAR(50) | YES | FK ke tim_kerjas.kode |
| jabatan | VARCHAR(255) | YES | Jabatan |
| golongan | VARCHAR(10) | YES | Golongan |
| no_hp | VARCHAR(20) | YES | Nomor HP |
| alamat | TEXT | YES | Alamat |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**satuan_kerjas**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| kode | VARCHAR(50) | NO | **Natural key**, unik |
| nama | VARCHAR(255) | NO | Nama satuan kerja |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**tim_kerjas**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| kode | VARCHAR(50) | NO | **Natural key**, unik |
| satuan_kerja_kode | VARCHAR(50) | NO | FK ke satuan_kerjas.kode |
| nama | VARCHAR(255) | NO | Nama tim kerja |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**mitras**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| nik_nip | VARCHAR(18) | NO | **Natural key**, unik (NIK atau NIP) |
| nama | VARCHAR(255) | NO | Nama mitra |
| jabatan | VARCHAR(255) | YES | Jabatan |
| instansi | VARCHAR(255) | YES | Instasal |
| no_hp | VARCHAR(20) | YES | Nomor HP |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**poks** (Program Output Kegiatan)
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| kode_program | VARCHAR(50) | NO | **Natural key**, unik |
| nama_program | VARCHAR(255) | NO | Nama program |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**bank_accounts**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| pegawai_nip_baru | VARCHAR(18) | NO | FK ke pegawais.nip_baru |
| bank_name | VARCHAR(100) | NO | Nama bank |
| account_number | VARCHAR(50) | NO | Nomor rekening |
| account_name | VARCHAR(255) | NO | Nama pemilik rekening |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**perjadin_jabatans**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| satuan_kerja_kode | VARCHAR(50) | NO | FK ke satuan_kerjas.kode |
| tahun | YEAR | NO | Tahun anggaran |
| nip_kpa | VARCHAR(18) | YES | NIP KPA |
| nama_kpa | VARCHAR(255) | YES | Nama KPA |
| nip_ppk_ppis | VARCHAR(18) | YES | NIP PPK PPIS |
| nama_ppk_ppis | VARCHAR(255) | YES | Nama PPK PPIS |
| nip_ppk_dukman | VARCHAR(18) | YES | NIP PPK Dukman |
| nama_ppk_dukman | VARCHAR(255) | YES | Nama PPK Dukman |
| nip_bendahara | VARCHAR(18) | YES | NIP Bendahara |
| nama_bendahara | VARCHAR(255) | YES | Nama Bendahara |
| aktif | BOOLEAN | NO | true | Status aktif |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**zoom_accounts**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| email | VARCHAR(255) | NO | **Natural key**, unik (email Zoom) |
| nama | VARCHAR(255) | NO | Nama pemilik |
| license_type | VARCHAR(50) | YES | Tipe lisensi |
| tersedia | BOOLEAN | NO | true | Status tersedia |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**rapat_rooms**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| satuan_kerja_kode | VARCHAR(50) | NO | FK ke satuan_kerjas.kode |
| nama | VARCHAR(255) | NO | Nama ruangan |
| lokasi | VARCHAR(255) | YES | Lokasi |
| kapasitas | INT | NO | Kapasitas |
| fasilitas | TEXT | YES | Fasilitas (JSON) |
| tersedia | BOOLEAN | NO | true | Status tersedia |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

#### 3.2.3 Perjalanan Dinas

**perjadin_permohonans**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| slug | VARCHAR(255) | NO | UUID unik |
| satuan_kerja_kode | VARCHAR(50) | NO | FK ke satuan_kerjas.kode |
| pembuat_nip_baru | VARCHAR(18) | NO | FK ke pegawais.nip_baru |
| judul | VARCHAR(255) | NO | Judul kegiatan |
| tujuan | VARCHAR(255) | NO | Tujuan |
| anggaran | VARCHAR(50) | YES | Kode anggaran |
| output_kegiatan | TEXT | YES | Output |
| menimbang | TEXT | YES | Pertimbangan |
| mengingat | TEXT | YES | Dasar hukum |
| tanggal_mulai | DATE | NO | Tanggal mulai |
| tanggal_selesai | DATE | NO | Tanggal selesai |
| status | ENUM | NO | 'draft' | draft/submitted/approved/rejected |
| catatan_penolakan | TEXT | YES | Catatan jika ditolak |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**perjadin_permohonan_pelaksanas**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| permohonan_slug | VARCHAR(255) | NO | FK ke perjadin_permohonans.slug |
| pegawai_nip_baru | VARCHAR(18) | YES | FK ke pegawais.nip_baru (nullable) |
| mitra_nik_nip | VARCHAR(18) | YES | FK ke mitras.nik_nip (nullable) |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**perjadin_surat_tugas**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| slug | VARCHAR(255) | NO | UUID unik |
| permohonan_slug | VARCHAR(255) | YES | FK ke perjadin_permohonans.slug |
| nomor_surat | VARCHAR(100) | YES | Nomor surat |
| judul | VARCHAR(255) | NO | Judul kegiatan |
| tujuan | VARCHAR(255) | NO | Tujuan |
| anggaran | VARCHAR(50) | YES | Kode anggaran |
| output_kegiatan | TEXT | YES | Output |
| menimbang | TEXT | YES | Pertimbangan |
| mengingat | TEXT | YES | Dasar hukum |
| tanggal_mulai | DATE | NO | Tanggal mulai |
| tanggal_selesai | DATE | NO | Tanggal selesai |
| status | ENUM | NO | 'draft' | draft/created/finished |
| file_path | VARCHAR(255) | YES | Path file PDF |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**perjadin_surat_tugas_additions**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| surat_tugas_slug | VARCHAR(255) | NO | FK ke perjadin_surat_tugas.slug |
| tambahan | TEXT | YES | Tambahan surat tugas |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**perjadin_pelaksanas**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| surat_tugas_slug | VARCHAR(255) | NO | FK ke perjadin_surat_tugas.slug |
| pegawai_nip_baru | VARCHAR(18) | YES | FK ke pegawais.nip_baru (nullable) |
| mitra_nik_nip | VARCHAR(18) | YES | FK ke mitras.nik_nip (nullable) |
| jabatan | VARCHAR(255) | YES | Jabatan dalam perjalanan |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**perjadin_laporans**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| surat_tugas_slug | VARCHAR(255) | NO | FK ke perjadin_surat_tugas.slug |
| maksud_dan_tujuan | TEXT | YES | Maksud dan tujuan |
| hasil_kegiatan | TEXT | YES | Hasil kegiatan |
| hambatan | TEXT | YES | Hambatan |
| saran | TEXT | YES | Saran |
| status | ENUM | NO | 'draft' | draft/submit/approve/reject/finish |
| file_path | VARCHAR(255) | YES | Path file laporan PDF |
| kwitansi_path | VARCHAR(255) | YES | Path file kwitansi PDF |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**perjadin_laporan_fotos**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| laporan_id | BIGINT UNSIGNED | NO | FK ke perjadin_laporans.id |
| file_path | VARCHAR(255) | NO | Path foto |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**perjadin_rincian_biayas**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| laporan_id | BIGINT UNSIGNED | NO | FK ke perjadin_laporans.id |
| pelaksana_id | BIGINT UNSIGNED | NO | FK ke perjadin_pelaksanas.id |
| komponen | VARCHAR(255) | NO | Komponen biaya |
| perhitungan | VARCHAR(255) | YES | Format perhitungan |
| jumlah | DECIMAL(15,2) | NO | Jumlah biaya |
| bukti_file | VARCHAR(255) | YES | Path bukti |
| status | ENUM | NO | 'draft' | draft/approve |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**perjadin_tindak_lanjuts**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| laporan_id | BIGINT UNSIGNED | NO | FK ke perjadin_laporans.id |
| tindak_lanjut | TEXT | NO | Tindak lanjut |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

#### 3.2.4 Rapat

**rapat_bookings**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| satuan_kerja_kode | VARCHAR(50) | NO | FK ke satuan_kerjas.kode |
| rapat_room_id | BIGINT UNSIGNED | YES | FK ke rapat_rooms.id (nullable) |
| zoom_account_email | VARCHAR(255) | YES | FK ke zoom_accounts.email (nullable) |
| nama_kegiatan | VARCHAR(255) | NO | Nama kegiatan |
| jenis_rapat | ENUM | NO | - | online/offline/hybrid |
| tanggal | DATE | NO | Tanggal rapat |
| waktu_mulai | TIME | NO | Waktu mulai |
| waktu_selesai | TIME | NO | Waktu selesai |
| jumlah_peserta | INT | YES | Jumlah peserta |
| penanggung_jawab_nip_baru | VARCHAR(18) | YES | FK ke pegawais.nip_baru |
| pemimpin_rapat_nip_baru | VARCHAR(18) | YES | FK ke pegawais.nip_baru |
| notulis_nip_baru | VARCHAR(18) | YES | FK ke pegawais.nip_baru |
| snack_corner | BOOLEAN | NO | false | Snack corner |
| snack_box | BOOLEAN | NO | false | Snack box |
| kopi_teh | BOOLEAN | NO | false | Kopi/teh |
| status | ENUM | NO | 'pending' | pending/approved/rejected/finished |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**rapat_approvals**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| rapat_booking_id | BIGINT UNSIGNED | NO | FK ke rapat_bookings.id |
| role | VARCHAR(50) | NO | Role approver |
| status | ENUM | NO | 'pending' | pending/approved/rejected |
| catatan | TEXT | YES | Catatan approval |
| approved_at | TIMESTAMP | YES | Waktu approval |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**rapat_documents**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| rapat_booking_id | BIGINT UNSIGNED | NO | FK ke rapat_bookings.id |
| jenis_dokumen | ENUM | NO | - | undangan/notulensi/daftar_hadir/lainnya |
| file_path | VARCHAR(255) | NO | Path file |
| uploaded_by | VARCHAR(255) | NO | FK ke users.email |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**rapat_tindak_lanjut**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| rapat_booking_id | BIGINT UNSIGNED | NO | FK ke rapat_bookings.id |
| uraian | TEXT | NO | Uraian tindak lanjut |
| penanggung_jawab_nip_baru | VARCHAR(18) | YES | FK ke pegawais.nip_baru |
| deadline | DATE | YES | Batas waktu |
| status | ENUM | NO | 'belum' | belum/sedang/selesai |
| progress | INT | NO | 0 | Progress percentage (0-100) |
| catatan | TEXT | YES | Catatan progress |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

#### 3.2.5 Zoom

**zoom_bookings**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| zoom_account_email | VARCHAR(255) | NO | FK ke zoom_accounts.email |
| judul | VARCHAR(255) | NO | Judul meeting |
| tanggal | DATE | NO | Tanggal |
| waktu_mulai | TIME | NO | Waktu mulai |
| waktu_selesai | TIME | NO | Waktu selesai |
| status | ENUM | NO | 'pending' | pending/approved/rejected |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

#### 3.2.6 Dokumentasi

**panduans**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| judul | VARCHAR(255) | NO | Judul panduan |
| deskripsi | TEXT | YES | Deskripsi |
| file_path | VARCHAR(255) | NO | Path file |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**diskusis**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| user_email | VARCHAR(255) | NO | FK ke users.email |
| parent_id | BIGINT UNSIGNED | YES | FK ke diskusis.id (reply) |
| judul | VARCHAR(255) | NO | Judul topik |
| konten | TEXT | NO | Konten |
| votes | INT | NO | 0 | Jumlah vote |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

**diskusi_votes**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| diskusi_id | BIGINT UNSIGNED | NO | FK ke diskusis.id |
| user_email | VARCHAR(255) | NO | FK ke users.email |
| vote_type | ENUM | NO | - | up/down |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

#### 3.2.7 Pengaturan

**app_settings**
| Kolom | Tipe | Nullable | Keterangan |
|-------|------|----------|------------|
| id | BIGINT UNSIGNED | NO | Primary key (internal) |
| key | VARCHAR(100) | NO | Setting key (unik) |
| value | TEXT | YES | Setting value |
| created_at | TIMESTAMP | YES | - |
| updated_at | TIMESTAMP | YES | - |

### 3.3 Entity Relationships

```mermaid
erDiagram
    users ||--o| pegawais : "pegawai_nip_baru → nip_baru"
    pegawais }o--|| satuan_kerjas : "satuan_kerja_kode → kode"
    pegawais }o--|| tim_kerjas : "tim_kerja_kode → kode"
    tim_kerjas }o--|| satuan_kerjas : "satuan_kerja_kode → kode"

    perjadin_permohonans }o--|| satuan_kerjas : "satuan_kerja_kode → kode"
    perjadin_permohonans }o--|| pegawais : "pembuat_nip_baru → nip_baru"
    perjadin_permohonans ||--o{ perjadin_permohonan_pelaksanas : "has many"
    perjadin_permohonans ||--o| perjadin_surat_tugas : "has one"

    perjadin_surat_tugas }o--|| perjadin_permohonans : "permohonan_slug → slug"
    perjadin_surat_tugas ||--o{ perjadin_pelaksanas : "has many"
    perjadin_surat_tugas ||--o| perjadin_laporans : "has one"

    perjadin_pelaksanas }o--|| perjadin_surat_tugas : "surat_tugas_slug → slug"
    perjadin_pelaksanas }o--|| pegawais : "pegawai_nip_baru → nip_baru"
    perjadin_pelaksanas }o--|| mitras : "mitra_nik_nip → nik_nip"

    perjadin_laporans }o--|| perjadin_surat_tugas : "surat_tugas_slug → slug"
    perjadin_laporans ||--o{ perjadin_rincian_biayas : "has many"
    perjadin_laporans ||--o{ perjadin_laporan_fotos : "has many"
    perjadin_laporans ||--o{ perjadin_tindak_lanjuts : "has many"

    perjadin_rincian_biayas }o--|| perjadin_laporans : "laporan_id → id"
    perjadin_rincian_biayas }o--|| perjadin_pelaksanas : "pelaksana_id → id"

    rapat_bookings }o--|| satuan_kerjas : "satuan_kerja_kode → kode"
    rapat_bookings }o--|| zoom_accounts : "zoom_account_email → email"
    rapat_bookings ||--o{ rapat_approvals : "has many"
    rapat_bookings ||--o{ rapat_documents : "has many"

    zoom_bookings }o--|| zoom_accounts : "zoom_account_email → email"

    diskusis }o--|| users : "user_email → email"
    diskusis ||--o{ diskusis : "self-referential replies"
    diskusis ||--o{ diskusi_votes : "has many"
```

### 3.4 Database Indexing

| Tabel | Kolom Indexed | Tipe | Alasan |
|-------|--------------|------|--------|
| users | email | UNIQUE | Natural key, auth lookup |
| pegawais | nip_baru | UNIQUE | Natural key, FK target |
| satuan_kerjas | kode | UNIQUE | Natural key, FK target |
| tim_kerjas | kode | UNIQUE | Natural key, FK target |
| mitras | nik_nip | UNIQUE | Natural key, FK target |
| zoom_accounts | email | UNIQUE | Natural key, FK target |
| perjadin_permohonans | slug | UNIQUE | Lookup detail |
| perjadin_permohonans | satuan_kerja_kode | INDEX | Filtering |
| perjadin_permohonans | pembuat_nip_baru | INDEX | Filtering |
| perjadin_permohonans | status | INDEX | Filtering |
| perjadin_surat_tugas | slug | UNIQUE | Lookup detail |
| perjadin_surat_tugas | permohonan_slug | INDEX | Join |
| perjadin_surat_tugas | status | INDEX | Filtering |
| perjadin_laporans | surat_tugas_slug | INDEX | Join |
| perjadin_laporans | status | INDEX | Filtering |
| rapat_bookings | rapat_room_id | INDEX | Availability check |
| rapat_bookings | tanggal | INDEX | Calendar query |
| rapat_bookings | status | INDEX | Filtering |
| rapat_bookings | satuan_kerja_kode | INDEX | Filtering |

## 4. Master Data Module — Fitur Lengkap

Setiap tabel di menu Master memiliki fitur standar yang konsisten:

### 4.1 Fitur Standar

| Fitur | Deskripsi |
|-------|-----------|
| **CRUD** | Create, Read (list + detail), Update, Delete |
| **Search** | Pencarian real-time berdasarkan kolom relevan |
| **Import** | Import data dari file Excel (.xlsx) dan CSV (.csv) |
| **Export** | Export data ke file Excel (.xlsx) |
| **Pagination** | Data ditampilkan per halaman (default 15) |

### 4.2 Layout Halaman Master

Setiap halaman master menggunakan layout konsisten:

```mermaid
graph TB
    subgraph PAGE["Halaman Master"]
        HEADING["Nama Modul (Heading)"]
        subgraph TOOLBAR["Toolbar"]
            SEARCH["🔍 Search Input Field"]
            IMPORT["Import Button"]
            EXPORT["Export Button"]
            TAMBAH["Tambah Button"]
        end
        subgraph TABLE["Data Table"]
            HEADER["Header: Kolom 1 | Kolom 2 | Kolom 3 | ... | Aksi"]
            ROW1["Row 1: Data | Data | Data | ... | 👁️ ✏️ 🗑️"]
            ROW2["Row 2: Data | Data | Data | ... | 👁️ ✏️ 🗑️"]
            ROW3["Row N: Data | Data | Data | ... | 👁️ ✏️ 🗑️"]
        end
        PAGINATION["Pagination: Prev | 1 2 3 ... | Next"]
    end

    HEADING --> TOOLBAR
    SEARCH -.->|"Kiri"| TOOLBAR
    IMPORT -.->|"Kanan"| TOOLBAR
    EXPORT -.->|"Kanan"| TOOLBAR
    TAMBAH -.->|"Kanan"| TOOLBAR
    TOOLBAR --> TABLE
    HEADER --> ROW1
    ROW1 --> ROW2
    ROW2 --> ROW3
    ROW3 --> PAGINATION
```

#### Penjelasan Layout

| Area | Posisi | Komponen |
|------|--------|----------|
| **Search** | Kiri atas | Input field pencarian real-time |
| **Import** | Kanan atas | Tombol import (Excel/CSV) |
| **Export** | Kanan atas | Tombol export (Excel) |
| **Tambah** | Kanan atas | Tombol tambah data baru |
| **View Detail** | Setiap row (kolom Aksi) | Ikon mata (👁️) — navigasi ke halaman detail |
| **Edit** | Setiap row (kolom Aksi) | Ikon pensil (✏️) — navigasi ke halaman edit |
| **Hapus** | Setiap row (kolom Aksi) | Ikon tempat sampah (🗑️) — konfirmasi lalu hapus |

#### Urutan Tombol (Kanan Atas)

Urutan tombol di bagian kanan atas **harus konsisten**:
1. **Import** (paling kiri di grup tombol kanan)
2. **Export** (tengah di grup tombol kanan)
3. **Tambah** (paling kanan di grup tombol kanan)

#### Komponen DataTable

```jsx
// components/UI/DataTable.jsx — Struktur
<div className="mb-4 flex justify-between items-center">
  {/* Kiri: Search */}
  <div className="w-72">
    <Input
      type="text"
      placeholder="Cari data..."
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      icon={<Search />}
    />
  </div>

  {/* Kanan: Import, Export, Tambah */}
  <div className="flex gap-2">
    <Button variant="secondary" onClick={handleImport}>
      <Upload className="w-4 h-4 mr-1" /> Import
    </Button>
    <Button variant="secondary" onClick={handleExport}>
      <Download className="w-4 h-4 mr-1" /> Export
    </Button>
    <Button onClick={handleCreate}>
      <Plus className="w-4 h-4 mr-1" /> Tambah
    </Button>
  </div>
</div>

<table>
  <thead>
    <tr>
      {columns.map(col => <th key={col.key}>{col.label}</th>)}
      <th>Aksi</th>
    </tr>
  </thead>
  <tbody>
    {data.map(row => (
      <tr key={row.id}>
        {columns.map(col => <td key={col.key}>{row[col.key]}</td>)}
        <td>
          <div className="flex gap-1">
            <button onClick={() => onView(row)} title="Detail">
              <Eye className="w-4 h-4" />
            </button>
            <button onClick={() => onEdit(row)} title="Edit">
              <Pencil className="w-4 h-4" />
            </button>
            <button onClick={() => onDelete(row)} title="Hapus">
              <Trash className="w-4 h-4" />
            </button>
          </div>
        </td>
      </tr>
    ))}
  </tbody>
</table>
```

### 4.3 Detail Fitur per Tabel Master

#### 4.3.1 Pegawai

| Fitur | Detail |
|-------|--------|
| **Kolom Tabel** | NIP Baru, Nama, Satuan Kerja, Tim Kerja, Jabatan, Golongan, Aksi |
| **Search** | NIP, Nama, Jabatan |
| **Import** | Excel (.xlsx), CSV (.csv) — template: nip_baru, nama, satuan_kerja_kode, tim_kerja_kode, jabatan, golongan, no_hp, alamat |
| **Export** | Excel (.xlsx) — semua kolom |
| **Form Create/Edit** | nip_baru (required, unik), nama (required), satuan_kerja_kode (dropdown, required), tim_kerja_kode (dropdown, optional), jabatan, golongan, no_hp, alamat |
| **Detail** | Menampilkan semua informasi pegawai |
| **Delete** | Soft delete, konfirmasi sebelum hapus |
| **FK** | satuan_kerja_kode → satuan_kerjas.kode, tim_kerja_kode → tim_kerjas.kode |

#### 4.3.2 Satuan Kerja

| Fitur | Detail |
|-------|--------|
| **Kolom Tabel** | Kode, Nama, Aksi |
| **Search** | Kode, Nama |
| **Import** | Excel (.xlsx), CSV (.csv) — template: kode, nama |
| **Export** | Excel (.xlsx) — semua kolom |
| **Form Create/Edit** | kode (required, unik), nama (required) |
| **Detail** | Menampilkan kode, nama, jumlah pegawai, jumlah tim kerja |
| **Delete** | Cek referensi sebelum hapus (tidak bisa jika ada pegawai/tim kerja) |
| **FK** | — (tabel referensi) |

#### 4.3.3 Tim Kerja

| Fitur | Detail |
|-------|--------|
| **Kolom Tabel** | Kode, Nama, Satuan Kerja, Aksi |
| **Search** | Kode, Nama |
| **Import** | Excel (.xlsx), CSV (.csv) — template: kode, nama, satuan_kerja_kode |
| **Export** | Excel (.xlsx) — semua kolom |
| **Form Create/Edit** | kode (required, unik), nama (required), satuan_kerja_kode (dropdown, required) |
| **Detail** | Menampilkan kode, nama, satuan kerja, jumlah pegawai |
| **Delete** | Cek referensi sebelum hapus |
| **FK** | satuan_kerja_kode → satuan_kerjas.kode |

#### 4.3.4 Mitra

| Fitur | Detail |
|-------|--------|
| **Kolom Tabel** | NIK/NIP, Nama, Jabatan, Instansi, No HP, Aksi |
| **Search** | NIK/NIP, Nama, Instansi |
| **Import** | Excel (.xlsx), CSV (.csv) — template: nik_nip, nama, jabatan, instansi, no_hp |
| **Export** | Excel (.xlsx) — semua kolom |
| **Form Create/Edit** | nik_nip (required, unik), nama (required), jabatan, instansi, no_hp |
| **Detail** | Menampilkan semua informasi mitra |
| **Delete** | Cek referensi sebelum hapus (tidak bisa jika jadi pelaksana) |
| **FK** | — (tabel referensi) |

#### 4.3.5 Pengguna (User)

| Fitur | Detail |
|-------|--------|
| **Kolom Tabel** | Email, Nama Pegawai, Role, Status, Aksi |
| **Search** | Email, Nama Pegawai |
| **Import** | Excel (.xlsx), CSV (.csv) — template: email, pegawai_nip_baru, role, status |
| **Export** | Excel (.xlsx) — semua kolom |
| **Form Create/Edit** | email (required, unik), pegawai_nip_baru (dropdown, required), password (required saat create), role (multi-select), status (toggle) |
| **Detail** | Menampilkan email, pegawai, roles, status, tanggal dibuat |
| **Delete** | Hard delete, konfirmasi sebelum hapus |
| **FK** | email → users.email (natural key), pegawai_nip_baru → pegawais.nip_baru |

#### 4.3.6 Akun Zoom

| Fitur | Detail |
|-------|--------|
| **Kolom Tabel** | Email, Nama, Tipe Lisensi, Tersedia, Aksi |
| **Search** | Email, Nama |
| **Import** | Excel (.xlsx), CSV (.csv) — template: email, nama, license_type, tersedia |
| **Export** | Excel (.xlsx) — semua kolom |
| **Form Create/Edit** | email (required, unik), nama (required), license_type (dropdown), tersedia (toggle) |
| **Detail** | Menampilkan semua informasi akun zoom |
| **Delete** | Cek referensi sebelum hapus |
| **FK** | email → zoom_accounts.email (natural key) |

#### 4.3.7 POK (Program Output Kegiatan)

| Fitur | Detail |
|-------|--------|
| **Kolom Tabel** | Kode Program, Nama Program, Aksi |
| **Search** | Kode Program, Nama Program |
| **Import** | Excel (.xlsx), CSV (.csv) — template: kode_program, nama_program |
| **Export** | Excel (.xlsx) — semua kolom |
| **Form Create/Edit** | kode_program (required, unik), nama_program (required) |
| **Detail** | Menampilkan kode dan nama program |
| **Delete** | Cek referensi sebelum hapus |
| **FK** | — (tabel referensi) |

#### 4.3.8 Akun Bank

| Fitur | Detail |
|-------|--------|
| **Kolom Tabel** | Pegawai, Nama Bank, No Rekening, Nama Pemilik, Aksi |
| **Search** | Nama Pegawai, Nama Bank, No Rekening |
| **Import** | Excel (.xlsx), CSV (.csv) — template: pegawai_nip_baru, bank_name, account_number, account_name |
| **Export** | Excel (.xlsx) — semua kolom |
| **Form Create/Edit** | pegawai_nip_baru (dropdown, required), bank_name (required), account_number (required), account_name (required) |
| **Detail** | Menampilkan semua informasi rekening |
| **Delete** | Cek referensi sebelum hapus |
| **FK** | pegawai_nip_baru → pegawais.nip_baru |

#### 4.3.9 Jabatan Perjalanan Dinas

| Fitur | Detail |
|-------|--------|
| **Kolom Tabel** | Satuan Kerja, Tahun, KPA, PPK PPIS, PPK Dukman, Bendahara, Aktif, Aksi |
| **Search** | Satuan Kerja, Tahun, Nama Pejabat |
| **Import** | Excel (.xlsx), CSV (.csv) — template: satuan_kerja_kode, tahun, nip_kpa, nama_kpa, nip_ppk_ppis, nama_ppk_ppis, nip_ppk_dukman, nama_ppk_dukman, nip_bendahara, nama_bendahara, aktif |
| **Export** | Excel (.xlsx) — semua kolom |
| **Form Create/Edit** | satuan_kerja_kode (dropdown, required), tahun (required), nip/nama KPA, nip/nama PPK PPIS, nip/nama PPK Dukman, nip/nama Bendahara, aktif (toggle) |
| **Detail** | Menampilkan semua jabatan keuangan per satker per tahun |
| **Delete** | Soft delete |
| **FK** | satuan_kerja_kode → satuan_kerjas.kode |

#### 4.3.10 Ruangan Rapat

| Fitur | Detail |
|-------|--------|
| **Kolom Tabel** | Nama, Lokasi, Kapasitas, Satuan Kerja, Tersedia, Aksi |
| **Search** | Nama, Lokasi |
| **Import** | Excel (.xlsx), CSV (.csv) — template: nama, lokasi, kapasitas, satuan_kerja_kode, fasilitas, tersedia |
| **Export** | Excel (.xlsx) — semua kolom |
| **Form Create/Edit** | nama (required), lokasi, kapasitas (required, number), satuan_kerja_kode (dropdown, required), fasilitas (textarea), tersedia (toggle) |
| **Detail** | Menampilkan semua informasi ruangan |
| **Delete** | Cek referensi sebelum hapus |
| **FK** | satuan_kerja_kode → satuan_kerjas.kode |

#### 4.3.11 Rapat Booking

| Fitur | Detail |
|-------|--------|
| **Kolom Tabel** | Nama Kegiatan, Jenis, Tanggal, Waktu, Ruangan/Zoom, Penanggung Jawab, Status, Aksi |
| **Search** | Nama kegiatan, penanggung jawab, tanggal |
| **Form Create** | Multi-step: (1) Informasi dasar (nama, jenis, tanggal, waktu, peserta, ruangan/zoom), (2) Petugas & konsumsi (PJ, pemimpin, notulis, snack), (3) Konfirmasi |
| **Approval Flow** | Online → notif ke rapat-operator-ti, Offline → notif ke rapat-operator-umum, Hybrid → notif ke keduanya |
| **Document Upload** | Hanya penanggung jawab & notulis yang bisa upload setelah rapat selesai |
| **Status** | pending → awaiting_approval → approved → finished |

#### 4.3.12 Tindak Lanjut Rapat

| Fitur | Detail |
|-------|--------|
| **Kolom Tabel** | Rapat, Tanggal, Uraian TL, PJ, Deadline, Status, Progress, Aksi |
| **Search** | Nama rapat, uraian, penanggung jawab |
| **Form Create/Edit** | rapat_id (dropdown), uraian (textarea), penanggung_jawab (dropdown), deadline (date), status (dropdown), progress (slider/number) |
| **Detail** | Menampilkan info rapat lengkap + daftar tindak lanjut + progress masing-masing |
| **Filter** | Status (belum/sedang/selesai), bulan, tahun |

#### 4.3.13 Kalender Rapat

| Fitur | Detail |
|-------|--------|
| **View** | Kalender bulanan dengan warna berdasarkan jenis rapat (online=blue, offline=green, hybrid=orange) |
| **Filter** | Bulan, tahun, jenis rapat, satuan kerja |
| **Detail** | Klik event → modal detail rapat (nama, lokasi, waktu, peserta, status) |

#### 4.3.14 Monitoring Rapat

| Fitur | Detail |
|-------|--------|
| **Dashboard Cards** | Total rapat bulan ini, selesai, sedang berlangsung, akan datang |
| **Tindak Lanjut Stats** | Jumlah TL selesai, sedang dikerjakan, belum dikerjakan (klik → modal daftar rapat) |
| **Chart** | Grafik tren rapat per bulan, distribusi jenis rapat |
| **Filter** | Bulan, tahun, satuan kerja, jenis rapat |

### 4.4 Import Specification

#### Format File

| Format | Ekstensi | Library |
|--------|----------|---------|
| Excel | .xlsx | Maatwebsite Excel (PhpSpreadsheet) |
| CSV | .csv | Maatwebsite Excel |

#### Proses Import

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    User->>FE: Click "Import"
    FE->>User: Show modal + template link
    User->>FE: Upload file (.xlsx/.csv)
    FE->>BE: POST /import with file
    BE->>BE: Validate format & headers
    BE->>BE: Validate each row
    alt Has errors
        BE-->>FE: Return error list per row
        FE-->>User: Show validation errors
    else All valid
        BE->>DB: Save data
        DB-->>BE: Success
        BE-->>FE: Return success count
        FE-->>User: Show success message
        FE->>FE: Refresh table
    end
```

#### Template Import

Setiap modul memiliki template Excel dengan header yang sesuai kolom database (menggunakan natural key untuk FK):

| nip_baru | nama | satuan_kerja_kode | tim_kerja_kode | jabatan | golongan | no_hp | alamat |
|----------|------|-------------------|----------------|---------|----------|-------|--------|
| 19900101... | John Doe | SK001 | TK001 | Staf | III/a | 081... | Jakarta |

### 4.5 Export Specification

#### Format File

| Format | Ekstensi | Library |
|--------|----------|---------|
| Excel | .xlsx | Maatwebsite Excel (PhpSpreadsheet) |

#### Proses Export

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    User->>FE: Click "Export"
    FE->>BE: POST /export with current filters
    BE->>DB: Query data (respect search/filter)
    DB-->>BE: Result set
    BE->>BE: Generate Excel file
    Note over BE: Human-readable FK values<br/>Formatted data
    BE-->>FE: Download file
    FE-->>User: File saved: {module}_{date}.xlsx
```

## 5. API Specification

### 5.1 Authentication

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| POST | `/api/auth/login` | Public | Login dengan email + password |
| POST | `/api/auth/logout` | Sanctum | Logout |
| GET | `/api/auth/profil` | Sanctum | Get profil user |
| PUT | `/api/auth/profil` | Sanctum | Update profil user |

#### Login Request
```json
POST /api/auth/login
{
  "email": "user@bps.go.id",
  "password": "password123"
}
```

#### Login Response
```json
{
  "token": "1|abc123...",
  "user": {
    "email": "user@bps.go.id",
    "pegawai": { ... },
    "role_names": ["perjadin-admin"]
  }
}
```

### 5.2 Dashboard

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/dashboard/home` | Sanctum | Statistik dashboard |
| GET | `/api/dashboard/stats` | Sanctum | Statistik detail |
| GET | `/api/dashboard/chart` | Sanctum | Data chart |
| GET | `/api/dashboard/rapat-today` | Sanctum | Rapat hari ini |
| GET | `/api/dashboard/travel-today` | Sanctum | Perjalanan dinas hari ini |

### 5.3 Master Data

Setiap modul master memiliki endpoint standar:

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/master/{resource}` | Sanctum | List data (dengan search & pagination) |
| POST | `/api/master/{resource}` | Sanctum | Create data |
| GET | `/api/master/{resource}/{natural_key}` | Sanctum | Detail data (menggunakan natural key) |
| PUT | `/api/master/{resource}/{natural_key}` | Sanctum | Update data |
| DELETE | `/api/master/{resource}/{natural_key}` | Sanctum | Delete data |
| POST | `/api/master/{resource}/import` | Sanctum | Import dari Excel/CSV |
| POST | `/api/master/{resource}/export` | Sanctum | Export ke Excel |
| GET | `/api/master/lookup/{resource}` | Sanctum | Lookup untuk dropdown |

#### Pegawai

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/master/pegawai` | Sanctum | List pegawai |
| POST | `/api/master/pegawai` | Sanctum | Create pegawai |
| GET | `/api/master/pegawai/{nip_baru}` | Sanctum | Detail pegawai |
| PUT | `/api/master/pegawai/{nip_baru}` | Sanctum | Update pegawai |
| DELETE | `/api/master/pegawai/{nip_baru}` | Sanctum | Delete pegawai |
| POST | `/api/master/pegawai/import` | Sanctum | Import Excel/CSV |
| POST | `/api/master/pegawai/export` | Sanctum | Export Excel |
| GET | `/api/master/lookup/pegawai` | Sanctum | Lookup untuk dropdown |

#### Satuan Kerja

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/master/satuan-kerja` | Sanctum | List satuan kerja |
| POST | `/api/master/satuan-kerja` | Sanctum | Create satuan kerja |
| GET | `/api/master/satuan-kerja/{kode}` | Sanctum | Detail satuan kerja |
| PUT | `/api/master/satuan-kerja/{kode}` | Sanctum | Update satuan kerja |
| DELETE | `/api/master/satuan-kerja/{kode}` | Sanctum | Delete satuan kerja |
| POST | `/api/master/satuan-kerja/import` | Sanctum | Import Excel/CSV |
| POST | `/api/master/satuan-kerja/export` | Sanctum | Export Excel |
| GET | `/api/master/lookup/satuan-kerja` | Sanctum | Lookup untuk dropdown |

#### Tim Kerja

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/master/tim-kerja` | Sanctum | List tim kerja |
| POST | `/api/master/tim-kerja` | Sanctum | Create tim kerja |
| GET | `/api/master/tim-kerja/{kode}` | Sanctum | Detail tim kerja |
| PUT | `/api/master/tim-kerja/{kode}` | Sanctum | Update tim kerja |
| DELETE | `/api/master/tim-kerja/{kode}` | Sanctum | Delete tim kerja |
| POST | `/api/master/tim-kerja/import` | Sanctum | Import Excel/CSV |
| POST | `/api/master/tim-kerja/export` | Sanctum | Export Excel |
| GET | `/api/master/lookup/tim-kerja` | Sanctum | Lookup untuk dropdown |

#### Mitra

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/master/mitra` | Sanctum | List mitra |
| POST | `/api/master/mitra` | Sanctum | Create mitra |
| GET | `/api/master/mitra/{nik_nip}` | Sanctum | Detail mitra |
| PUT | `/api/master/mitra/{nik_nip}` | Sanctum | Update mitra |
| DELETE | `/api/master/mitra/{nik_nip}` | Sanctum | Delete mitra |
| POST | `/api/master/mitra/import` | Sanctum | Import Excel/CSV |
| POST | `/api/master/mitra/export` | Sanctum | Export Excel |
| GET | `/api/master/lookup/mitra` | Sanctum | Lookup untuk dropdown |

#### Pengguna (User)

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/master/pengguna` | Sanctum | List pengguna |
| POST | `/api/master/pengguna` | Sanctum | Create pengguna |
| GET | `/api/master/pengguna/{email}` | Sanctum | Detail pengguna |
| PUT | `/api/master/pengguna/{email}` | Sanctum | Update pengguna |
| DELETE | `/api/master/pengguna/{email}` | Sanctum | Delete pengguna |
| POST | `/api/master/pengguna/import` | Sanctum | Import Excel/CSV |
| POST | `/api/master/pengguna/export` | Sanctum | Export Excel |
| GET | `/api/master/lookup/pengguna` | Sanctum | Lookup untuk dropdown |

#### Akun Zoom

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/master/akun-zoom` | Sanctum | List akun zoom |
| POST | `/api/master/akun-zoom` | Sanctum | Create akun zoom |
| GET | `/api/master/akun-zoom/{email}` | Sanctum | Detail akun zoom |
| PUT | `/api/master/akun-zoom/{email}` | Sanctum | Update akun zoom |
| DELETE | `/api/master/akun-zoom/{email}` | Sanctum | Delete akun zoom |
| POST | `/api/master/akun-zoom/import` | Sanctum | Import Excel/CSV |
| POST | `/api/master/akun-zoom/export` | Sanctum | Export Excel |
| GET | `/api/master/lookup/akun-zoom` | Sanctum | Lookup untuk dropdown |

#### POK

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/master/pok` | Sanctum | List POK |
| POST | `/api/master/pok` | Sanctum | Create POK |
| GET | `/api/master/pok/{kode_program}` | Sanctum | Detail POK |
| PUT | `/api/master/pok/{kode_program}` | Sanctum | Update POK |
| DELETE | `/api/master/pok/{kode_program}` | Sanctum | Delete POK |
| POST | `/api/master/pok/import` | Sanctum | Import Excel/CSV |
| POST | `/api/master/pok/export` | Sanctum | Export Excel |
| GET | `/api/master/lookup/pok` | Sanctum | Lookup untuk dropdown |

#### Akun Bank

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/master/bank-accounts` | Sanctum | List akun bank |
| POST | `/api/master/bank-accounts` | Sanctum | Create akun bank |
| GET | `/api/master/bank-accounts/{id}` | Sanctum | Detail akun bank |
| PUT | `/api/master/bank-accounts/{id}` | Sanctum | Update akun bank |
| DELETE | `/api/master/bank-accounts/{id}` | Sanctum | Delete akun bank |
| POST | `/api/master/bank-accounts/import` | Sanctum | Import Excel/CSV |
| POST | `/api/master/bank-accounts/export` | Sanctum | Export Excel |

#### Jabatan Perjalanan Dinas

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/master/perjadin/jabatan` | Sanctum | List jabatan |
| POST | `/api/master/perjadin/jabatan` | Sanctum | Create jabatan |
| GET | `/api/master/perjadin/jabatan/{id}` | Sanctum | Detail jabatan |
| PUT | `/api/master/perjadin/jabatan/{id}` | Sanctum | Update jabatan |
| DELETE | `/api/master/perjadin/jabatan/{id}` | Sanctum | Delete jabatan |
| POST | `/api/master/perjadin/jabatan/import` | Sanctum | Import Excel/CSV |
| POST | `/api/master/perjadin/jabatan/export` | Sanctum | Export Excel |

#### Ruangan Rapat

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/master/rapat-ruangan` | Sanctum | List ruangan |
| POST | `/api/master/rapat-ruangan` | Sanctum | Create ruangan |
| GET | `/api/master/rapat-ruangan/{id}` | Sanctum | Detail ruangan |
| PUT | `/api/master/rapat-ruangan/{id}` | Sanctum | Update ruangan |
| DELETE | `/api/master/rapat-ruangan/{id}` | Sanctum | Delete ruangan |
| POST | `/api/master/rapat-ruangan/import` | Sanctum | Import Excel/CSV |
| POST | `/api/master/rapat-ruangan/export` | Sanctum | Export Excel |
| GET | `/api/master/lookup/ruangan` | Sanctum | Lookup untuk dropdown |

### 5.4 Perjalanan Dinas

#### Permohonan

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/perjalanan-dinas/permohonan` | Sanctum | List permohonan |
| POST | `/api/perjalanan-dinas/permohonan` | Sanctum | Create permohonan |
| GET | `/api/perjalanan-dinas/permohonan/{slug}` | Sanctum | Detail permohonan |
| PUT | `/api/perjalanan-dinas/permohonan/{slug}` | Sanctum | Update permohonan |
| DELETE | `/api/perjalanan-dinas/permohonan/{slug}` | Sanctum | Delete permohonan |
| POST | `/api/perjalanan-dinas/permohonan/{slug}/submit` | Sanctum | Submit permohonan |
| POST | `/api/perjalanan-dinas/permohonan/{slug}/approve` | Sanctum | Approve permohonan |
| POST | `/api/perjalanan-dinas/permohonan/{slug}/reject` | Sanctum | Reject permohonan |
| POST | `/api/perjalanan-dinas/permohonan/{slug}/pelaksana` | Sanctum | Update pelaksana |
| POST | `/api/perjalanan-dinas/permohonan/{slug}/create-surat-tugas` | Sanctum | Generate surat tugas |

#### Surat Tugas

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/perjalanan-dinas/surat-tugas` | Sanctum | List surat tugas |
| POST | `/api/perjalanan-dinas/surat-tugas` | Sanctum | Create surat tugas |
| GET | `/api/perjalanan-dinas/surat-tugas/{slug}` | Sanctum | Detail surat tugas |
| PUT | `/api/perjalanan-dinas/surat-tugas/{slug}` | Sanctum | Update surat tugas |
| DELETE | `/api/perjalanan-dinas/surat-tugas/{slug}` | Sanctum | Delete surat tugas |
| GET | `/api/perjalanan-dinas/surat-tugas/last-number` | Sanctum | Nomor terakhir |
| POST | `/api/perjalanan-dinas/surat-tugas/{id}/upload` | Sanctum | Upload file |
| GET | `/api/perjalanan-dinas/surat-tugas/{id}/download` | Sanctum | Download file |
| GET | `/api/perjalanan-dinas/surat-tugas/{id}/generate-word` | Sanctum | Generate Word |

#### Pelaksana

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/perjalanan-dinas/surat-tugas/{surat_tugas}/pelaksana` | Sanctum | List pelaksana |
| POST | `/api/perjalanan-dinas/surat-tugas/{surat_tugas}/pelaksana` | Sanctum | Add pelaksana |
| GET | `/api/perjalanan-dinas/pelaksana/{id}` | Sanctum | Detail pelaksana |
| PUT | `/api/perjalanan-dinas/pelaksana/{id}` | Sanctum | Update pelaksana |
| DELETE | `/api/perjalanan-dinas/pelaksana/{id}` | Sanctum | Delete pelaksana |

#### Laporan

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/perjalanan-dinas/laporan` | Sanctum | List laporan |
| POST | `/api/perjalanan-dinas/laporan` | Sanctum | Create laporan |
| GET | `/api/perjalanan-dinas/laporan/{id}` | Sanctum | Detail laporan |
| PUT | `/api/perjalanan-dinas/laporan/{id}` | Sanctum | Update laporan |
| DELETE | `/api/perjalanan-dinas/laporan/{id}` | Sanctum | Delete laporan |
| GET | `/api/perjalanan-dinas/laporan/eligible/surat-tugas` | Sanctum | ST eligible for laporan |
| POST | `/api/perjalanan-dinas/laporan/{id}/approve` | Sanctum | Approve laporan |
| POST | `/api/perjalanan-dinas/laporan/{id}/finish` | Sanctum | Finish laporan |
| POST | `/api/perjalanan-dinas/laporan/{id}/upload` | Sanctum | Upload laporan PDF |
| GET | `/api/perjalanan-dinas/laporan/{id}/download` | Sanctum | Download laporan PDF |
| POST | `/api/perjalanan-dinas/laporan/{id}/upload-kwitansi` | Sanctum | Upload kwitansi |
| GET | `/api/perjalanan-dinas/laporan/{id}/download-kwitansi` | Sanctum | Download kwitansi |
| GET | `/api/perjalanan-dinas/laporan/{id}/generate` | Sanctum | Generate Word |
| GET | `/api/perjalanan-dinas/laporan/{id}/generate-pdf` | Sanctum | Generate PDF |

#### Laporan Foto

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| POST | `/api/perjalanan-dinas/laporan-foto` | Sanctum | Upload foto |
| DELETE | `/api/perjalanan-dinas/laporan-foto/{id}` | Sanctum | Delete foto |
| GET | `/api/perjalanan-dinas/laporan-foto/{id}/view` | Public | View foto (no auth) |

#### Rincian Biaya

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/perjalanan-dinas/rincian-biaya` | Sanctum | List rincian biaya |
| POST | `/api/perjalanan-dinas/rincian-biaya` | Sanctum | Create rincian biaya |
| GET | `/api/perjalanan-dinas/rincian-biaya/{id}` | Sanctum | Detail rincian biaya |
| PUT | `/api/perjalanan-dinas/rincian-biaya/{id}` | Sanctum | Update rincian biaya |
| DELETE | `/api/perjalanan-dinas/rincian-biaya/{id}` | Sanctum | Delete rincian biaya |

#### Tindak Lanjut

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/perjalanan-dinas/tindak-lanjut` | Sanctum | List tindak lanjut |
| POST | `/api/perjalanan-dinas/tindak-lanjut` | Sanctum | Create tindak lanjut |
| GET | `/api/perjalanan-dinas/tindak-lanjut/{id}` | Sanctum | Detail tindak lanjut |
| PUT | `/api/perjalanan-dinas/tindak-lanjut/{id}` | Sanctum | Update tindak lanjut |
| DELETE | `/api/perjalanan-dinas/tindak-lanjut/{id}` | Sanctum | Delete tindak lanjut |

#### Monitoring

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/perjalanan-dinas/monitoring/matriks` | Sanctum | Matriks perjalanan |
| GET | `/api/perjalanan-dinas/monitoring/kalender` | Sanctum | Kalender perjalanan |
| GET | `/api/perjalanan-dinas/monitoring/detail` | Sanctum | Detail monitoring |

#### Rekapitulasi

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/perjalanan-dinas/rekapitulasi/by-akun` | Sanctum | Rekap by akun |
| GET | `/api/perjalanan-dinas/rekapitulasi/by-akun/export` | Sanctum | Export rekap akun |
| GET | `/api/perjalanan-dinas/rekapitulasi/by-akun/download-zip` | Sanctum | Download ZIP bukti |
| GET | `/api/perjalanan-dinas/rekapitulasi/by-pegawai` | Sanctum | Rekap by pegawai |
| GET | `/api/perjalanan-dinas/rekapitulasi/by-pegawai/export` | Sanctum | Export rekap pegawai |
| GET | `/api/perjalanan-dinas/rekapitulasi/by-pegawai-detail` | Sanctum | Detail rekap pegawai |

### 5.5 Rapat

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/rapat/rooms` | Sanctum | List ruangan |
| POST | `/api/rapat/rooms` | Sanctum | Create ruangan |
| GET | `/api/rapat/rooms/{id}` | Sanctum | Detail ruangan |
| PUT | `/api/rapat/rooms/{id}` | Sanctum | Update ruangan |
| DELETE | `/api/rapat/rooms/{id}` | Sanctum | Delete ruangan |
| GET | `/api/rapat/rooms/lookup` | Sanctum | Lookup ruangan |
| POST | `/api/rapat/rooms/import` | Sanctum | Import ruangan |
| GET | `/api/rapat/bookings` | Sanctum | List booking |
| POST | `/api/rapat/bookings` | Sanctum | Create booking |
| GET | `/api/rapat/bookings/{id}` | Sanctum | Detail booking |
| PUT | `/api/rapat/bookings/{id}` | Sanctum | Update booking |
| DELETE | `/api/rapat/bookings/{id}` | Sanctum | Delete booking |
| GET | `/api/rapat/bookings/availability` | Sanctum | Cek ketersediaan |
| GET | `/api/rapat/bookings/schedule` | Sanctum | Jadwal kalender |
| POST | `/api/rapat/approvals/{id}/approve` | Sanctum | Approve booking |
| POST | `/api/rapat/approvals/{id}/reject` | Sanctum | Reject booking |
| POST | `/api/rapat/approvals/{id}/finish` | Sanctum | Finish booking |
| GET | `/api/rapat/documents` | Sanctum | List dokumen |
| POST | `/api/rapat/documents` | Sanctum | Upload dokumen (PJ/Notulis only) |
| GET | `/api/rapat/documents/{id}/download` | Sanctum | Download dokumen |
| DELETE | `/api/rapat/documents/{id}` | Sanctum | Delete dokumen |
| GET | `/api/rapat/tindak-lanjut` | Sanctum | List tindak lanjut |
| POST | `/api/rapat/tindak-lanjut` | Sanctum | Create tindak lanjut |
| GET | `/api/rapat/tindak-lanjut/{id}` | Sanctum | Detail tindak lanjut |
| PUT | `/api/rapat/tindak-lanjut/{id}` | Sanctum | Update tindak lanjut |
| DELETE | `/api/rapat/tindak-lanjut/{id}` | Sanctum | Delete tindak lanjut |
| GET | `/api/rapat/kalender` | Sanctum | Kalender rapat |
| GET | `/api/rapat/monitoring/stats` | Sanctum | Statistik monitoring |
| GET | `/api/rapat/monitoring/tindak-lanjut` | Sanctum | Rekap tindak lanjut |

### 5.6 Zoom

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/zoom/booking` | Sanctum | List booking |
| POST | `/api/zoom/booking` | Sanctum | Create booking |
| GET | `/api/zoom/booking/{id}` | Sanctum | Detail booking |
| PUT | `/api/zoom/booking/{id}` | Sanctum | Update booking |
| DELETE | `/api/zoom/booking/{id}` | Sanctum | Delete booking |
| POST | `/api/zoom/booking/{id}/approve` | Sanctum | Approve booking |
| POST | `/api/zoom/booking/{id}/reject` | Sanctum | Reject booking |

### 5.7 Dokumentasi

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/dokumentasi/panduan` | Sanctum | List panduan |
| POST | `/api/dokumentasi/panduan` | Sanctum | Create panduan |
| GET | `/api/dokumentasi/panduan/{id}` | Sanctum | Detail panduan |
| PUT | `/api/dokumentasi/panduan/{id}` | Sanctum | Update panduan |
| DELETE | `/api/dokumentasi/panduan/{id}` | Sanctum | Delete panduan |
| GET | `/api/dokumentasi/panduan/{id}/download` | Sanctum | Download panduan |
| GET | `/api/dokumentasi/panduan/{id}/view` | Sanctum | View panduan |
| GET | `/api/dokumentasi/diskusi` | Sanctum | List diskusi |
| POST | `/api/dokumentasi/diskusi` | Sanctum | Create diskusi |
| POST | `/api/dokumentasi/diskusi/{id}/reply` | Sanctum | Reply diskusi |
| POST | `/api/dokumentasi/diskusi/{id}/vote` | Sanctum | Vote diskusi |

### 5.8 Pengaturan

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| GET | `/api/pengaturan/aplikasi` | Sanctum | Get konfigurasi |
| POST | `/api/pengaturan/aplikasi` | Sanctum | Update konfigurasi |
| GET | `/api/pengaturan/roles` | Sanctum | List roles |
| POST | `/api/pengaturan/roles` | Sanctum | Create role |
| GET | `/api/pengaturan/roles/{id}` | Sanctum | Detail role |
| PUT | `/api/pengaturan/roles/{id}` | Sanctum | Update role |
| DELETE | `/api/pengaturan/roles/{id}` | Sanctum | Delete role |
| GET | `/api/pengaturan/roles/lookup` | Sanctum | Lookup roles |
| GET | `/api/pengaturan/permissions` | Sanctum | List permissions |
| POST | `/api/pengaturan/permissions` | Sanctum | Create permission |
| GET | `/api/pengaturan/backup` | Sanctum | List backup |
| POST | `/api/pengaturan/backup` | Sanctum | Create backup |
| POST | `/api/pengaturan/backup/restore` | Sanctum | Restore backup |
| GET | `/api/pengaturan/backup/{filename}/download` | Sanctum | Download backup |
| DELETE | `/api/pengaturan/backup/{filename}` | Sanctum | Delete backup |

## 6. Frontend Architecture

### 6.1 Routing Structure

```jsx
// App.jsx - Main routing
<Route path="/login" element={<Login />} />
<Route path="/" element={<ProtectedRoute />}>
  <Route index element={<Navigate to="/dashboard" replace />} />
  <Route path="dashboard" element={<DashboardHome />} />

  {/* Master Data */}
  <Route path="master/pegawai" element={<Pegawai />} />
  <Route path="master/satuan-kerja" element={<SatuanKerja />} />
  <Route path="master/tim-kerja" element={<TimKerja />} />
  <Route path="master/mitra" element={<Mitra />} />
  <Route path="master/pengguna" element={<Pengguna />} />
  <Route path="master/akun-zoom" element={<AkunZoom />} />
  <Route path="master/pok" element={<POK />} />
  <Route path="master/akun-bank" element={<AkunBank />} />
  <Route path="master/jabatan-perjadin" element={<JabatanPerjadin />} />
  <Route path="master/rapat-ruangan" element={<RapatRuangan />} />

  {/* Penugasan (Perjadin - Permohonan & Surat Tugas) */}
  <Route path="penugasan/permohonan" element={<Permohonan />} />
  <Route path="penugasan/permohonan/create" element={<PermohonanCreate />} />
  <Route path="penugasan/permohonan/edit/:nip_baru" element={<PermohonanEdit />} />
  <Route path="penugasan/permohonan/detail/:nip_baru" element={<PermohonanDetail />} />
  <Route path="penugasan/permohonan/verify/:nip_baru" element={<PermohonanVerify />} />
  <Route path="penugasan/surat-tugas" element={<SuratTugas />} />
  <Route path="penugasan/surat-tugas/create" element={<SuratTugasCreate />} />
  <Route path="penugasan/surat-tugas/edit/:slug" element={<SuratTugasEdit />} />
  <Route path="penugasan/surat-tugas/view/:slug" element={<SuratTugasDetail />} />

  {/* Perjalanan Dinas */}
  <Route path="perjalanan-dinas/laporan" element={<Laporan />} />
  <Route path="perjalanan-dinas/rincian-biaya" element={<RincianBiaya />} />

  {/* Rapat */}
  <Route path="rapat/booking" element={<RapatBooking />} />
  <Route path="rapat/booking/create" element={<RapatBookingCreate />} />
  <Route path="rapat/tindak-lanjut" element={<RapatTindakLanjut />} />
  <Route path="rapat/kalender" element={<RapatKalender />} />
  <Route path="rapat/monitoring" element={<RapatMonitoring />} />

  {/* Zoom */}
  <Route path="zoom/booking" element={<ZoomBooking />} />

  {/* Dokumentasi */}
  <Route path="dokumentasi/panduan" element={<Panduan />} />
  <Route path="dokumentasi/diskusi" element={<Diskusi />} />

  {/* Monitoring */}
  <Route path="monitoring/matriks" element={<Matriks />} />
  <Route path="monitoring/kalender" element={<Kalender />} />

  {/* Pengaturan */}
  <Route path="pengaturan/aplikasi" element={<PengaturanAplikasi />} />
  <Route path="pengaturan/roles" element={<PengaturanRoles />} />
  <Route path="pengaturan/backup-restore" element={<BackupRestore />} />
</Route>
```

### 6.2 Component Architecture

#### Layout Components

```mermaid
graph TB
    APP[App]
    AUTH[AuthContext.Provider]
    ROUTER[BrowserRouter]
    LOGIN["/login → Login Page (no layout)"]
    PROTECTED[ProtectedRoute]
    LAYOUT[Layout]
    HEADER[Header<br/>user info, logout]
    SIDEBAR[Sidebar<br/>navigation menu]
    MAIN[Main Content<br/>Outlet]
    PAGE[Page Component]

    APP --> AUTH
    AUTH --> ROUTER
    ROUTER --> LOGIN
    ROUTER --> PROTECTED
    PROTECTED --> LAYOUT
    LAYOUT --> HEADER
    LAYOUT --> SIDEBAR
    LAYOUT --> MAIN
    MAIN --> PAGE
```

#### Reusable Components

| Component | Props | Deskripsi |
|-----------|-------|-----------|
| `DataTable` | `columns, data, loading, search, onSearch, onView, onEdit, onDelete, pagination, actions` | Tabel data dengan pagination, sorting, search, dan aksi per row |
| `Modal` | `isOpen, onClose, title, children, size` | Modal dialog |
| `Button` | `variant, size, disabled, onClick, children` | Tombol dengan varian (primary, secondary, danger) |
| `Input` | `type, value, onChange, label, error, placeholder` | Input field |
| `Select` | `value, onChange, options, label, error, searchable` | Dropdown/select |
| `Badge` | `variant, children` | Badge status (draft, approved, rejected) |
| `Card` | `title, children, actions` | Card container |
| `FileUpload` | `accept, onChange, maxSize, label` | File upload dengan preview |
| `RichTextEditor` | `value, onChange, placeholder` | Rich text editor (Lexical/Slate) |
| `Chart` | `type, data, options` | Chart wrapper (ApexCharts) |
| `MultiStepForm` | `steps, currentStep, onNext, onPrev, onComplete` | Multi-step form wizard |

### 6.3 Master Page Pattern (Standardized)

Setiap halaman master mengikuti pattern yang sama:

```jsx
// pages/master/Pegawai.jsx — Pattern standar untuk semua halaman master
export default function Pegawai() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showImport, setShowImport] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await masterService.getPegawai({ search, page });
      setData(response.data);
    } catch (error) {
      Swal.fire('Error', 'Gagal memuat data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [search, page]);

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Hapus Data?',
      text: `Data ${row.nama} akan dihapus`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus',
    });
    if (result.isConfirmed) {
      await masterService.deletePegawai(row.nip_baru);
      Swal.fire('Berhasil', 'Data berhasil dihapus', 'success');
      fetchData();
    }
  };

  const handleExport = async () => {
    const response = await masterService.exportPegawai({ search });
    downloadBlob(response.data, `pegawai_${formatDate(new Date())}.xlsx`);
  };

  const handleImport = async (file) => {
    await masterService.importPegawai(file);
    Swal.fire('Berhasil', 'Data berhasil diimport', 'success');
    setShowImport(false);
    fetchData();
  };

  const columns = [
    { key: 'nip_baru', label: 'NIP Baru' },
    { key: 'nama', label: 'Nama' },
    { key: 'satuan_kerja_nama', label: 'Satuan Kerja' },
    { key: 'tim_kerja_nama', label: 'Tim Kerja' },
    { key: 'jabatan', label: 'Jabatan' },
    { key: 'golongan', label: 'Golongan' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Pegawai</h1>

      {/* Toolbar: Search (kiri) + Import, Export, Tambah (kanan) */}
      <div className="mb-4 flex justify-between items-center">
        {/* Kiri: Search */}
        <div className="w-72">
          <Input
            type="text"
            placeholder="Cari NIP, Nama, atau Jabatan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Kanan: Import, Export, Tambah (urutan tetap) */}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setShowImport(true)}>
            <Upload className="w-4 h-4 mr-1" /> Import
          </Button>
          <Button variant="secondary" onClick={handleExport}>
            <Download className="w-4 h-4 mr-1" /> Export
          </Button>
          <Button onClick={() => navigate('/master/pegawai/create')}>
            <Plus className="w-4 h-4 mr-1" /> Tambah
          </Button>
        </div>
      </div>

      {/* Tabel dengan aksi per row */}
      <DataTable
        columns={columns}
        data={data.data}
        loading={loading}
        onView={(row) => navigate(`/master/pegawai/detail/${row.nip_baru}`)}
        onEdit={(row) => navigate(`/master/pegawai/edit/${row.nip_baru}`)}
        onDelete={handleDelete}
        pagination={{ current: data.current_page, total: data.last_page }}
      />

      {/* Modal Import */}
      {showImport && (
        <ImportModal
          isOpen={showImport}
          onClose={() => setShowImport(false)}
          onImport={handleImport}
          templateUrl="/templates/pegawai.xlsx"
          acceptedFormats=".xlsx,.csv"
        />
      )}
    </div>
  );
}
```

#### DataTable Component

```jsx
// components/UI/DataTable.jsx
export default function DataTable({
  columns,
  data,
  loading,
  onView,
  onEdit,
  onDelete,
  pagination,
}) {
  if (loading) return <LoadingSpinner />;
  if (!data || data.length === 0) return <EmptyState />;

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-gray-50">
            {columns.map(col => (
              <th key={col.key} className="px-4 py-3 text-left text-sm font-semibold">
                {col.label}
              </th>
            ))}
            <th className="px-4 py-3 text-left text-sm font-semibold">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={row.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
              {columns.map(col => (
                <td key={col.key} className="px-4 py-3 text-sm">
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
              <td className="px-4 py-3">
                <div className="flex gap-1">
                  <button
                    onClick={() => onView(row)}
                    className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                    title="Detail"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onEdit(row)}
                    className="p-1 text-yellow-600 hover:bg-yellow-50 rounded"
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDelete(row)}
                    className="p-1 text-red-600 hover:bg-red-50 rounded"
                    title="Hapus"
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {pagination && (
        <Pagination
          current={pagination.current}
          total={pagination.total}
          onPageChange={pagination.onPageChange}
        />
      )}
    </div>
  );
}
```

### 6.4 State Management

#### Auth Context

```jsx
// contexts/AuthContext.jsx
const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    const { token, user } = response.data;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setToken(token);
    setUser(user);
  };

  const logout = async () => {
    await api.post('/auth/logout');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const value = { user, token, login, logout, loading };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
```

#### API Service Pattern

```jsx
// services/api.js - Base axios instance
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor: attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
```

#### Module Services

```jsx
// services/master.js
import api from './api';

export const masterService = {
  // Pegawai
  getPegawai: (params) => api.get('/master/pegawai', { params }),
  getPegawaiDetail: (nip_baru) => api.get(`/master/pegawai/${nip_baru}`),
  createPegawai: (data) => api.post('/master/pegawai', data),
  updatePegawai: (nip_baru, data) => api.put(`/master/pegawai/${nip_baru}`, data),
  deletePegawai: (nip_baru) => api.delete(`/master/pegawai/${nip_baru}`),
  importPegawai: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/master/pegawai/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  exportPegawai: (params) => api.post('/master/pegawai/export', params, {
    responseType: 'blob',
  }),
  lookupPegawai: () => api.get('/master/lookup/pegawai'),

  // Satuan Kerja
  getSatuanKerja: (params) => api.get('/master/satuan-kerja', { params }),
  getSatuanKerjaDetail: (kode) => api.get(`/master/satuan-kerja/${kode}`),
  createSatuanKerja: (data) => api.post('/master/satuan-kerja', data),
  updateSatuanKerja: (kode, data) => api.put(`/master/satuan-kerja/${kode}`, data),
  deleteSatuanKerja: (kode) => api.delete(`/master/satuan-kerja/${kode}`),
  importSatuanKerja: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/master/satuan-kerja/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  exportSatuanKerja: (params) => api.post('/master/satuan-kerja/export', params, {
    responseType: 'blob',
  }),
  lookupSatuanKerja: () => api.get('/master/lookup/satuan-kerja'),

  // ... (pattern serupa untuk modul master lainnya)
};
```

### 6.5 Form Page Pattern

```jsx
// pages/master/PegawaiCreate.jsx
export default function PegawaiCreate() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nip_baru: '',
    nama: '',
    satuan_kerja_kode: '',
    tim_kerja_kode: '',
    jabatan: '',
    golongan: '',
    no_hp: '',
    alamat: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [satuanKerjaOptions, setSatuanKerjaOptions] = useState([]);
  const [timKerjaOptions, setTimKerjaOptions] = useState([]);

  useEffect(() => {
    masterService.lookupSatuanKerja().then(res => setSatuanKerjaOptions(res.data));
  }, []);

  useEffect(() => {
    if (form.satuan_kerja_kode) {
      masterService.lookupTimKerja({ satuan_kerja_kode: form.satuan_kerja_kode })
        .then(res => setTimKerjaOptions(res.data));
    }
  }, [form.satuan_kerja_kode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await masterService.createPegawai(form);
      Swal.fire('Berhasil', 'Data pegawai berhasil ditambahkan', 'success');
      navigate('/master/pegawai');
    } catch (error) {
      if (error.response?.status === 422) {
        setErrors(error.response.data.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h1 className="text-2xl font-bold mb-4">Tambah Pegawai</h1>

      <Input
        label="NIP Baru"
        value={form.nip_baru}
        onChange={(e) => setForm({ ...form, nip_baru: e.target.value })}
        error={errors.nip_baru}
      />

      <Input
        label="Nama"
        value={form.nama}
        onChange={(e) => setForm({ ...form, nama: e.target.value })}
        error={errors.nama}
      />

      <Select
        label="Satuan Kerja"
        value={form.satuan_kerja_kode}
        onChange={(value) => setForm({ ...form, satuan_kerja_kode: value, tim_kerja_kode: '' })}
        options={satuanKerjaOptions}
        error={errors.satuan_kerja_kode}
      />

      <Select
        label="Tim Kerja"
        value={form.tim_kerja_kode}
        onChange={(value) => setForm({ ...form, tim_kerja_kode: value })}
        options={timKerjaOptions}
        error={errors.tim_kerja_kode}
      />

      <div className="flex gap-2 mt-4">
        <Button type="submit" loading={loading}>Simpan</Button>
        <Button type="button" variant="secondary" onClick={() => navigate(-1)}>Batal</Button>
      </div>
    </form>
  );
}
```

### 6.6 Multi-Step Form Pattern (Rapat Booking)

```jsx
// pages/rapat/BookingCreate.jsx
export default function RapatBookingCreate() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    // Step 1
    nama_kegiatan: '',
    jenis_rapat: 'offline',
    tanggal: '',
    waktu_mulai: '',
    waktu_selesai: '',
    jumlah_peserta: '',
    rapat_room_id: '',
    zoom_account_id: '',
    // Step 2
    penanggung_jawab_nip_baru: '',
    pemimpin_rapat_nip_baru: '',
    notulis_nip_baru: '',
    snack_corner: false,
    snack_box: false,
    kopi_teh: false,
  });

  const steps = [
    { number: 1, title: 'Informasi Dasar' },
    { number: 2, title: 'Petugas & Konsumsi' },
    { number: 3, title: 'Konfirmasi' },
  ];

  const handleNext = () => setStep(step + 1);
  const handlePrev = () => setStep(step - 1);

  const handleSubmit = async () => {
    await rapatService.createBooking(form);
    Swal.fire('Berhasil', 'Booking rapat berhasil diajukan', 'success');
    navigate('/rapat/booking');
  };

  return (
    <div>
      <MultiStepForm steps={steps} currentStep={step} />

      {step === 1 && <Step1 form={form} setForm={setForm} onNext={handleNext} />}
      {step === 2 && <Step2 form={form} setForm={setForm} onNext={handleNext} onPrev={handlePrev} />}
      {step === 3 && <Step3 form={form} onPrev={handlePrev} onSubmit={handleSubmit} />}
    </div>
  );
}
```

### 6.7 Tindak Lanjut Rapat Pattern

```jsx
// pages/rapat/TindakLanjut.jsx
export default function RapatTindakLanjut() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterBulan, setFilterBulan] = useState('');
  const [showDetail, setShowDetail] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await rapatService.getTindakLanjut({ 
        status: filterStatus, 
        bulan: filterBulan 
      });
      setData(response.data);
    } catch (error) {
      Swal.fire('Error', 'Gagal memuat data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [filterStatus, filterBulan]);

  const columns = [
    { key: 'rapat_nama', label: 'Rapat' },
    { key: 'tanggal', label: 'Tanggal' },
    { key: 'uraian', label: 'Uraian TL' },
    { key: 'penanggung_jawab_nama', label: 'PJ' },
    { key: 'deadline', label: 'Deadline' },
    { 
      key: 'status', 
      label: 'Status',
      render: (val) => <StatusBadge status={val} />
    },
    { 
      key: 'progress', 
      label: 'Progress',
      render: (val) => <ProgressBar value={val} />
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Tindak Lanjut Rapat</h1>

      {/* Filters */}
      <div className="mb-4 flex gap-4">
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">Semua Status</option>
          <option value="belum">Belum Dikerjakan</option>
          <option value="sedang">Sedang Dikerjakan</option>
          <option value="selesai">Selesai</option>
        </select>
        <input 
          type="month" 
          value={filterBulan} 
          onChange={(e) => setFilterBulan(e.target.value)} 
        />
      </div>

      <DataTable
        columns={columns}
        data={data}
        onRowClick={(row) => setShowDetail(row)}
      />

      {showDetail && (
        <Modal onClose={() => setShowDetail(null)}>
          <RapatDetail rapatId={showDetail.rapat_booking_id} />
          <TindakLanjutList rapatId={showDetail.rapat_booking_id} />
        </Modal>
      )}
    </div>
  );
}
```

### 6.8 Monitoring Rapat Pattern

```jsx
// pages/rapat/Monitoring.jsx
export default function RapatMonitoring() {
  const [stats, setStats] = useState({});
  const [tindakLanjutStats, setTindakLanjutStats] = useState({});
  const [showModal, setShowModal] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [statsRes, tlRes] = await Promise.all([
      rapatService.getMonitoringStats(),
      rapatService.getMonitoringTindakLanjut()
    ]);
    setStats(statsRes.data);
    setTindakLanjutStats(tlRes.data);
  };

  const handleStatClick = (type) => {
    setShowModal(type);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Monitoring Rapat</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard 
          title="Total Rapat Bulan Ini" 
          value={stats.total} 
          onClick={() => handleStatClick('total')}
        />
        <StatCard 
          title="Selesai" 
          value={stats.finished} 
          color="green"
          onClick={() => handleStatClick('finished')}
        />
        <StatCard 
          title="Sedang Berlangsung" 
          value={stats.ongoing} 
          color="blue"
          onClick={() => handleStatClick('ongoing')}
        />
        <StatCard 
          title="Akan Datang" 
          value={stats.upcoming} 
          color="orange"
          onClick={() => handleStatClick('upcoming')}
        />
      </div>

      {/* Tindak Lanjut Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard 
          title="TL Selesai" 
          value={tindakLanjutStats.selesai} 
          color="green"
          onClick={() => handleStatClick('tl-selesai')}
        />
        <StatCard 
          title="TL Sedang Dikerjakan" 
          value={tindakLanjutStats.sedang} 
          color="blue"
          onClick={() => handleStatClick('tl-sedang')}
        />
        <StatCard 
          title="TL Belum Dikerjakan" 
          value={tindakLanjutStats.belum} 
          color="gray"
          onClick={() => handleStatClick('tl-belum')}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-4">
        <ChartCard title="Tren Rapat per Bulan">
          <LineChart data={stats.trend} />
        </ChartCard>
        <ChartCard title="Distribusi Jenis Rapat">
          <PieChart data={stats.jenisDistribution} />
        </ChartCard>
      </div>

      {/* Modal for detail */}
      {showModal && (
        <RapatListModal 
          type={showModal} 
          onClose={() => setShowModal(null)} 
        />
      )}
    </div>
  );
}
```

## 7. Business Logic & Services

### 7.1 Auth Flow

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database
    participant LS as localStorage

    User->>FE: Enter email + password
    FE->>BE: POST /api/auth/login
    BE->>DB: Validate credentials
    DB-->>BE: User data
    BE->>BE: Create Sanctum token
    BE-->>FE: { token, user }
    FE->>LS: Store token + user
    FE-->>User: Redirect to dashboard

    Note over User,LS: Subsequent Requests
    User->>FE: Navigate/Action
    FE->>LS: Get token
    LS-->>FE: Token
    FE->>BE: Request + Authorization header
    BE-->>FE: Response

    Note over User,LS: 401 Handling
    BE-->>FE: 401 Unauthorized
    FE->>LS: Clear token + user
    FE-->>User: Redirect to /login
```

#### SSO Flow (BPS Keycloak)

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant BE as Backend
    participant SSO as SSO BPS (Keycloak)
    participant DB as Database
    participant LS as localStorage

    User->>FE: Click "Login with SSO"
    FE->>BE: GET /auth/sso/redirect
    BE-->>FE: auth_url
    FE->>SSO: Redirect to Keycloak
    User->>SSO: Authenticate
    SSO->>FE: Callback with auth code
    FE->>BE: GET /auth/sso/callback?code=...
    BE->>SSO: Exchange code for access token
    SSO-->>BE: Access token + user info
    BE->>DB: Match email with Pegawai
    DB-->>BE: Pegawai data
    BE->>BE: Create Sanctum token
    BE->>FE: Redirect with token
    FE->>LS: Store token + user
    FE-->>User: Redirect to dashboard
```

### 7.2 Perjalanan Dinas Workflow

```mermaid
stateDiagram-v2
    [*] --> Permohonan_Draft

    state "PERMOHONAN" as P {
        Permohonan_Draft --> Permohonan_Submitted: Creator submit
        Permohonan_Draft --> [*]: Creator edit/delete
        Permohonan_Submitted --> Permohonan_Approved: Admin approve
        Permohonan_Submitted --> Permohonan_Rejected: Admin reject
    }

    state "SURAT TUGAS" as ST {
        ST_Draft --> ST_Created: Admin generate
        ST_Draft --> [*]: Creator edit/delete
        ST_Created --> [*]: Admin edit/delete
    }

    state "LAPORAN" as L {
        Laporan_Draft --> Laporan_Submit: Creator/ pelaksana submit
        Laporan_Draft --> [*]: Creator/ pelaksana edit
        Laporan_Submit --> Laporan_Approved: Admin approve
        Laporan_Submit --> Laporan_Rejected: Admin reject
        Laporan_Approved --> Laporan_Finish: Admin finish
    }

    Permohonan_Approved --> ST_Draft: create-surat-tugas
    ST_Created --> Laporan_Draft: create laporan
    Laporan_Finish --> [*]: upload kwitansi / SELESAI
```

#### Status Transition Rules

**Permohonan:**
| From | To | Allowed By |
|------|----|------------|
| draft | submitted | Creator |
| draft | (edit/delete) | Creator |
| submitted | approved | perjadin-admin, perjadin-superadmin, general-superadmin |
| submitted | rejected | perjadin-admin, perjadin-superadmin, general-superadmin |
| approved | (create surat tugas) | perjadin-admin, perjadin-superadmin, general-superadmin |

**Surat Tugas:**
| From | To | Allowed By |
|------|----|------------|
| draft | created | perjadin-admin, perjadin-superadmin, general-superadmin |
| draft | (edit/delete) | Creator, admin roles |
| created | (edit/delete) | perjadin-admin, perjadin-superadmin, general-superadmin |

**Laporan:**
| From | To | Allowed By |
|------|----|------------|
| draft | submit | Creator, pelaksana |
| draft | (edit) | Creator, pelaksana |
| submit | approved | perjadin-admin, perjadin-superadmin, general-superadmin |
| submit | rejected | perjadin-admin, perjadin-superadmin, general-superadmin |
| approved | finish | perjadin-admin, perjadin-superadmin, general-superadmin |

### 7.3 Rapat Booking Workflow

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Pending: rapat-operator submit booking
    
    Pending --> AwaitingApproval: System route notification
    AwaitingApproval --> Approved: All required operators approve
    AwaitingApproval --> Rejected: Any operator rejects
    
    Approved --> Finished: rapat-pimpinan mark selesai
    
    state "NOTIFICATION ROUTING" as NR {
        [*] --> OnlineOnly: jenis_rapat = online
        [*] --> OfflineOnly: jenis_rapat = offline
        [*] --> Both: jenis_rapat = hybrid
        
        OnlineOnly --> OperatorTI: Notif ke rapat-operator-ti
        OfflineOnly --> OperatorUmum: Notif ke rapat-operator-umum
        Both --> OperatorTI: Notif ke rapat-operator-ti
        Both --> OperatorUmum: Notif ke rapat-operator-umum
    }
    
    Pending --> NR
    
    state "DOCUMENT UPLOAD" as DU {
        [*] --> UploadDokumen: Hanya PJ & Notulis
        UploadDokumen --> SubmitNotulen: Submit notulensi
        SubmitNotulen --> BuatTL: Buat tindak lanjut
    }
    
    Finished --> DU
    DU --> [*]
```

#### Approval Routing Based on Rapat Type

| Jenis Rapat | Operator yang Menerima Notif | Tugas Verifikasi |
|-------------|-------------------------------|------------------|
| Online | rapat-operator-ti | Cek ketersediaan Zoom, buat meeting link |
| Offline | rapat-operator-umum | Cek ketersediaan ruangan, approve jika kosong |
| Hybrid | rapat-operator-ti DAN rapat-operator-umum | Keduanya verifikasi masing-masing aspek |

#### Document Upload & Tindak Lanjut

| Aksi | Role yang Diizinkan | Timing |
|------|---------------------|--------|
| Upload dokumen (undangan, daftar hadir, dll) | rapat-pimpinan, rapat-notulis | Setelah rapat selesai |
| Submit notulensi | rapat-pimpinan, rapat-notulis | Setelah rapat selesai |
| Buat tindak lanjut | rapat-pimpinan, rapat-notulis | Setelah submit notulensi |

#### Rapat Role Permissions Matrix

| Permission | rapat-superadmin | rapat-admin | rapat-kepala | rapat-pimpinan | rapat-notulis | rapat-operator-ti | rapat-operator-umum | rapat-operator |
|------------|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| View semua booking | ✓ | ✓ | ✓ | - | - | - | - | ✓ (milik sendiri) |
| Buat booking | ✓ | ✓ | - | - | - | - | - | ✓ |
| Approve/Reject booking | ✓ | ✓ | ✓ | - | - | ✓ (bagian TI) | ✓ (bagian umum) | - |
| Mark selesai | ✓ | ✓ | - | ✓ | - | - | - | - |
| Upload dokumen | ✓ | ✓ | - | ✓ | ✓ | - | - | - |
| Submit notulensi | ✓ | ✓ | - | ✓ | ✓ | - | - | - |
| Buat tindak lanjut | ✓ | ✓ | - | ✓ | ✓ | - | - | - |
| Monitoring & rekap | ✓ | ✓ | ✓ | - | - | - | - | - |
| Kelola ruangan | ✓ | ✓ | - | - | - | - | - | - |

### 7.4 Document Generation

#### Surat Tugas (Word via OpenTBS)

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant BE as Backend
    participant TPL as Template (surat-tugas.docx)
    participant TBS as OpenTBS

    User->>FE: Click "Generate Word"
    FE->>BE: GET /surat-tugas/{id}/generate-word
    BE->>TPL: Load Word template
    BE->>TBS: Merge data into template
    Note over TBS: Nomor surat, Tanggal<br/>Judul, Tujuan, Pelaksana<br/>Menimbang, Mengingat, Dasar
    TBS-->>BE: Generated .docx
    BE-->>FE: Download .docx file
    FE-->>User: File downloaded
```

#### Laporan PDF (via mPDF)

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database
    participant PDF as mPDF

    User->>FE: Click "Generate PDF"
    FE->>BE: GET /laporan/{id}/generate-pdf
    BE->>DB: Load data
    Note over DB: Surat Tugas info<br/>Pelaksana list<br/>Rincian Biaya<br/>Laporan details
    DB-->>BE: Data
    BE->>PDF: Render HTML template
    PDF-->>BE: PDF output
    BE-->>FE: Download PDF
    FE-->>User: File downloaded
```

#### Rincian Biaya PDF (via mPDF + OpenTBS)

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database
    participant GEN as PDF Generator

    User->>FE: Click "Generate Rincian Biaya"
    FE->>User: Open modal SPD input
    User->>FE: Input spd_no, spd_tanggal
    FE->>BE: GET /rincian-biaya/{slug}/generate-pdf
    BE->>DB: Load data + jabatan
    DB-->>BE: Data lengkap
    BE->>GEN: Generate PDF
    Note over GEN: Currency alignment<br/>Dynamic calculation<br/>Terbilang row<br/>PPK auto selection<br/>Bank details box
    GEN-->>BE: File (ZIP/PDF/DOCX)
    BE-->>FE: Download file
    FE-->>User: File downloaded
```

#### PPK Selection Logic

```php
// In RincianBiaya PDF generation
$kodeAnggaran = $laporan->suratTugas->anggaran; // e.g., "521211-GG-..."

if (str_contains($kodeAnggaran, 'GG')) {
    $ppk = $jabatan->ppk_ppis; // Use PPK PPIS
} elseif (str_contains($kodeAnggaran, 'WA')) {
    $ppk = $jabatan->ppk_dukman; // Use PPK Dukman
}
```

### 7.5 Two-Way Sync: Permohonan <-> Surat Tugas

```mermaid
sequenceDiagram
    participant P as Permohonan
    participant ST as Surat Tugas

    Note over P: Permohonan Updated
    P->>P: Check if Surat Tugas exists
    alt Surat Tugas exists
        P->>ST: Sync fields
        Note over ST: judul, tujuan, anggaran<br/>output_kegiatan, menimbang<br/>mengingat, pelaksanas
    end

    Note over ST: Surat Tugas Updated
    ST->>ST: Check if permohonan_id exists
    alt Linked to Permohonan
        ST->>P: Sync fields back
        Note over P: judul, tujuan, anggaran<br/>output_kegiatan, menimbang<br/>mengingat, pelaksanas
    end
```

### 7.6 Room Availability Check

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    User->>FE: Select date & time range
    FE->>BE: GET /rapat/bookings/availability
    Note over BE: Params: room_id, tanggal<br/>waktu_mulai, waktu_selesai
    BE->>DB: Check overlapping bookings
    Note over DB: Same room, same date<br/>Overlapping time<br/>Status != rejected
    DB-->>BE: { available, conflicts }
    BE-->>FE: Response
    alt Not available
        FE-->>User: Show warning
    else Available
        FE-->>User: Allow booking
    end
```

## 8. Security Implementation

### 8.1 Authentication

- **Sanctum Token**: Bearer token in `Authorization` header
- **Token Storage**: localStorage on frontend
- **Token Expiry**: Configurable (default: no expiry, revoke on logout)
- **CSRF Protection**: Sanctum cookie-based for SPA

### 8.2 Authorization (RBAC)

```php
// Middleware approach in controllers
public function __construct()
{
    $this->middleware('permission:view-pegawai')->only(['index', 'show']);
    $this->middleware('permission:create-pegawai')->only(['store']);
    $this->middleware('permission:update-pegawai')->only(['update']);
    $this->middleware('permission:delete-pegawai')->only(['destroy']);
}

// Or in route definitions
Route::middleware(['auth:sanctum', 'can:manage-pegawai'])->group(function () {
    Route::apiResource('pegawai', PegawaiController::class);
});
```

### 8.3 Role Hierarchy

```mermaid
graph TD
    SA[general-superadmin]
    SA --> PSA[perjadin-superadmin]
    PSA --> PA[perjadin-admin]
    SA --> RSA[rapat-superadmin]
    RSA --> RA[rapat-admin]
    RSA --> RK[rapat-kepala]
    RSA --> RP[rapat-pimpinan]
    RSA --> RN[rapat-notulis]
    RSA --> ROTI[rapat-operator-ti]
    RSA --> ROUM[rapat-operator-umum]
    RSA --> RO[rapat-operator]
    SA --> ZSA[zoom-superadmin]
    ZSA --> ZA[zoom-admin]
    SA --> DSA[dokumentasi-superadmin]
    DSA --> DA[dokumentasi-admin]
```

#### Rapat Role Definitions

| Role | Deskripsi | Akses Utama |
|------|-----------|-------------|
| rapat-superadmin | Admin tertinggi modul rapat | Semua akses, manajemen role & pengaturan |
| rapat-admin | Admin operasional rapat | Kelola booking, approve/reject, monitoring |
| rapat-kepala | Kepala satuan kerja | View semua rapat, approval final |
| rapat-pimpinan | Pimpinan rapat | Upload dokumen, submit notulensi, buat tindak lanjut |
| rapat-notulis | Pembuat notulensi rapat | Upload dokumen, submit notulensi |
| rapat-operator-ti | Operator teknis (Zoom/IT) | Verifikasi Zoom, buat meeting link (online/hybrid) |
| rapat-operator-umum | Operator umum (ruangan/konsumsi) | Verifikasi ruangan & konsumsi (offline/hybrid) |
| rapat-operator | Pengaju/penyelenggara rapat | Buat booking, lihat status, upload dokumen (jika PJ/notulis) |

### 8.4 File Upload Security

```php
// Validation rules
'file' => 'required|file|mimes:pdf,doc,docx,jpg,jpeg,png,xlsx,csv|max:10240', // 10MB max

// Storage
- Files stored in storage/app/public/
- Symlink: public/storage -> storage/app/public
- File names: sanitized + unique ID
- Access control: middleware checks permission before serving file
```

### 8.5 SSO SSL Handling

```php
// In SsoController
$client = new Client([
    'verify' => app()->environment('production'), // false in local, true in production
]);
```

## 9. Performance Considerations

### 9.1 Caching Strategy

| Data | Cache Duration | Method |
|------|---------------|--------|
| Lookup data (satuan kerja, tim kerja) | 1 hour | Laravel Cache |
| Dashboard stats | 5 minutes | Laravel Cache |
| Room availability | 1 minute | Laravel Cache |
| App settings | 24 hours | Laravel Cache |

### 9.2 Pagination

- All list endpoints use pagination
- Default: 15 items per page
- Configurable via `?per_page=` query parameter
- Returns: `{ data: [...], current_page, last_page, total, per_page }`

## 10. Error Handling

### 10.1 API Error Response Format

```json
{
  "message": "Validation failed",
  "errors": {
    "email": ["The email field is required."],
    "password": ["The password field is required."]
  }
}
```

### 10.2 HTTP Status Codes

| Code | Usage |
|------|-------|
| 200 | Success (GET, PUT, PATCH) |
| 201 | Created (POST) |
| 400 | Bad Request |
| 401 | Unauthorized (invalid/expired token) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Not Found |
| 422 | Validation Error |
| 500 | Internal Server Error |

### 10.3 Frontend Error Handling

```jsx
// Global error handler in axios interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login
    } else if (error.response?.status === 403) {
      Swal.fire('Akses Ditolak', 'Anda tidak memiliki izin', 'error');
    } else if (error.response?.status === 422) {
      // Return validation errors to form
      throw error;
    } else {
      Swal.fire('Error', 'Terjadi kesalahan', 'error');
    }
    return Promise.reject(error);
  }
);
```

## 11. Deployment

### 11.1 Environment Variables

#### Backend (.env)

```env
APP_NAME=GAWI
APP_ENV=production
APP_KEY=base64:...
APP_DEBUG=false
APP_URL=https://gawi.bps.go.id

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=gawi_db
DB_USERNAME=gawi_user
DB_PASSWORD=secure_password

SUPERADMIN_EMAIL=admin@bps.go.id
SUPERADMIN_PASS=secure_password
SUPERADMIN_ROLES=general-superadmin,perjadin-superadmin,rapat-superadmin,zoom-superadmin,dokumentasi-superadmin

SSO_BPS_CLIENT_ID=your_client_id
SSO_BPS_CLIENT_SECRET=your_client_secret
SSO_BPS_REDIRECT_URI=https://gawi.bps.go.id/auth/sso/callback
FRONTEND_URL=https://gawi-frontend.bps.go.id
```

#### Frontend (.env)

```env
VITE_API_URL=https://gawi.bps.go.id/api
```

### 11.2 Deployment Steps

#### Backend

```bash
1. git pull origin main
2. composer install --no-dev --optimize-autoloader
3. php artisan config:cache
4. php artisan route:cache
5. php artisan view:cache
6. php artisan migrate --force
7. php artisan storage:link
8. php artisan optimize:clear
```

#### Frontend

```bash
1. git pull origin main
2. npm ci
3. npm run build
4. Deploy dist/ to web server
```

## 12. File Naming Conventions

| Dokumen | Format | Contoh |
|---------|--------|--------|
| Surat Tugas PDF | `Surat_Tugas_{nomor_surat}.pdf` | `Surat_Tugas_001-ST-2026.pdf` |
| Laporan PDF | `Laporan_{nomor_surat}.pdf` | `Laporan_001-ST-2026.pdf` |
| Kwitansi PDF | `Kwitansi_{nomor_surat}.pdf` | `Kwitansi_001-ST-2026.pdf` |
| Rincian Biaya | `Rincian_Biaya_{nomor_surat}.{ext}` | `Rincian_Biaya_001-ST-2026.pdf` |
| Export Master Data | `{module}_{YYYY-MM-DD}.xlsx` | `pegawai_2026-05-03.xlsx` |

## 13. UI/UX Guidelines

### 13.1 Typography

| Element | Font | Size | Weight |
|---------|------|------|--------|
| Headings | Inter | 24px-32px | 600-700 |
| Body | Inter | 14px-16px | 400 |
| Labels | Inter | 12px-14px | 500 |
| Mono/Data | JetBrains Mono | 12px-14px | 400 |

### 13.2 Color Palette

| Usage | Color | Hex |
|-------|-------|-----|
| Primary | Blue | #2563EB |
| Success | Green | #16A34A |
| Warning | Orange | #EA580C |
| Danger | Red | #DC2626 |
| Info | Blue | #0284C7 |
| Neutral | Gray | #6B7280 |

### 13.3 Status Badge Colors

| Status | Color |
|--------|-------|
| draft | Gray |
| submitted | Blue |
| approved | Green |
| rejected | Red |
| finished | Purple |

### 13.4 Rapat Type Colors

| Jenis | Color | Hex |
|-------|-------|-----|
| Online | Blue | #008ED6 |
| Offline | Green | #65b32d |
| Hybrid | Orange | #E4851A |
