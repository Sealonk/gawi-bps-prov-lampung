# Dokumentasi Template Standar Pengembangan GAWI App

Folder ini berisi kumpulan file template standar untuk pengembangan aplikasi **GAWI App**.
Setiap template telah dirancang agar mematuhi aturan:
1. **Ukuran file terisolasi:** Maksimal antara **100 hingga 300 baris kode**.
2. **Modularitas:** Pemisahan yang jelas antara Presentational Component (UI), Business Logic (Hooks/Services), dan Data Access.
3. **Komentar Informatif:** Menggunakan Bahasa Indonesia untuk komentar alur penting (otorisasi, transaksi, error handling, enkripsi payload).
4. **Konsistensi UI/UX:** Seluruh modal beranimasi `animate-modal-slide-up`, tombol aksi wajib memiliki ikon (`leftIcon`/`rightIcon`), dan formulir memiliki penanda wajib yang jelas.

---

## Struktur Direktori Template

```text
docs/templates/
├── README.md                          # Indeks dan panduan penggunaan seluruh template
├── frontend/                          # Template & Panduan untuk React 19 + Tailwind CSS
│   ├── LayoutAndNavigationGuide.jsx   # Panduan Sidebar, Header, Breadcrumb, PageHeader, & Footer
│   ├── FormInputGuide.jsx             # Panduan Input (Text/Number/Date), Select, Searchable, FileUpload
│   ├── TableAndPaginationGuide.jsx    # Panduan SummaryPillTabs, TableToolbar, Table, Status Badge, Tombol Aksi, & Pagination
│   ├── ButtonGuide.jsx                # Panduan varian Intent & Icon Button (Submit, Cancel, Delete, dll)
│   ├── StandardPage.jsx               # Kerangka halaman utama (PageHeader + SummaryPillTabs + TableToolbar + CRUD Orchestrator)
│   ├── useStandardPage.js             # Custom Hook (State, fetching TanStack Query, filter, pagination)
│   ├── StandardTable.jsx              # Sub-komponen Tabel & tombol aksi baris
│   ├── StandardFormModal.jsx          # Sub-komponen Modal Form (Tambah / Ubah Data)
│   └── StandardDetailModal.jsx        # Sub-komponen Modal Detail / Preview Data
└── backend/                           # Template untuk Laravel 12
    ├── StandardController.php         # Controller ramping (CRUD API JSON response)
    ├── StandardService.php            # Service layer (Database transaction DB::transaction, query optimization)
    └── StandardRequest.php            # Form Request validation modular (Pesan error Bahasa Indonesia)
```

---

## Panduan Penggunaan Template untuk Fitur Baru

Pengembang yang akan membangun fitur baru **tidak perlu memikirkan lagi tata letak UI/UX dari nol**. Cukup ikuti template berikut:

### 1. Membangun Tata Letak Halaman (Layout & Navigasi)
- **Rujukan:** `frontend/LayoutAndNavigationGuide.jsx`
- Gunakan `<PageHeader>` di bagian paling atas konten halaman dengan:
  - `title`: Judul fitur (misal: "Daftar Pegawai").
  - `description`: 1 kalimat penjelasan modul.
  - `breadcrumb`: Hirarki rute menggunakan komponen `<Breadcrumb>`.
  - `action`: Tombol Call-to-Action utama di sudut kanan atas (misal: "Tambah Data", "Ekspor Excel").
- Menu navigasi baru didaftarkan di `frontend/src/components/layout/Sidebar.jsx` dengan pengecekan permission/role.

### 2. Membangun Formulir & Input Data
- **Rujukan:** `frontend/FormInputGuide.jsx`
- Gunakan komponen siap pakai:
  - `<Input>`: Untuk text, email, password, number, dan tanggal. Lengkapi dengan ikon dan pesan error jika validasi gagal.
  - `<Select>`: Untuk dropdown opsi sedikit (< 10) atau statis.
  - `<SearchableSelect>`: Untuk dropdown opsi banyak dengan filter lokal instan (misal: daftar Satuan Kerja).
  - `<AsyncSearchableSelect>`: Untuk pencarian server-side dengan debounce (misal: pencarian ribuan Pegawai atau Mitra).
  - `<FileUpload>`: Untuk berkas PDF atau gambar bukti dengan batas ukuran maksimal (misal: 1MB / 2MB).
- Pastikan field wajib ditandai tanda bintang merah: `<span className="text-red-500">*</span>`.

### 3. Membangun Tabel Data & Paginasi
- **Rujukan:** `frontend/TableAndPaginationGuide.jsx` & `frontend/StandardTable.jsx`
- Pasang `<SummaryPillTabs>` tepat di atas `<TableToolbar>` untuk menampilkan pill ringkasan status/kategori dari objek `summary` backend sekaligus filter cepat (reset halaman ke `1` saat berpindah pill).
- Pasang `<TableToolbar>` di atas tabel untuk menyediakan kotak pencarian (debounced) dan filter status.
- Gunakan status badge dengan warna konsisten (Hijau untuk disetujui/aktif, Kuning untuk menunggu/draft, Merah untuk ditolak/batal).
- Pada kolom aksi, gunakan `<Button>` dengan intent:
  - `intent="view"` dengan ikon `<Eye size={14} />`
  - `intent="edit"` dengan ikon `<Edit size={14} />`
  - `intent="delete"` dengan ikon `<Trash2 size={14} />`
- Gunakan komponen `<Pagination>` di bawah tabel untuk navigasi halaman dan pilihan batas baris per halaman.

### 4. Membangun Modul CRUD Lengkap (Template Terintegrasi)
Misalkan Anda ingin membuat modul Master bernama **Kategori Dokumen**:
1. Buat folder di Frontend: `frontend/src/pages/master/kategori-dokumen/`
2. Salin file-file berikut:
   - `frontend/StandardPage.jsx` &rarr; `frontend/src/pages/master/kategori-dokumen/index.jsx`
   - `frontend/useStandardPage.js` &rarr; `frontend/src/pages/master/kategori-dokumen/hooks/useKategoriDokumen.js`
   - `frontend/StandardTable.jsx` &rarr; `frontend/src/pages/master/kategori-dokumen/components/KategoriTable.jsx`
   - `frontend/StandardFormModal.jsx` &rarr; `frontend/src/pages/master/kategori-dokumen/components/KategoriFormModal.jsx`
   - `frontend/StandardDetailModal.jsx` &rarr; `frontend/src/pages/master/kategori-dokumen/components/KategoriDetailModal.jsx`
3. Buat file Backend:
   - Controller dengan merujuk pada `backend/StandardController.php`.
   - Service dengan merujuk pada `backend/StandardService.php` (bungkus operasi di `DB::transaction()`).
   - Form Request dengan merujuk pada `backend/StandardRequest.php`.

---

## Checklist Review Mandiri Sebelum Kirim Pull Request:
- [ ] Apakah setiap file kustom berukuran antara **100 hingga 300 baris**?
- [ ] Apakah seluruh halaman daftar/tabel telah menampilkan `<SummaryPillTabs>` di atas `<TableToolbar>` dengan sumber data `summary` dari backend?
- [ ] Apakah seluruh modal menggunakan animasi transisi `animate-modal-slide-up`?
- [ ] Apakah seluruh tombol memiliki ikon aksi (`leftIcon` atau `rightIcon`) dan `intent` yang tepat?
- [ ] Apakah dataset besar di frontend sudah di-cache menggunakan **TanStack Query** (`useQuery`)?
- [ ] Apakah query di backend sudah bebas dari N+1 problem (`with(...)`) dan memakai `select(...)` spesifik?
- [ ] Apakah seluruh pesan validasi, peringatan SweetAlert, dan komentar kode menggunakan **Bahasa Indonesia**?
