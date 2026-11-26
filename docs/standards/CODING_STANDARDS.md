# Panduan Standar Penulisan Kode (Coding Standards) & Kaidah Refactoring GAWI App

> [!IMPORTANT]
> **MANDAT WAJIB BAGI SELURUH PENGEMBANG & AI ASSISTANT:**
> Setiap pengembang (manusia maupun agen AI) yang akan menulis kode baru, merekayasa ulang, atau memodifikasi modul yang sudah ada di repositori **GAWI App** **WAJIB membaca dan merujuk pada dokumen standar ini terlebih dahulu**. 
> Tidak diperkenankan membuat file monolitik atau melanggar kaidah arsitektur, keamanan, dan refactoring yang telah ditetapkan di bawah ini.

Dokumen ini menjadi rujukan utama dalam menulis, merestrukturisasi, dan memelihara kode di repositori **GAWI App** (Frontend React 19 + Vite 7 & Backend Laravel 12).

---

## 1. Aturan Batas Baris Kode (100 - 300 Baris)

> **Aturan Utama:**
> Setiap file kustom aplikasi (*custom application code*) dibatasi memiliki **maksimal antara 100 hingga 300 baris kode** (tidak termasuk file konfigurasi eksternal atau vendor bawaan framework).

### Mengapa Aturan Ini Diterapkan?
1. **Single Responsibility Principle (SRP):** File yang terlalu panjang (>300 baris) hampir selalu memiliki lebih dari satu tanggung jawab (mencampur UI, state, query API, validasi, dan helper).
2. **Kemudahan Code Review:** PR/MR dengan file-file modular berukuran 100-300 baris jauh lebih cepat dan aman untuk direview.
3. **Mengurangi Merge Conflict:** Ketika beberapa developer mengerjakan fitur yang sama, file kecil meminimalkan benturan kode (*conflicts*).
4. **Maintenance & Testing:** Lebih mudah menemukan bug dan membuat pengujian (*unit/feature test*) pada komponen kecil dan terisolasi.

---

## 2. Strategi Modularisasi Arsitektur

Jika file Anda mendekati atau melebihi 300 baris, lakukan modularisasi ke dalam bagian-bagian berikut:

### A. Frontend (React 19 + Vite 7)
Pecah satu halaman besar menjadi file-file modular di dalam satu direktori fitur:

```text
frontend/src/pages/master/nama-fitur/
├── index.jsx                  # Komponen Halaman Utama (100-150 baris): orchestrator layout & child components
├── hooks/
│   └── useNamaFitur.js        # Custom Hook (100-200 baris): fetching, pagination, filter, modal state, handlers
├── components/
│   ├── FiturTable.jsx         # Sub-komponen Tabel (80-150 baris)
│   ├── FiturFormModal.jsx     # Modal Form Tambah/Edit (100-180 baris)
│   └── FiturDetailModal.jsx   # Modal Rincian/Preview (70-130 baris)
```

**Aturan Pemisahan di Frontend:**
1. **Custom Hook (`useFitur`):** Pisahkan semua logika bisnis, panggilan `axios`/service, filter state, pagination, dan handler SweetAlert dari tampilan UI.
2. **Sub-komponen Tabel:** Jangan gabungkan `Table`, `TableHeaderCell`, dan mapping baris ke dalam halaman utama. Buat file `FiturTable.jsx` terpisah.
3. **Sub-komponen Modal:** Setiap modal (Form Create/Edit, Detail, Verifikasi) **wajib** dipisah ke filenya masing-masing.
4. **UI Shared Components:** Gunakan komponen siap pakai dari `@/components/ui/` (`PageHeader`, `SummaryPillTabs`, `TableToolbar`, `Button`, `Modal`, `Input`, `Select`, `Pagination`).
5. **Standar Caching Data dengan TanStack Query (React Query):**
   - **Tujuan Utama:** Data bervolume besar (seperti master data pegawai, satker, POK, histori arsip, booking rapat) **wajib di-cache terlebih dahulu** menggunakan TanStack Query (`useQuery`) agar tidak membebani server dan performa browser dengan request berulang saat pengguna berpindah tab/halaman.
   - **Stale Time & Cache Time (gcTime):**
     - Master/Lookup Data (Satker, Tim Kerja, Config): `staleTime: 5 * 60 * 1000` (5 menit) atau lebih lama.
     - Transaksional / List Cepat Berubah: `staleTime: 1 * 60 * 1000` (1 menit).
     - Global cache diatur di `@/lib/queryClient.js` dengan `gcTime: 15 * 60 * 1000`.
   - **Query Key Konsisten:** Gunakan query key terstruktur: `['permohonan', { page, status, search }]`.
   - **Invalidasi Cache pada Mutasi:** Setelah operasi simpan/ubah/hapus, wajib lakukan invalidasi cache:
     ```javascript
     queryClient.invalidateQueries({ queryKey: ['nama-fitur'] });
     ```
   - **Paginasi Tanpa Kedip:** Gunakan `placeholderData: keepPreviousData` agar transisi antar halaman tabel mulus tanpa layar kosong (*flicker-free*).

---

### B. Backend (Laravel 12 + PHP 8.2+)
Hindari "Fat Controller" (Controller dengan ratusan baris query, proses shell, dan validasi). Terapkan struktur berlapis (*Layered Architecture*):

```text
backend/app/
├── Http/
│   ├── Controllers/Master/
│   │   └── NamaFiturController.php   # Controller Ramping (80-150 baris): tangkap request & panggil service
│   ├── Requests/Master/
│   │   ├── StoreNamaFiturRequest.php # Form Request Validasi (40-70 baris)
│   │   └── UpdateNamaFiturRequest.php
├── Services/Master/
│   └── NamaFiturService.php          # Business Logic, Shell/Process, & DB Transactions (100-250 baris)
└── Models/
    └── NamaFitur.php                 # Eloquent Model + Local Scopes (<150 baris)
```

**Aturan Pemisahan di Backend:**
1. **Controller:** Hanya bertugas memvalidasi otorisasi, menerima Request, memanggil Service, dan mengembalikan `JsonResponse`.
2. **Form Request:** Validasi wajib menggunakan class terpisah (`php artisan make:request`), bukan `$request->validate()` panjang di dalam Controller.
3. **Service Layer:** Semua operasi manipulasi database ganda, logic bisnis, transaksi (`DB::transaction`), upload/ekspor file, dan proses latar belakang ditaruh di Service.
4. **Standar Optimasi Query Database (Wajib Efisien & Cepat):**
   - **Cegah N+1 Query Problem:** Wajib menggunakan *Eager Loading* terarah (`with(['relasi:id,foreign_key,nama'])`). Dilarang keras memanggil relasi dinamis di dalam loop `foreach`.
   - **Selective Column Selection:** Selalu tentukan kolom yang dibutuhkan (`select(['id', 'nomor', 'tanggal', 'status'])`), hindari `select *` pada tabel besar yang memiliki kolom `TEXT`/`JSON` besar.
   - **Pemanfaatan Index Database:** Pastikan kolom pencarian utama (`where`), pengurutan (`order by`), dan foreign key memiliki indeks di migrasi database.
   - **Chunking / Streaming untuk Data Masal:** Pada proses ekspor, rekapitulasi, atau impor data besar, gunakan `chunkById()` atau `cursor()` (LazyCollection) agar penggunaan memory PHP tetap rendah (< 30 MB).
   - **Agregasi Langsung di SQL:** Gunakan fungsi agregasi database (`count()`, `exists()`, `sum()`) langsung pada Query Builder / Eloquent daripada mengambil seluruh baris data ke koleksi memori PHP (`$collection->count()`).
   - **Query Cache untuk Referensi:** Gunakan `Cache::remember('key', 3600, fn() => ...)` untuk query data referensi statis yang sering diakses.

---

## 3. Standar Desain Antarmuka (UI) & Pengalaman Pengguna (UX)

Untuk memastikan pengalaman pengguna (UX) yang seragam dan konsisten di seluruh modul aplikasi, seluruh pengembang wajib mematuhi aturan standar desain antarmuka berikut:

### A. Standar Layout & Navigasi Aplikasi
Seluruh halaman fitur wajib berada dalam kerangka layout terpadu (`@/components/layout/Layout.jsx`):
1. **Sidebar (`Sidebar.jsx`):**
   - Terletak di sisi kiri (`w-64` pada desktop, drawer overlay pada mobile).
   - Memuat logo dan identitas resmi BPS Provinsi Lampung di bagian atas.
   - Menu navigasi dikelompokkan secara logis: Beranda, Perjalanan Dinas, Rapat & Ruangan, Dokumentasi, Master Data, dan Pengaturan.
   - Submenu panjang (seperti Master Data) wajib menggunakan **Collapsible Submenu** agar rapi.
   - Indikator menu aktif wajib ditandai visual yang kontras (`bg-primary/10 text-primary font-medium`).
   - Seluruh item menu wajib diproteksi hak akses via `hasPermission(...)` atau `hasRole(...)`.
2. **Header / Topbar (`Header.jsx`):**
   - Menempel secara sticky di bagian atas (`sticky top-0 z-30`) dengan efek kaca `backdrop-blur-md`.
   - Menyediakan tombol toggle drawer untuk layar tablet/ponsel.
   - Menyediakan trigger pencarian global cepat (**Quick Search / Ctrl+K**) untuk melompat instan ke fitur atau data.
   - Menyediakan tombol switch tema **Dark Mode / Light Mode**.
   - Menyediakan lonceng notifikasi agenda/persetujuan pending.
   - Menyediakan dropdown profil pengguna (lihat profil, ganti kata sandi, logout).
3. **PageHeader & Breadcrumb (`PageHeader.jsx` & `Breadcrumb.jsx`):**
   - Setiap halaman fitur **wajib** diawali komponen `<PageHeader>`.
   - **Breadcrumb:** Selalu tampil di atas judul modul (contoh: `Beranda > Perjalanan Dinas > Surat Tugas`).
   - **Judul Halaman (`title`):** Huruf tebal yang deskriptif dan mencerminkan modul yang sedang aktif.
   - **Deskripsi (`description`):** Tepat 1 kalimat ringkas yang menjelaskan kegunaan fitur tersebut.
   - **Action Area:** Letakkan tombol aksi Call-to-Action utama (seperti "Tambah Data", "Ekspor Excel", "Filter") di sudut kanan atas `PageHeader`.
4. **Footer (`Footer.jsx`):**
   - Menampilkan hak cipta resmi (`© 2026 BPS Provinsi Lampung`).
   - Menampilkan nomor versi sistem yang sedang berjalan (contoh: `v2.1.0`).
   - Menyediakan tautan cepat ke Panduan Pengguna dan Pusat Bantuan.

### B. Standar Formulir & Komponen Input
Developer dilarang membuat elemen input HTML mentah tanpa styling seragam. Gunakan komponen dari `@/components/ui/`:
1. **Text Field / Input (`Input.jsx`):**
   - Setiap input wajib memiliki `<label className="block text-sm font-semibold">`.
   - Field yang wajib diisi **wajib** ditandai tanda bintang merah: `<span className="text-red-500">*</span>`.
   - Gunakan `icon` prefix jika relevan (misal: icon `Mail` untuk email, `Lock` untuk password, `Calendar` untuk tanggal, `DollarSign` untuk nominal).
   - Pesan validasi error wajib berbahasa Indonesia dan tampil tepat di bawah input (`text-xs text-red-500`).
   - Catatan/petunjuk pengisian menggunakan helper text abu-abu (`text-xs text-gray-500`).
2. **Select Options & Dropdown (`Select.jsx`, `SearchableSelect.jsx`, `AsyncSearchableSelect.jsx`):**
   - **Native `<Select>`:** Gunakan HANYA untuk pilihan statis dan berjumlah sedikit (< 10 opsi, misal: Jenis Kelamin, Pilihan Status).
   - **`<SearchableSelect>`:** Gunakan untuk opsi statis atau dataset lokal yang berjumlah banyak (> 10 opsi, misal: daftar Satuan Kerja atau Tim Kerja) agar pengguna dapat memfilter dengan mengetik kata kunci.
   - **`<AsyncSearchableSelect>`:** Gunakan untuk data berukuran besar yang bersumber dari API server-side (misal: pencarian Pegawai, Mitra, atau Surat Tugas) dengan fitur debounce (300ms) agar pencarian responsif tanpa membebani server.
   - **`<MultiSelect>`:** Gunakan untuk memilih banyak opsi dalam bentuk label tag / badge.
3. **File Upload (`FileUpload.jsx`):**
   - Wajib mencantumkan format berkas yang diizinkan (misal: PDF, PNG, JPG) dan batas ukuran maksimal (misal: 1MB atau 2MB).
   - Sediakan area pratinjau (*preview*) berkas terunggah serta tombol hapus berkas berikon silang.

### C. Standar Tabel Data & Paginasi
1. **Baris Pill Statistik & Filter Cepat (`SummaryPillTabs.jsx` — Wajib di Seluruh Halaman Daftar/Tabel):**
   - Seluruh halaman daftar/tabel pada modul **Master Data, Transaksional, Monitoring, Dokumentasi, dan Pengaturan** **wajib** menggunakan komponen standar `@/components/ui/SummaryPillTabs`.
   - **Posisi:** Diletakkan tepat di atas `TableToolbar` / bar filter di dalam kartu utama (atau area daftar utama halaman).
   - **Kontrak Backend:** Endpoint `index()` wajib mengembalikan objek `summary` yang dihitung melalui agregasi SQL (misalnya `COUNT` / `SUM(CASE WHEN ...)`) pada query dasar **sebelum** menerapkan filter pill aktif agar seluruh angka ringkasan tetap akurat lintas halaman paginasi.
   - **Penggunaan Frontend:** Impor `SummaryPillTabs` dari `@/components/ui/SummaryPillTabs`, lalu oper:
     - `items`: array objek `{ key, label, count, icon, variant }` (varian warna standar: `emerald`, `teal`, `blue`, `indigo`, `violet`, `amber`, `rose`, `slate`).
     - `activeKey`: kunci status/kategori yang sedang aktif (contoh: `'all'`).
     - `onChange`: handler perpindahan pill yang menyinkronkan parameter filter dan **wajib me-reset halaman paginasi ke halaman `1`**.
2. **Toolbar Tabel (`TableToolbar.jsx`):**
   - Setiap tabel data wajib didahului oleh toolbar pencarian dan filter di atasnya (tepat di bawah `SummaryPillTabs`).
   - Pencarian wajib menggunakan *debounce* (300–500ms).
   - Sediakan dropdown filter status atau kategori data.
3. **Penyajian Tabel (`Table.jsx`):**
   - Bungkus tabel dalam kontainer responsif `overflow-x-auto`.
   - Header kolom menggunakan huruf kapital tebal berukuran kecil (`text-xs font-semibold uppercase text-gray-500`).
   - Setiap baris memiliki transisi hover (`hover:bg-gray-50 dark:hover:bg-gray-800/50`).
   - **Status Badge Konsisten:**
     - Hijau (`bg-green-100 text-green-700`): Disetujui, Selesai, Aktif.
     - Kuning (`bg-yellow-100 text-yellow-700`): Menunggu Verifikasi, Dalam Proses, Draft.
     - Merah (`bg-red-100 text-red-700`): Ditolak, Dibatalkan, Tidak Hadir.
     - Biru (`bg-blue-100 text-blue-700`): Sedang Berjalan, Terbit.
4. **Kolom Aksi:**
   - Gunakan tombol aksi berukuran kecil (`size="sm"`) dengan `intent` yang sesuai (`view`, `edit`, `delete`) dan berikon jelas (`Eye`, `Edit`, `Trash2`).
5. **Paginasi (`Pagination.jsx`):**
   - Menampilkan informasi rentang data aktif (contoh: *"Menampilkan 1-10 dari 48 data"*).
   - Menyediakan tombol navigasi halaman (Sebelumnya, Nomor Halaman, Selanjutnya).
   - Menyediakan selector batas baris per halaman (10, 25, 50, 100 baris).

### D. Standar Modal (Transisi Bawah ke Tengah)
1. **Transisi Gerak Wajib:** Seluruh modal **wajib** memiliki animasi transisi muncul dari bawah ke tengah layar (*slide up and fade in*).
   - Telah diimplementasikan secara terpusat pada `@/components/ui/Modal.jsx` menggunakan utility class Tailwind `.animate-modal-slide-up` (transisi halus `translateY(2.5rem) -> translateY(0)` dengan cubic-bezier) dan `.animate-modal-backdrop` (fade in latar belakang blur).
2. **Modularitas Modal:** Setiap modal wajib ditaruh di file terpisah di dalam folder fitur (misal: `RoleFormModal.jsx`, `TindakLanjutModal.jsx`, `BiayaModal.jsx`).
3. **Struktur Header & Footer:**
   - Header memuat judul yang jelas dan tombol tutup silang (`X`).
   - Body memiliki scrollbar otomatis (`max-h-[calc(100vh-200px)] overflow-y-auto`).
   - Footer tombol aksi diletakkan di kanan bawah (Batal di kiri, Aksi Utama/Simpan di kanan).

### E. Standar Button (Wajib Memiliki Ikon)
1. **Setiap Button Wajib Berikon:** Tidak diperbolehkan ada tombol aksi polosan tanpa ikon.
   - Gunakan prop `leftIcon` atau `rightIcon` dengan ikon dari Lucide (`<Plus size={16} />`, `<Send size={16} />`, `<Trash2 size={16} />`) atau nama Material Symbols (`"save"`, `"download"`).
2. **Auto-Detection Ikon Cerdas:** Komponen `@/components/ui/Button.jsx` telah dilengkapi deteksi otomatis berdasarkan teks label:
   - "Simpan" / "Save" -> ikon `save`
   - "Batal" / "Tutup" -> ikon `close`
   - "Tambah" / "Add" -> ikon `add`
   - "Hapus" / "Delete" -> ikon `delete`
   - "Export" / "Download" / "Unduh" -> ikon `download`
   - "Import" / "Upload" / "Unggah" -> ikon `upload`
   - "Cetak" / "Print" -> ikon `print`
   - "Kembali" / "Back" -> ikon `arrow_back`
   - Teks kustom lainnya -> otomatis menyematkan ikon panah arah standar (`arrow_forward`) jika `leftIcon` tidak diisi manual.
3. **Intent Warna Terstandarisasi:**
   - `submit`: Primary (Orange / Brand Color)
   - `cancel`: Outline abu-abu / border tipis
   - `back`: Outline dengan aksen warna brand
   - `view`: Emerald (Hijau)
   - `edit`: Biru
   - `delete`: Merah (Danger)
   - `verify`: Indigo / Ungu

---

## 4. Standar Bahasa, Komentar Kode, & Pesan Error / Notifikasi

Untuk menjaga keseragaman dan kenyamanan pemeliharaan kode oleh seluruh tim pengembang internal BPS:

### A. Penggunaan Bahasa Indonesia pada Komentar
1. **Bahasa Utama:** Gunakan **Bahasa Indonesia** pada setiap komentar kode, catatan inline, dan dokumentasi fungsi (JSDoc / PHP DocBlock).
2. **Penggunaan Istilah Bahasa Inggris (Bilingual Teknis):** Jika suatu konsep teknis terasa ambigu atau lebih lazim dalam Bahasa Inggris, gunakan istilah teknis aslinya (misalnya: *payload, debounce, middleware, hook, dependency injection, guard clauses, rollback, lifecycle, unmount, cache, stream*).
3. **Kapan Wajib Memberi Komentar?**
   - **Alur Bisnis Kompleks:** Rumus perhitungan rincian biaya riil, alur verifikasi bertingkat, syarat transisi status penugasan.
   - **Interaksi Eksternal & Keamanan:** Enkripsi/dekripsi payload (`encodePayload`), integrasi SSO BPS (Keycloak), otorisasi peran (*roles/permissions*).
   - **Penanganan Error / Transaksi DB:** Blok `try-catch` dan `DB::rollBack()` untuk mencatat alasan pembatalan atau anomali data.
   - **Custom Hook / Komponen Reusable:** Parameter props, return value, dan efek samping (*side effects*).

### B. Penggunaan Bahasa Indonesia pada Pesan Error & Validasi
1. **User-Facing Error & Notifikasi:** Seluruh pesan kesalahan (*error message*), peringatan validasi input form (baik di Laravel Form Request maupun validasi React), dan notifikasi SweetAlert / Toast **wajib menggunakan Bahasa Indonesia** yang komunikatif, ramah, dan solutif.
   - Contoh Baik: `"Berkas pendukung laporan wajib diunggah."`, `"Ruangan rapat telah terisi pada jam tersebut. Silakan pilih waktu lain."`, `"Gagal menyimpan data permohonan. Silakan coba beberapa saat lagi."`
   - Hindari: Pesan baku bahasa Inggris generik seperti `"The field is required"`, `"Internal server error"`, atau `"Operation failed"`.
2. **Exception Teknis / Debugging:** Untuk exception internal database atau sistem yang ambigu jika diterjemahkan, pertahankan detail teknis asli dalam log atau gunakan istilah bahasa Inggris yang presisi.

---

## 5. Kaidah & Teknik Refactoring (Refactoring Guru Standards)

Dalam menjaga kode tetap bersih, efisien, dan mudah dimodifikasi, seluruh pengembang **wajib mematuhi 6 kelompok teknik refactoring resmi dari Refactoring Guru**:

### 1. [Composing Methods](https://refactoring.guru/refactoring/techniques/composing-methods)
Sebagian besar refactoring difokuskan pada penyusunan metode yang tepat. Metode yang terlalu panjang (*long method*) adalah sumber utama kompleksitas yang menyembunyikan logika eksekusi.
- [Extract Method](https://refactoring.guru/extract-method): Memecah bagian kode dalam satu method panjang menjadi method-method kecil yang deskriptif. Digunakan saat controller atau fungsi hook terlalu panjang.
- [Inline Method](https://refactoring.guru/inline-method): Menggabungkan kembali method yang isinya terlalu sederhana dan tidak memberi nilai kejelasan ekstra.
- [Extract Variable](https://refactoring.guru/extract-variable): Menyimpan hasil ekspresi kompleks atau kondisi rumit ke variabel lokal bernama jelas (misal: `$isEligibleForTravel = ...`).
- [Inline Temp](https://refactoring.guru/inline-temp): Menghapus variabel sementara yang hanya dipakai sekali jika tidak menambah keterbacaan.
- [Replace Temp with Query](https://refactoring.guru/replace-temp-with-query): Mengganti variabel sementara hasil perhitungan dengan fungsi pemanggil (*getter/query method*).
- [Split Temporary Variable](https://refactoring.guru/split-temporary-variable): Jangan menggunakan satu variabel sementara untuk menampung dua tujuan yang berbeda.
- [Remove Assignments to Parameters](https://refactoring.guru/remove-assignments-to-parameters): Hindari mengubah nilai parameter input langsung; gunakan variabel lokal baru di dalam fungsi.
- [Replace Method with Method Object](https://refactoring.guru/replace-method-with-method-object): Jika suatu method sangat panjang dan menggunakan banyak variabel lokal yang saling terkait, ekstrak method tersebut menjadi class terpisah (misal: Service atau Action class).
- [Substitute Algorithm](https://refactoring.guru/substitute-algorithm): Mengganti algoritma lama yang berbelit-belit dengan implementasi yang lebih sederhana, bersih, dan modern.

### 2. [Moving Features between Objects](https://refactoring.guru/refactoring/techniques/moving-features-between-objects)
Teknik memindahkan fungsionalitas antar class secara aman, menyembunyikan detail implementasi dari akses publik, dan mencegah class menjadi terlalu gemuk (*God Object*).
- [Move Method](https://refactoring.guru/move-method): Pindahkan method ke class yang paling banyak menggunakan data method tersebut (misal: memindahkan format rupiah dari Controller ke Model atau Helper).
- [Move Field](https://refactoring.guru/move-field): Pindahkan atribut/state ke class tempatnya lebih relevan.
- [Extract Class](https://refactoring.guru/extract-class): Jika satu class memegang terlalu banyak tanggung jawab, pecah menjadi class baru (contoh: mengekstrak `BackupRestoreService` dari `BackupRestoreController`, mengekstrak `RapatDocumentService` dari `RapatBookingController`).
- [Inline Class](https://refactoring.guru/inline-class): Menggabungkan kembali class yang hampir tidak melakukan apa-apa ke class induknya.
- [Hide Delegate](https://refactoring.guru/hide-delegate): Sembunyikan relasi internal antar objek dari klien untuk mematuhi *Law of Demeter*.
- [Remove Middle Man](https://refactoring.guru/remove-middle-man): Jika sebuah class hanya bertindak sebagai jembatan delegasi tanpa logika tambahan, izinkan klien memanggil objek target secara langsung.
- [Introduce Foreign Method](https://refactoring.guru/introduce-foreign-method): Tambahkan method pembantu di class klien jika class library penyedia tidak dapat diubah langsung.
- [Introduce Local Extension](https://refactoring.guru/introduce-local-extension): Buat subclass atau wrapper jika library pihak ketiga membutuhkan banyak fungsi tambahan.

### 3. [Organizing Data](https://refactoring.guru/refactoring/techniques/organizing-data)
Membantu penanganan data secara bersih, mengganti tipe primitif dengan struktur objek yang kaya (*Value Objects*), serta mengurai asosiasi class yang rumit.
- [Change Value to Reference](https://refactoring.guru/change-value-to-reference) & [Change Reference to Value](https://refactoring.guru/change-reference-to-value): Menentukan apakah data diperlakukan sebagai entitas unik atau nilai murni yang *immutable*.
- [Duplicate Observed Data](https://refactoring.guru/duplicate-observed-data): Memisahkan data domain dari komponen presentasi UI (seperti menyimpan form state terpisah dari DOM).
- [Self Encapsulate Field](https://refactoring.guru/self-encapsulate-field): Mengakses field privat internal selalu melalui method getter/setter.
- [Replace Data Value with Object](https://refactoring.guru/replace-data-value-with-object): Ganti field data primitif yang memiliki perilaku khusus menjadi objek terpisah (misal: `NomorSurat`, `RentangTanggal`).
- [Replace Array with Object](https://refactoring.guru/replace-array-with-object): Mengganti array asosiatif tanpa schema dengan DTO (*Data Transfer Object*) atau Typed Class agar autocompletion dan tipe terjamin.
- [Change Unidirectional Association to Bidirectional](https://refactoring.guru/change-unidirectional-association-to-bidirectional) & [Change Bidirectional Association to Unidirectional](https://refactoring.guru/change-bidirectional-association-to-unidirectional): Mengatur arah ketergantungan relasi agar tidak terjadi circular dependency.
- [Encapsulate Field](https://refactoring.guru/encapsulate-field): Jadikan field `private`/`protected` dan sediakan accessor publik.
- [Encapsulate Collection](https://refactoring.guru/encapsulate-collection): Jangan mengekspos koleksi langsung; kembalikan salinan *read-only* atau sediakan method `addItem()` / `removeItem()`.
- [Replace Magic Number with Symbolic Constant](https://refactoring.guru/replace-magic-number-with-symbolic-constant): Ganti angka/string misterius seperti `status = 1` dengan konstanta bernama (contoh: `StatusKehadiran::HADIR`, `HTTP_OK`, `JENIS_LABELS`).
- [Replace Type Code with Class](https://refactoring.guru/replace-type-code-with-class), [Replace Type Code with Subclasses](https://refactoring.guru/replace-type-code-with-subclasses), [Replace Type Code with State/Strategy](https://refactoring.guru/replace-type-code-with-state-strategy): Ganti kode tipe berbasis integer/string dengan class representatif atau pola Strategy.
- [Replace Subclass with Fields](https://refactoring.guru/replace-subclass-with-fields): Sederhanakan hierarki jika subclass hanya berbeda pada nilai konstan tertentu.

### 4. [Simplifying Conditional Expressions](https://refactoring.guru/refactoring/techniques/simplifying-conditional-expressions)
Percabangan logika `if-else` yang bersarang adalah sarang bug utama. Sederhanakan seluruh percabangan:
- [Decompose Conditional](https://refactoring.guru/decompose-conditional): Pecah ekspresi kondisi kompleks dan blok eksekusinya menjadi method-method kecil yang deskriptif.
- [Consolidate Conditional Expression](https://refactoring.guru/consolidate-conditional-expression): Gabungkan beberapa `if` yang memiliki hasil tindakan sama menjadi satu ekspresi menggunakan operator `||` atau `&&`.
- [Consolidate Duplicate Conditional Fragments](https://refactoring.guru/consolidate-duplicate-conditional-fragments): Pindahkan baris kode yang dieksekusi di seluruh cabang `if` dan `else` ke luar blok percabangan.
- [Replace Conditional with Polymorphism](https://refactoring.guru/replace-conditional-with-polymorphism): Ganti percabangan `switch-case` tipe besar dengan method polimorfisme pada masing-masing subclass/state.
- [Remove Control Flag](https://refactoring.guru/remove-control-flag): Hindari variabel boolean penanda flag; gunakan langsung `break` atau `return` dini.
- [Replace Nested Conditional with Guard Clauses](https://refactoring.guru/replace-nested-conditional-with-guard-clauses): **Wajib diterapkan di seluruh controller dan fungsi**. Terapkan *early return* saat validasi awal gagal daripada membuat sarang `if` bertingkat:
  ```php
  // Dianjurkan (Guard Clauses):
  if (! $user) {
      return response()->json(['error' => 'Unauthorized'], 401);
  }
  if (! $booking->is_approved) {
      return response()->json(['error' => 'Belum disetujui'], 422);
  }
  // Lanjutkan alur utama dengan rata kiri
  ```
- [Introduce Null Object](https://refactoring.guru/introduce-null-object): Sediakan objek default bernilai kosong yang aman daripada terus-menerus mengecek `if ($obj !== null)`.
- [Introduce Assertion](https://refactoring.guru/introduce-assertion): Gunakan assertion eksplisit untuk asumsi kritis yang wajib terpenuhi.

### 5. [Simplifying Method Calls](https://refactoring.guru/refactoring/techniques/simplifying-method-calls)
Membuat pemanggilan method menjadi ringkas, intuitif, dan konsisten.
- [Add Parameter](https://refactoring.guru/add-parameter) & [Remove Parameter](https://refactoring.guru/remove-parameter): Tambah atau bersihkan parameter yang sudah tidak lagi dipakai.
- [Rename Method](https://refactoring.guru/rename-method): Beri nama method yang langsung mencerminkan tujuannya dalam bahasa yang jelas (misal: `generateSuratTugasFromPermohonan()`).
- [Separate Query from Modifier](https://refactoring.guru/separate-query-from-modifier): Pisahkan method yang mengambil data (*query / read-only*) dari method yang mengubah data (*command / mutate state*). Jangan mencampur keduanya dalam satu fungsi.
- [Parameterize Method](https://refactoring.guru/parameterize-method): Gabungkan beberapa method mirip yang hanya berbeda nilai parameter menjadi satu method fleksibel.
- [Introduce Parameter Object](https://refactoring.guru/introduce-parameter-object): Jika sebuah fungsi menerima >3 parameter yang sering lewat bersamaan, bungkus menjadi satu objek/DTO (misal: `{ tahun, bulan, satuanKerjaKode }`).
- [Preserve Whole Object](https://refactoring.guru/preserve-whole-object): Oper langsung objek utuh ke method daripada memecah nilainya menjadi banyak argumen individual.
- [Remove Setting Method](https://refactoring.guru/remove-setting-method): Hapus method setter untuk atribut yang nilainya hanya boleh diatur saat inisialisasi constructor (*immutable*).
- [Replace Parameter with Explicit Methods](https://refactoring.guru/replace-parameter-with-explicit-methods): Hindari parameter flag boolean `doSomething(true/false)`; sediakan dua method eksplisit `enableFeature()` dan `disableFeature()`.
- [Replace Parameter with Method Call](https://refactoring.guru/replace-parameter-with-method-call): Jangan oper nilai sebagai parameter jika method tujuan dapat mengambil nilai tersebut sendiri.
- [Hide Method](https://refactoring.guru/hide-method): Jadikan method `private` atau `protected` jika tidak dipanggil dari luar class.
- [Replace Constructor with Factory Method](https://refactoring.guru/replace-constructor-with-factory-method): Gunakan static factory method (`User::createAdmin(...)`) untuk pembuatan objek yang memiliki ragam skenario.
- [Replace Error Code with Exception](https://refactoring.guru/replace-error-code-with-exception): Lempar Exception terstruktur daripada mengembalikan kode error negatif/angka ajaib.
- [Replace Exception with Test](https://refactoring.guru/replace-exception-with-test): Hindari melempar exception untuk kondisi wajar yang dapat dihindari dengan pemeriksaan kondisi biasa.

### 6. [Dealing with Generalization](https://refactoring.guru/refactoring/techniques/dealing-with-generalization)
Pengelolaan pewarisan (*inheritance*) dan abstraksi secara tepat guna.
- [Pull Up Field](https://refactoring.guru/pull-up-field) & [Pull Up Method](https://refactoring.guru/pull-up-method): Pindahkan atribut dan method identik dari beberapa subclass ke superclass induk.
- [Pull Up Constructor Body](https://refactoring.guru/pull-up-constructor-body): Satukan inisialisasi constructor umum ke `parent::__construct()`.
- [Push Down Field](https://refactoring.guru/push-down-field) & [Push Down Method](https://refactoring.guru/push-down-method): Pindahkan atribut/method yang hanya dipakai oleh satu subclass spesifik ke subclass tersebut.
- [Extract Subclass](https://refactoring.guru/extract-subclass) & [Extract Superclass](https://refactoring.guru/extract-superclass): Buat hierarki pewarisan baru saat ada variasi perilaku yang jelas.
- [Extract Interface](https://refactoring.guru/extract-interface): Definisikan interface saat beberapa class yang berbeda memiliki operasi layanan yang serupa (misal: `NotificationChannelInterface`).
- [Collapse Hierarchy](https://refactoring.guru/collapse-hierarchy): Gabungkan subclass dan superclass kembali jika pemisahan hierarki tidak lagi memberikan manfaat.
- [Form Template Method](https://refactoring.guru/form-template-method): Buat algoritma rangka umum di superclass dan biarkan subclass mengisi langkah-langkah detail spesifik.
- [Replace Inheritance with Delegation](https://refactoring.guru/replace-inheritance-with-delegation) (*Composition over Inheritance*): Hindari subclassing yang terlalu dalam; gunakan injeksi dependency atau delegasi objek.
- [Replace Delegation with Inheritance](https://refactoring.guru/replace-delegation-with-inheritance): Gunakan inheritance jika class Anda mendelegasikan hampir seluruh fungsinya ke objek target dan relasi "is-a" terpenuhi seutuhnya.

---

## 6. Standar Konvensi Penamaan (Naming Conventions)

Konsistensi penamaan wajib ditaati di seluruh repositori:

### A. Backend (Laravel 12 / PHP)
- **Controller:** PascalCase dengan akhiran `Controller` (`SuratTugasController.php`). Gunakan nama method RESTful: `index`, `store`, `show`, `update`, `destroy`.
- **Service:** PascalCase dengan akhiran `Service` (`SuratTugasService.php`). Nama method berupa kata kerja deskriptif (`createSuratTugas`, `calculateRincianBiaya`).
- **Form Request:** PascalCase diawali aksi (`StoreSuratTugasRequest.php`, `UpdateSuratTugasRequest.php`).
- **Model:** Singular PascalCase (`SuratTugas.php`, `Pegawai.php`, `SatuanKerja.php`).
- **Tabel Database:** `plural_snake_case` (`surat_tugas`, `pegawais`, `satuan_kerjas`).
- **Foreign Key:** Ikuti arsitektur natural key GAWI (`satuan_kerja_kode`, bukan `satuan_kerja_id`).

### B. Frontend (React 19 / JavaScript)
- **Komponen / Page:** PascalCase (`SuratTugas.jsx`, `TindakLanjutModal.jsx`).
- **Custom Hook:** camelCase dengan awalan `use` (`useSuratTugas.js`, `useQuickSearch.js`).
- **Service API:** camelCase dengan akhiran `Service` (`perjalananDinasService.js`).
- **State / Variabel:** camelCase (`isModalOpen`, `filterTahun`, `setFilterTahun`).
- **Konstanta / Konfigurasi:** UPPER_SNAKE_CASE (`STATUS_STYLES`, `JENIS_LABELS`, `HEATMAP_COLOR_THEMES`).

---

## 7. Standar Format Respons API (Uniform REST Response)

Seluruh Controller backend Laravel **wajib** mengembalikan format respons JSON seragam:

### A. Respons Berhasil (HTTP 200 / 201)
```json
{
  "status": "success",
  "message": "Data berhasil disimpan.",
  "data": { ... }
}
```

### B. Respons Gagal / Validasi (HTTP 422 / 400 / 404 / 500)
```json
{
  "status": "error",
  "message": "Terdapat kesalahan pada isian formulir.",
  "errors": {
    "nomor_surat": ["Nomor surat sudah terdaftar."]
  }
}
```

### C. Pemetaan HTTP Status Code:
- `200 OK`: Pengambilan data (GET), pembaruan data (PUT/PATCH), atau penghapusan data (DELETE).
- `201 Created`: Pembuatan resource baru (POST).
- `400 Bad Request`: Payload rusak atau parameter tidak valid.
- `401 Unauthorized`: Belum login atau session token kedaluwarsa.
- `403 Forbidden`: Pengguna tidak memiliki role/hak akses yang memadai.
- `404 Not Found`: Data tidak ditemukan di database.
- `422 Unprocessable Content`: Gagal validasi Form Request.
- `500 Internal Server Error`: Kesalahan server/exception tak tertangani (wajib dicatat di `Log::error`).

---

## 8. Standar Transaksi Database (DB::transaction)

Untuk mencegah korupsi data atau data setengah tersimpan (*orphaned rows*):
1. **Wajib Membungkus Operasi Multi-Tabel:** Setiap kali operasi bisnis menulis ke **lebih dari satu tabel** (misal: buat Surat Tugas + entri Pelaksana + update status Permohonan), operasi **wajib** dibungkus dalam `DB::transaction()`.
2. **Contoh Pola Transaksi di Service:**
   ```php
   return DB::transaction(function () use ($validated, $user) {
       $suratTugas = SuratTugas::create($validated);
       $suratTugas->pelaksanas()->createMany($validated['pelaksana']);
       $suratTugas->permohonan()->update(['status' => StatusPermohonan::DISETUJUI]);
       return $suratTugas;
   });
   ```

---

## 9. Standar Keamanan Aplikasi (Application Security)

1. **Mass Assignment Protection:** Dilarang keras melakukan `Model::create($request->all())`. Selalu gunakan `$request->validated()` dari Form Request terisolasi.
2. **Enkripsi Payload Data Sensitif:** Untuk transmisi data sensitif dari formulir, selalu gunakan helper `encodePayload(formData)` di frontend dan dekripsi di backend sebelum validasi.
3. **Validasi Berkas Unggahan (Upload Security):**
   - Wajib validasi MIME Type dan ekstensi berkas secara eksplisit (`mimes:pdf,jpg,png,xlsx`).
   - Batas ukuran maksimal: 2MB untuk berkas gambar/kwitansi, 5MB untuk dokumen laporan PDF.
   - Simpan berkas menggunakan nama acak unik (*UUID/timestamp*) via `Storage::disk(...)` untuk mencegah serangan *path traversal*.
4. **Role-Based Access Control (RBAC) Terpusat (Wajib Tanpa Hardcode):**
   - **Dilarang keras menulis array/string nama role secara hardcoded** (seperti `['perjadin-operator', 'perjadin-ppk']` atau `$user->hasRole('perjadin-admin')`) secara tersebar di halaman, komponen, hook, controller, maupun service.
   - **Frontend (`frontend/src/constants/roles.js`):** Seluruh nama role (`ROLES`) dan grup hak akses fitur (`PERMOHONAN_PENUGASAN_ROLES`, `AKTIVITAS_ADMIN_ROLES`, `PERJADIN_ADMIN_ROLES`, `RAPAT_ADMIN_ROLES`, dll.) **wajib** didefinisikan dan diimpor dari `@/constants/roles.js`, lalu digunakan bersama `<RoleRoute allowed={...} excluded={...} />` atau `checkRole(user, GRUP_ROLES)`.
   - **Backend (`backend/config/roles.php` & `App\Support\RoleGroups`):** Seluruh grup role backend **wajib** didefinisikan di `config/roles.php` (kunci `groups`) dan diperiksa menggunakan `RoleGroups::hasGroup($user, 'nama_grup')` (mendukung exact match dan wildcard `*admin`, `*superadmin`, `informasi-*`).
   - Penambahan atau perubahan role untuk suatu fitur cukup dilakukan di file konfigurasi terpusat tersebut agar seluruh rute, sidebar, pencarian cepat, dan endpoint API otomatis sinkron.

---

## 10. Standar Penanganan Tanggal & Waktu (WIB / UTC+7)

Aplikasi GAWI beroperasi di wilayah Lampung (WIB / UTC+7):
1. **Penyimpanan di Database:** Simpan tanggal dan waktu dalam format standar ISO/MySQL `Y-m-d H:i:s` (WIB).
2. **Format Tampilan di Frontend:** Dilarang memformat tanggal langsung menggunakan fungsi bawaan browser mentah. Selalu gunakan helper terpusat di `@/lib/dateUtils`:
   - `formatTanggalIndo(dateStr)`: Format resmi Indonesia (contoh: *"25 November 2026"*).
   - `formatTimeAgo(dateStr)`: Format relatif (contoh: *"3 jam yang lalu"*).

---

## 11. Standar Error Handling & Logging

1. **Frontend:**
   - Seluruh operasi asinkron (API calls) wajib berada dalam blok `try-catch`.
   - Dilarang membuat blok catch kosong (*silent failure*). Tampilkan `showAlert.error(pesan)` yang solutif bagi pengguna.
2. **Backend:**
   - Tangkap exception yang tidak tertangani dan catat ke log sistem sebelum merespons HTTP 500:
     ```php
     Log::error($e->getMessage(), [
         'trace' => $e->getTraceAsString(),
         'user_id' => auth()->id()
     ]);
     ```

---

## 12. Standar Pengujian & Verifikasi Mutu (Quality Assurance)

1. **Verifikasi Build Frontend:** Setiap penambahan fitur atau refactoring wajib lolos build produksi tanpa error:
   ```bash
   npm run build
   ```
2. **Automated Testing Backend:** Setiap penambahan alur bisnis baru pada Service layer wajib dibuatkan pengujian di `tests/Feature/` untuk skenario positif dan negatif:
   ```bash
   php artisan test --filter=NamaFeatureTest
   ```

---

## 13. Lokasi Template Siap Pakai

Untuk mempermudah pengembang baru maupun existing mengikuti seluruh kaidah di atas, template siap pakai telah disediakan:

- **Frontend:** `docs/templates/frontend/`
  - `LayoutAndNavigationGuide.jsx` (Panduan standar Sidebar, Header, Breadcrumb, PageHeader, Footer)
  - `FormInputGuide.jsx` (Panduan standar Text Field/Input, Select, Searchable, FileUpload)
  - `TableAndPaginationGuide.jsx` (Panduan standar TableToolbar, Table, Status Badge, Pagination)
  - `ButtonGuide.jsx` (Panduan varian Intent & Icon Button)
  - `StandardPage.jsx` (Halaman utama CRUD terstandarisasi)
  - `useStandardPage.js` (Custom hook state, TanStack Query, pagination, dan API)
  - `StandardTable.jsx` (Komponen tabel terisolasi)
  - `StandardFormModal.jsx` (Modal Form Input/Edit dengan transisi `animate-modal-slide-up`)
  - `StandardDetailModal.jsx` (Modal Detail)
- **Backend:** `docs/templates/backend/`
  - `StandardController.php` (Thin Controller dengan Dependency Injection Service)
  - `StandardService.php` (Service layer dengan DB Transactions & exception handling)
  - `StandardRequest.php` (Form Request validation terpisah)

---

## 14. Standar Tambahan Arsitektur, UI, & Penyimpanan Berkas (`v1.12.0`)

1. **Formulir Satu Halaman Terstruktur (Single-Page Sectioned Form):**
   - Untuk halaman Tambah/Edit data (seperti Booking Rapat), **utamakan formulir satu halaman yang dibagi dalam kartu-kartu bagian bernomor** (contoh: `BookingFormSinglePage.jsx`) dibandingkan wizard multi-step, kecuali alur benar-benar membutuhkan verifikasi bertahap antar-langkah.
   - Sediakan validasi sisi klien dengan pesan Bahasa Indonesia yang jelas sebelum memanggil API.
2. **Baris Pill Statistik & Filter Cepat (`SummaryPillTabs`):**
   - Seluruh halaman daftar/tabel (Master Data, Transaksional, Monitoring, Dokumentasi, Pengaturan) wajib menggunakan komponen terpusat `@/components/ui/SummaryPillTabs` berupa baris tombol pill `rounded-full` dengan ikon dan badge jumlah tepat di atas `TableToolbar`.
   - Perhitungan angka `summary` dilakukan di backend melalui agregasi SQL sebelum menerapkan filter pill aktif (bukan hanya menghitung halaman paginasi saat ini).
3. **Dropdown di Dalam Modal Menggunakan React Portal (`createPortal`):**
   - Komponen dropdown/multi-select yang berada di dalam Modal wajib merender daftar opsinya menggunakan `createPortal(..., document.body)` dengan posisi `fixed` (contoh: `MultiSelect.jsx`) agar tidak terpotong `overflow-hidden` atau memunculkan *double scrollbar*.
4. **Penyimpanan Aset Statis & Font di Luar `storage/`:**
   - Berkas statis aplikasi seperti font PDF (`.ttf`) wajib disimpan di `backend/public/fonts/` (sejajar dengan `storage/`, bukan di dalam `storage/app/public`) agar aman dari pembersihan/reset storage, serta wajib memiliki fallback font bawaan (misal `dejavuserif`) agar tidak menyebabkan HTTP 500.
5. **Microservice Penyimpanan Berkas (`uploader/`) & Kebijakan `.gitignore`:**
   - Unggahan berkas terpusat melalui `UploaderStorageService` + `FileProxyController` (layanan FastAPI di `uploader/`), dengan batas ukuran ketat (500 KB gambar, 1 MB PDF).
   - File arsip `*.zip` wajib diabaikan di `.gitignore` (root, `backend`, `frontend`, `uploader`) agar berkas backup/ekspor tidak pernah ikut ter-commit.
6. **Visibilitas Data Aktif & Kepemilikan Data Operator (`created_by`):**
   - Pada Master Data (Pegawai, Mitra, Stakeholder), role operator/non-admin hanya menampilkan data berstatus aktif (`status = true`).
   - Untuk data yang boleh dibuat operator (Mitra & Stakeholder), simpan `created_by` (email pembuat) sehingga operator hanya dapat mengubah/menghapus data yang ia buat sendiri, sedangkan admin/superadmin dapat mengelola seluruh data sesuai cakupan satkernya.

