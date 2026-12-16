GAWI Frontend
=============

Proyek ini adalah frontend aplikasi **GAWI (Gerakan Administrasi Wujudkan Integrasi)** berbasis React yang digunakan untuk mengelola berbagai modul, termasuk Perjalanan Dinas (Surat Tugas, Laporan, dan Rincian Biaya), Rapat (Booking, Tindak Lanjut, Kalender, Monitoring), serta Dokumen (pengelolaan 11 jenis dokumen).

Menjalankan Aplikasi
--------------------

### Menggunakan Development Script

Dari root repository:

```bash
./run.sh
```

Atau dengan opsi kustom:

```bash
./run.sh --frontend-port 3000
./run.sh --help
```

### Manual

```bash
npm install
npm run dev
```

Perubahan Terbaru
-----------------

### v1.9.0 (2026-10-16)

- **Sistem Tema & Kustomisasi UI**: Penambahan context tema (`ThemeContext.jsx`) dengan 8 pilihan palet warna (Oranye GAWI, Biru Samudera, Hijau Zamrud, Indigo Modern, Ungu Royal, Teal Pesisir, Mawar Anggun, Sian Segar) dan mode Gelap/Terang (Dark/Light Mode). Dilengkapi halaman `/pengaturan/tema` baru berlayout full-width (`w-full`) dengan pratinjau kartu interaktif dan penyimpanan preferensi di `localStorage` (menu dan akses dibatasi khusus untuk pengguna dengan role `*-superadmin`).
- **Indikator Pemuatan Halaman Global (PageLoading)**: Indikator loading menggunakan React Portal ke `document.body` dengan layer `z-[99999]`, efek blur halus (`backdrop-blur-xs`), background overlay semi-transparan yang menutup 100% viewport hingga footer, animasi 3 titik (biru, hijau, oranye), serta memblokir klik menu lain selama transisi rute halaman berlangsung.
- **Pencarian Cepat Global (QuickSearchModal)**: Fitur modal pencarian cepat di Header via shortcut `Ctrl+K` / `⌘K` untuk navigasi instan ke formulir pembuatan dokumen, modul operasional, master data, arsip, dokumentasi, dan pengaturan sesuai role.
- **Standarisasi PageHeader & ActionDropdown**: Komponen header halaman terpadu di seluruh modul aplikasi serta dropdown aksi baris tabel yang konsisten dan ramah aksesibilitas.
- **Renaming Dokumen Menjadi Arsip & Dynamic Heatmap**: Menu sidebar "Dokumen" diubah menjadi "Arsip" dengan icon `archive`. Heatmap sebaran arsip per bulan dan legendanya pada `Monitoring.jsx` berubah dinamis mengikuti palet warna tema aktif pengguna (8 varian) lengkap dengan dukungan mode gelap.
- **Burger Toggle Icon Dinamis**: Menampilkan icon `<` saat sidebar terbuka dan icon `>` saat sidebar menciut/tertutup, baik pada desktop (`Sidebar.jsx`) maupun mobile toggle button (`Header.jsx`).
- **Pembersihan Nilai Bawaan / Mock (Pure Database)**: Menghapus seluruh data tiruan hardcoded pada Dashboard, Panduan, Diskusi, dan Log Perubahan sehingga 100% membaca data murni dari database atau menampilkan clean empty state.
- **Formulir Surat Tugas & Rapat**: Perbaikan form pengeditan surat tugas (`SuratTugasEdit.jsx`), template Excel peserta rapat, pencarian mitra/pegawai aktif, dan pewarnaan status booking rapat.

### v1.8.0 (2026-10-02)

- **Fitur Informasi — Master Menu & Approval Workflow**: Penambahan halaman `Informasi.jsx` di bawah menu Master Data untuk mengelola pengumuman/berita. Mendukung UI adaptif berdasarkan role: `informasi-operator` hanya dapat membuat berita (draft) dan mengajukan persetujuan (icon Send), sementara `informasi-admin` & `informasi-superadmin` melihat tombol Setujui, Tolak (dengan modal alasan), dan Publikasikan. Menggunakan `RichTextEditor` berbasis Slate untuk isi berita dan `TagInput` untuk cloud tags.
- **Informasi Popup Dashboard**: Menambahkan komponen `InformasiPopup.jsx` di halaman Dashboard yang selalu muncul (tanpa sessionStorage dismissal) apabila terdapat pengumuman aktif. Berbentuk carousel dengan dot navigation, animasi geser, styling kategori berwarna, merender richtext, dan menampilkan status approval, durasi tayang, serta cloud tags.
- **Sidebar Dinamis Master Menu**: Bagian `MASTER` di `Sidebar.jsx` kini otomatis muncul bila user tidak punya hak akses data master lainnya tetapi punya hak akses role `informasi-*`, dengan merender menu Informasi.

### v1.7.1 (2026-09-30)

- **Fix Menu Tindak Lanjut Rapat Data Tidak Muncul**: Perbaiki 3 akar masalah utama: (a) `hooks/useDataTable.js` sekarang mendeteksi dan **unwrap payload API double-wrapped** `{status:'success', data: paginator_object}` (sebelumnya array items selalu `[]` karena `payload.data` adalah Object Paginator bukan Array); (b) **visibilitas data** diatur ulang: FE menampilkan SEMUA tindak lanjut untuk seluruh pegawai BPS & role `rapat-*` (READ-ONLY untuk semua kecuali PIC) → TIDAK lagi filter satuan kerja otomatis; (c) Admin rapat `checkRole` signature benar `checkRole(user, roles)` (sebelumnya tanpa argumen user → admin ikut ter-filter satker).
- **Rename Kolom PIC → `pic_nip_baru` Backward Compat FE**: Helper `isPicOf(item)` accept 2 nama field: `item.pic_nip_baru ?? item.penanggung_jawab_nip_baru`. Label nama PIC fallback 3 level: `item.pic?.nama || item.penanggungJawab?.nama || item.penanggung_jawab?.nama || '-'`.
- **Rule Ikon Upload Peserta Booking Rapat Baru (Booking.jsx)**: `canUploadPeserta(item)` DIHAPUS bypass admin rapat. Ikon Upload HANYA muncul JIKA: (1) user nip login (`user.nip_baru || user.pegawai.nip_baru`) == `pembuat_booking_nip_baru` **ATAU** `notulis_nip_baru` booking; (2) `isPesertaKosong = Math.max(Number(item.jumlah_peserta ?? 0), (item.peserta ?? []).length) <= 0` (jumlah peserta tabel peserta BENAR-BENAR NOL dari hitung real row relasi yang dikirim BE v1.7.1).
- **Fix Button Confirm Submit Dokumen Rapat (BookingSubmit.jsx)**: `showAlert.confirm(title, text, 'Ya, Submit!')` → 3rd arg eksplisit (sebelumnya default `'Ya, Hapus!'` karena lupa kirim argumen ketiga).
- **Fix TindakLanjut.jsx Lupa Import `Input`**: Ditambahkan `import Input from '../../components/ui/Input';` agar modal form tambah progres (progress %) tidak crash render.

### v1.7.0 (2026-09-26)

- **Restruktur 4-Step Form Booking Rapat**: Form BookingCreate/BookingEdit dipisah menjadi 4 langkah: Step1 Umum (layout 9:3 Nama Kegiatan : Jenis Rapat, jumlah_peserta otomatis count dari tabel Step 2, hapus input manual jumlah_peserta), Step2 Petugas & Peserta (3 SearchableSelect PJ/Pemimpin/Notulis berdasarkan nama pegawai kolom `nama` tanpa gelar, tabel peserta CRUD modal, Import CSV dengan validasi per baris & Download Template CSV header `nama,nip_nik,jabatan,satker,kategori`), Step3 Konsumsi (checkbox, jumlah_konsumsi hanya jika ada checklist, catatan selalu), Step4 Review & Submit jumlah peserta otomatis count.
- **Standarisasi Header Back Button ←**: Pattern Button `rounded-full w-10 h-10 p-2` `variant="outline"` dengan icon `ArrowLeft` size 20 di kiri Title + Subtitle (flex gap-4). Diterapkan pada BookingDetail.jsx, BookingSubmit.jsx, BookingCreate.jsx, dan BookingEdit.jsx. onClick `navigate('/rapat/booking')`.
- **Step1 UX Bulan & Menit Kelipatan 15**: Konstanta `NAMA_BULAN` = ['Januari'...'Desember'] untuk dropdown Bulan pada panel Cek Ketersediaan (nama bulan bukan 01-12). Field Waktu Mulai & Waktu Selesai (`<Input type=time>`) ditambah `step="900"` (pilihan menit HANYA kelipatan 00/15/30/45).
- **BookingSubmit Warna Draft vs Submit Berbeda Visual**: Tombol `Simpan Sebagai Draft tetap `variant="outline"` abu. Tombol `Submit Dokumen Rapat` className override solid oranye `!bg-orange-600 !text-white !border-orange-700 shadow-sm` agar kontras dan tidak tertukar.
- **Role rapat-admin & rapat-superadmin CRUD Full Booking + List Filter Satker Aktif**: `Booking.jsx` & `BookingDetail.jsx` helper canEdit/canDelete/canSubmit/canUploadPeserta aktif untuk admin dan pembuat. Icon Upload Peserta di kolom Aksi Booking.jsx HANYA muncul jika canUploadPeserta (admin/pembuat) && isPesertaKosong (jumlah_peserta <= 0).
- **Sidebar Rapat Group Monitoring Expandable**: State `isRapatMonitoringOpen` di bawah Tindak Lanjut dengan detail/summary group, child 3 SubLink (Kalender → Statistik → Rekapitulasi). `App.jsx` route `/rapat/monitoring/kalender|statistik|rekapitulasi` + 3 Navigate backward compat route lama. Breadcrumb `[Home, Rapat, Monitoring, submenu]`.
- **BookingDetail Status Approval Dipindah Sidebar Compact List**: Approval pindah dari tengah ke sidebar kanan bawah (di bawah Ringkasan + Submit Dokumen) — layout list vertikal compact block per jenis Approval Umum/TI, flex kiri-kanan status badge, catatan box kecil — bukan tabel 4 kolom.
- **Permohonan 3 Lokasi Jadi 3 Baris Step2 & 3 Surat Tugas**: `pelaksanaUtils.js` composite key groupPelaksanasByBlock = block_index|tgl_berangkat|tgl_pulang|lokasi_tujuan` — 3 lokasi beda = 3 baris Step2, DILARANG fallback nama `String(id)` — Fallback 3-tier SELALU STRING: `pegawai.nama` → `pelaksana_label.split(',')[0]` → `'-'`.
- **PermohonanFormBase: namaList render baris & SuratTugasController parsePelaksanaInput assign block_index sesuai composite key.
- **AuthProvider Override perjadin-operator-keuangan create master pegawai/mitra: HAPUS guard `!isReadOnlyRole` di button Tambah master Pegawai.jsx & Mitra.jsx (operator keuangan dapat create.
- **Kalender Rapat Fix toLocalDateKey & Modal WIB Range & Lokasi & Link Detail Slug**: `Kalender.jsx` toLocalDateKey` helper `getFullYear/getMonth+1/getDate` LOCAL getter fix agenda tidak lagi masuk ke tanggal sehari sebelumnya. `00:00 WIB UTC). Modal: format waktu `HH.MM WIB` range, lokasi ruangan jika offline strip jika online, footer Lihat Detail `navigate('/rapat/booking/view/${slug}`.
- **Submit Dokumen Rapat Guard canSubmitDokumen 2-Layer**: Frontend hide button + redirect saat mount; Backend canSubmitDokumen() return 403. Whitelist = `rapat-superadmin/rapat-admin OR nip in {pembuat booking nip, notulis nip, penanggung jawab nip}.
- **BookingDetail Fix useAuth import dari AuthContext.jsx bukan AuthProvider.jsx → build error useAuth not exported fixed.
- **LogPerubahan.jsx formatTanggalRilis id-ID long `5 September 2026`.
- **Dashboard Rapat Hari Ini HomeController return slug + nama Penanggung Jawab (relasi penanggungJawab.nama). Dashboard.jsx onClick card navigate /rapat/booking/view/${slug} bukan id integer.
- **Services pegawaiService/mitraService default active_only=1 lookup status aktif filter kecuali list master data.

### v1.6.0 (2026-09-04)

- **Master Data Akun Bank — Mitra Support**: Form, filter, tabel, import, dan export akun bank mendukung dua tipe pemilik: Pegawai (Organik) dan Mitra. Tambahkan Tipe selector di filter toolbar dan form modal. Lookup Pegawai/Mitra berubah berdasarkan tipe yang dipilih.
- **Import Pelaksana — Validasi & Preview (Step 2 Permohonan)**: Setiap baris Excel = 1 surat tugas. Validasi per baris: kategori wajib Organik/Mitra, tidak boleh campur dalam 1 baris, NIP/NIK harus ditemukan di server. Preview modal menampilkan ringkasan jumlah surat tugas, detail per baris (nama, lokasi, tanggal), dan error/warning. User harus mengkonfirmasi sebelum data di-import.
- **Template Import Pelaksana — Multi-NIP**: Kolom NIP/NIK mendukung beberapa NIP dipisah koma dalam 1 baris untuk beberapa pelaksana dalam 1 surat tugas yang sama.
- **Tabel Surat Tugas — Daftar Pelaksana**: Kolom Jumlah Pelaksana dapat diklik untuk menampilkan modal berisi daftar pelaksana beserta nama, NIP/NIK, kategori (Organik/Mitra), dan status ketua tim.
- **Footer Versi**: Default versi diperbarui dari `v1.0.0` ke `v1.5.0`.
- **Tambah Foto Laporan**: Tombol Tambah Foto disabled jika sudah mencapai batas 4 foto.
- **Tabel Laporan — Kolom Tipe**: Kolom Tipe dihitung dari `p.pegawai` atau `p.mitra` jika `tipe_pelaksana` kosong.

### v1.5.0 (2026-08-15)

- **Struktur Pelaksana nip_nik**: Form penugasan kini menggunakan struktur data `nip_nik` tunggal dan `tipe_pelaksana`.
- **Snapshot Histori**: Halaman Detail Surat Tugas dan Detail Laporan menampilkan data jabatan/pangkat dari snapshot histori pelaksana.
- **Lebar Kolom UI**: Penyesuaian lebar kolom Nomor Surat Tugas pada tabel agar tidak terpotong.
- **Otorisasi Mandiri**: UI mendukung update status kehadiran mandiri bagi pegawai organik yang terdaftar sebagai pelaksana.
- Halaman dan service `zoom booking` lama dihapus.
- Alur rapat online/hybrid tetap tersedia melalui modul `Rapat` (booking + approval + dokumentasi).
- Integrasi dokumentasi mengikuti backend terbaru (relasi user pada panduan/diskusi/vote menggunakan email).
- Halaman login terintegrasi dengan endpoint Pengaturan Aplikasi backend (`/api/pengaturan/aplikasi`) melalui `appSettingsService`.
- Informasi identitas aplikasi di halaman login (nama aplikasi, kepanjangan/tagline, deskripsi, versi) dirender dinamis dari API dengan fallback aman saat request gagal.
- Link source code tidak ditampilkan pada halaman login.

### Laporan Perjalanan Dinas – Fitur Baru

- **Preview Laporan (Step 3 Review & Submit)**
  - Tombol **Preview Laporan** (icon `Printer`) ditambahkan di footer step 3 (Review & Submit) pada form pembuatan/pengeditan laporan.
  - Sebelum preview, data laporan otomatis di-save sebagai draft terlebih dahulu.
  - PDF di-generate dari data form yang sedang diisi dan dibuka di tab baru.

- **Preview Laporan (Halaman Detail)**
  - Tombol **Preview Laporan** (icon `Printer`) ditambahkan di header halaman detail laporan (`/perjalanan-dinas/laporan/view/{slug}`).
  - Logika preview:
    - Jika laporan sudah **upload** (ada `file_path`): menampilkan PDF yang sudah di-upload dari storage.
    - Jika laporan sudah **submit** (belum upload): generate PDF via mPDF dari data laporan.
    - Jika laporan masih **draft**: menampilkan error.

- **Step Pelaksana Tugas (Step 2)**
  - Form laporan perjalanan dinas kini memiliki 4 step:
    1. Hasil Perjalanan
    2. **Pelaksana Tugas** (baru)
    3. Rincian Biaya
    4. Review & Submit
  - Step "Pelaksana Tugas" menampilkan checklist daftar pelaksana dari surat tugas yang dipilih.
  - Tersedia checkbox **"Pilih Semua"** untuk memilih/menghapus semua pelaksana sekaligus.
  - Setiap perubahan checklist langsung dipanggil ke API `PUT /perjalanan-dinas/pelaksana/{id}` untuk memperbarui `status_kehadiran` (1=berangkat, 0=tidak berangkat).

- **Autosave pada Step 1 (Hasil Perjalanan)**
  - Fitur autosave debounce 2 detik aktif di step 1 "Hasil Perjalanan".
  - Setiap perubahan pada field `agenda`, `daftar_pejabat`, `photos`, atau `biayaItems` akan memicu auto-save setelah 2 detik tidak ada aktivitas.
  - Menggunakan mekanisme snapshot untuk menghindari save redundant (tidak ada perubahan = tidak ada request).
  - Indicator "Menyimpan..." (dot orange berkedip) ditampilkan di header saat proses autosave berlangsung.
  - `handleNext` dan `handleBack` kini menggunakan `saveDraft()` (silent) alih-alih `handleSubmit` (dengan alert), sehingga transisi step lebih smooth.

- **Otorisasi Edit Surat Tugas**
  - Tombol **Edit** pada tabel Surat Tugas hanya muncul jika:
    - `pembuat_nip_baru` pada Surat Tugas sama dengan `pembuat_nip_baru` pada Permohonan terkait.
    - Keduanya sama dengan `nip_baru` pengguna yang sedang login.

- **Preview Laporan (Halaman Detail)**
  - Tombol **Preview Laporan** (icon `Printer`) dipindahkan ke bagian bawah halaman detail laporan, disejajarkan dengan tombol Kembali di kiri-kanan.

- **Preview Surat Tugas (Halaman Detail)**
  - Tombol **Preview Surat Tugas** (icon `Printer`) ditambahkan di bagian bawah halaman detail surat tugas, disejajarkan dengan tombol Kembali di kiri-kanan.
  - PDF di-generate menggunakan `generateSuratTugasPdf` dan dibuka di tab baru.

- **Penghapusan Kolom Kehadiran dari Detail Surat Tugas**
  - Kolom **Kehadiran** dihapus dari tabel pelaksana pada halaman detail surat tugas. Data kehadiran hanya dikelola di step Pelaksana Tugas pada form laporan.

Perjalanan Dinas – Upload/Download Dokumen
------------------------------------------

### Dashboard
- **Perjalanan Dinas Hari Ini**
  - Menampilkan daftar perjalanan dinas yang aktif pada hari ini.
  - Kolom **Aksi** menggantikan Sumber Anggaran:
    - **Detail** (Icon `Info`): Navigasi ke halaman detail Surat Tugas (`/penugasan/surat-tugas/view/{id}`).
    - **Surat Tugas** (Icon `PdfIcon`): Mengunduh file PDF Surat Tugas dengan format nama `Surat_Tugas_{nomor_surat}.pdf`.

### Surat Tugas
- **Preview & Download**
  - Menggunakan `downloadSuratTugasPdf` service untuk mengunduh PDF dengan autentikasi (Blob).
  - Penanganan nama file otomatis berdasarkan nomor surat tugas untuk memudahkan identifikasi.

### Rekapitulasi
- **Rekap By Akun**
  - Menampilkan rekapitulasi anggaran berdasarkan akun.
  - Kolom **Kode Akun** kini menampilkan **Nomor Surat Tugas** (jika tersedia) di bawah kode akun untuk referensi silang yang lebih baik.
  - Tombol **Advanced Search** dan **Export** disejajarkan secara horizontal untuk tata letak yang lebih rapi.
  - Link file bukti (Surat Tugas, Laporan, dsb) menggunakan ukuran icon yang lebih proporsional.

### Laporan

- **Edit Laporan**
  - Tombol **Edit Laporan** muncul jika:
    - Status laporan: `draft`
    - Pengguna yang login adalah `superadmin` ATAU termasuk dalam daftar **Pelaksana** pada Surat Tugas yang terkait.

- **Upload Laporan (PDF)**
  - Endpoint: `POST /api/perjalanan-dinas/laporan/{id}/upload`
  - Field file: `file_laporan`
  - Di tabel Laporan:
    - Icon **Upload** muncul jika:
      - Status laporan: `submit`, `finish`, atau `selesai`
      - `file_path` laporan masih kosong
    - Setelah upload berhasil dan `file_path` terisi, icon Upload otomatis disembunyikan.

- **Download Laporan (PDF)**
  - Endpoint: `GET /api/perjalanan-dinas/laporan/{id}/download`
  - Nama file unduhan: `Laporan_{nomor_surat_tugas}.pdf`
    - Nomor surat diambil dari salah satu field berikut (sesuai data yang tersedia):
      - `nomor_surat_tugas`
      - `no_surat_tugas`
      - `surat_tugas.no_surat` atau `surat_tugas.nomor_surat`

### Kwitansi (Rincian Biaya)

- **Generate Rincian Biaya**
  - Endpoint: `GET /generations/rincian-biaya/{slug}/generate-pdf`
  - Fitur:
    - Sebelum mengunduh, muncul modal **Input Data SPD** untuk mengisi `spd_no` (Nomor SPD) dan `spd_tanggal` (Tanggal SPD).
    - Data SPD tersebut dikirimkan ke server sebagai query parameter.
    - Dilengkapi dengan *progress bar* (loading) selama proses pembuatan file di server.
    - Mendukung format file dinamis (ZIP/PDF/DOCX) sesuai dengan `Content-Type` yang dikembalikan oleh server.
    - Penamaan file otomatis: `Rincian_Biaya_{nomor_surat}.{ekstensi}`.

- **Upload Kwitansi (PDF)**
  - Endpoint: `POST /api/perjalanan-dinas/laporan/{id}/upload-kwitansi`
  - Field file: `file_kwitansi`
  - Di tabel Rincian Biaya:
    - Icon **Upload Kwitansi** muncul jika:
      - `canShowKwitansi` terpenuhi (status finish/selesai atau approve & semua rincian approve)
      - `kwitansi_path` pada Laporan masih kosong

- **Download Kwitansi (PDF)**
  - Endpoint: `GET /api/perjalanan-dinas/laporan/{id}/download-kwitansi`
  - Sumber path: `kwitansi_path` pada data Laporan yang terkait dengan baris Rincian Biaya
  - Nama file unduhan: `Kwitansi_{nomor_surat_tugas}.pdf`
    - Nomor surat diambil dari field nomor surat tugas pada data yang terkait (Surat Tugas/Laporan).

Catatan
-------

- Ikon yang digunakan:
  - Upload: `Upload` dari `lucide-react`
  - Download: `Download` dari `lucide-react`
- Seluruh logika visibilitas icon (show/hide) dikendalikan oleh:
  - Status data (`status` laporan/rincian biaya)
  - Keberadaan `file_path` untuk Laporan
  - Keberadaan `kwitansi_path` untuk Kwitansi

UI & Styling
------------

- **Konsistensi Tampilan**:
  - Menggunakan font **Inter** dan **Material Symbols** yang dimuat melalui CDN untuk memastikan konsistensi di berbagai browser (termasuk mode Incognito).
  - Dipaksakan menggunakan tema **Light Mode** secara global untuk menjaga visibilitas elemen UI.
  - Tailwind CSS v4 dikonfigurasi untuk mendukung varian `dark` dengan kelas `.dark` jika diperlukan di masa depan.

Manajemen Rapat
---------------

Modul ini digunakan untuk mengelola seluruh siklus kegiatan rapat, mulai dari pemesanan (booking), monitoring jadwal, tindak lanjut, hingga rekapitulasi.

### Fitur Utama

- **Booking Rapat** (`/rapat/booking`):
  - Form pemesanan multi-langkah yang intuitif untuk mengajukan permohonan rapat.
  - **Step 1 (Informasi Dasar)**: Mengisi nama kegiatan, jenis rapat, jumlah peserta, jadwal, serta pemilihan ruangan (untuk offline/hybrid) dan akun Zoom (untuk online/hybrid).
  - **Step 2 (Petugas & Konsumsi)**: Memilih Penanggung Jawab, Pemimpin Rapat, dan Notulis menggunakan *searchable dropdown*. Pengguna juga dapat menentukan kebutuhan konsumsi.
  - **Step 3 (Konfirmasi)**: Menampilkan ringkasan dari data yang telah diisi sebelum disubmit.

- **Tindak Lanjut Rapat** (`/rapat/tindak-lanjut`):
  - Menampilkan daftar tindak lanjut hasil rapat dengan informasi: rapat, tanggal, uraian TL, PJ, deadline, status, dan progress.
  - Filter berdasarkan status (`belum`, `sedang`, `selesai`) dan bulan.
  - Form tambah/edit tindak lanjut dengan modal yang mencakup:
    - Pilih rapat, uraian (textarea), penanggung jawab, deadline.
    - Status dan progress (slider 0-100%).
  - Detail modal menampilkan info lengkap rapat + progress tindak lanjut.

- **Kalender Rapat** (`/rapat/kalender`):
  - Tampilan kalender bulanan dengan event rapat berwarna berdasarkan jenis:
    - **Online**: Biru (`#008ED6`)
    - **Offline**: Hijau (`#65b32d`)
    - **Hybrid**: Oranye (`#E4851A`)
  - Navigasi bulan (prev/next) dan tombol "Hari Ini".
  - Filter berdasarkan jenis rapat dan satuan kerja.
  - Klik event → modal detail rapat (nama, lokasi, waktu, peserta, status).

- **Monitoring Rapat** (`/rapat/monitoring`):
  - **Statistik Rapat**: 4 kartu (Total, Selesai, Sedang Berlangsung, Akan Datang) yang dapat diklik untuk melihat daftar rapat dalam modal.
  - **Statistik Tindak Lanjut**: 3 kartu (TL Selesai, TL Sedang, TL Belum) dengan fitur klik untuk melihat daftar rapat terkait.
  - **Grafik**: Line chart tren rapat + pie chart distribusi jenis rapat (layout 8:4).
  - **Filter**: Periode (Harian/Mingguan/Bulanan), Tahun, dan Bulan (Semua / Januari - Desember).

- **Log Perubahan** (`/dokumentasi/log-perubahan`):
  - Menampilkan changelog aplikasi dari config `CHANGE_LOGS` di database.
  - Setiap versi menampilkan tanggal, daftar perubahan dengan badge type (added/fixed/changed/removed/security) dan scope (BE/FE).
  - Menu di sidebar sejajar dengan Panduan dan Diskusi di bawah seksi Dokumentasi.

- **Rekapitulasi Rapat** (`/rapat/rekapitulasi`):
  - Menyajikan data statistik jumlah rapat dalam dua tab:
    1.  **Rekap per Satker**: Menampilkan rincian jumlah rapat (Online, Offline, Hybrid) per bulan untuk Satuan Kerja yang dipilih.
    2.  **Semua Satuan Kerja**: Menampilkan total jumlah rapat per bulan untuk semua Satuan Kerja, diurutkan berdasarkan kode Satker.
  - Terdapat fitur **pencarian** pada tab "Semua Satuan Kerja" untuk memudahkan filter.
  - Seluruh tabel rekapitulasi dapat diekspor ke dalam format file **Excel (.xlsx)**.

- **Master Data Ruangan** (`/master/ruangan`):
  - Menyediakan antarmuka untuk manajemen data ruangan rapat (CRUD - Create, Read, Update, Delete).
  - Data yang dikelola meliputi nama ruangan, lokasi, kapasitas, dan status ketersediaan.
  - Superadmin dapat melihat dan mengelola ruangan untuk semua Satuan Kerja, sedangkan admin biasa hanya dapat mengelola ruangan di Satuan Kerjanya sendiri.

Master Data – Jabatan Perjadin
------------------------------

Modul ini digunakan untuk mengelola pejabat penanggung jawab keuangan (KPA, PPK, dan Bendahara) untuk setiap Satuan Kerja dan tahun anggaran.

### Pejabat yang Dikelola
- **Kuasa Pengguna Anggaran (KPA)**: Mengelola NIP dan nama KPA.
- **PPK PPIS (Pejabat Pembuat Komitmen PPIS)**: Sebelumnya menggunakan field `nip_ppk`, kini telah diperbarui menjadi `nip_ppk_ppis`.
- **PPK Dukman (Pejabat Pembuat Komitmen Dukman)**: Field baru `nip_ppk_dukman` untuk mendukung pemisahan peran PPK sesuai struktur organisasi terbaru.
- **Bendahara Pengeluaran**: Mengelola NIP dan nama Bendahara.

### Fitur Utama
- **CRUD Operasi**: Mendukung penambahan, pengeditan, penghapusan, dan melihat detail jabatan per satker per tahun.
- **Import & Export Excel**:
  - Format template Excel telah diperbarui untuk menyertakan kolom **NIP PPK PPIS** dan **NIP PPK Dukman**.
  - Mendukung ekspor data jabatan ke format `.xlsx`.
- **Status Aktif/Non-Aktif**: Memungkinkan pengaturan status jabatan untuk tahun anggaran tertentu.

Manajemen Dokumen
-----------------

Modul ini digunakan untuk mengelola 11 jenis dokumen dengan fitur penomoran, verifikasi, dan monitoring.

### Jenis Dokumen
- **Surat Masuk**: Nomor urut saja, dibuat langsung oleh arsiparis
- **Surat Keluar**: Format `B-X/18000/KP.390/YYYY`
- **Sertifikat**: Format `B-X/18000/KP.390/YYYY` (bisa satuan/range)
- **Penghargaan**: Format `B-X/18000/KP.390/YYYY`
- **Laporan**: Format `Nomor X Tahun YYYY`
- **Nota Dinas**: Format `X/18000/KD.ABC/YYYY`
- **Memo**: Format `X/18000/KD.ABC/YYYY`
- **SOP**: Format `Nomor X Tahun YYYY`
- **Koperasi**: Format `B-X/18000/KOP/YYYY`
- **DWP**: Format `B-X/18000/DWP/YYYY`
- **FP BOS**: Format `B-X/18000/KP.390/YYYY`

### Fitur Utama
- **Tabel Reusable**: Komponen `DokumenPage` yang digunakan untuk semua jenis dokumen dengan parameter `jenis` dari URL.
- **Toolbar**: Search, filter Satker, filter Tahun, tombol Export Data dan Tambah.
- **Tabel**: Kolom No, Nomor, Tanggal, Judul, Satker, Status, Aksi (Lihat, Edit, Hapus, Verifikasi, Download).
- **Pagination**: Komponen pagination di kanan bawah tabel.
- **Monitoring**: Halaman monitoring dengan statistik status dokumen (Draft, Proses, Approved, Final, Rejected).
- **Roles**: 5 role khusus dokumen (dokumen-superadmin, dokumen-admin, dokumen-kepala, dokumen-arsiparis, dokumen-operator).
- **Permissions**: 77 permission untuk 11 jenis dokumen.

### URL
- `/dokumen/pengajuan/surat-masuk` - Daftar Surat Masuk
- `/dokumen/pengajuan/surat-keluar` - Daftar Surat Keluar
- `/dokumen/pengajuan/sertifikat` - Daftar Sertifikat
- `/dokumen/pengajuan/penghargaan` - Daftar Penghargaan
- `/dokumen/pengajuan/laporan` - Daftar Laporan Dokumen
- `/dokumen/pengajuan/nota-dinas` - Daftar Nota Dinas
- `/dokumen/pengajuan/memo` - Daftar Memo
- `/dokumen/pengajuan/sop` - Daftar SOP
- `/dokumen/pengajuan/koperasi` - Daftar Koperasi
- `/dokumen/pengajuan/dwp` - Daftar DWP
- `/dokumen/pengajuan/fp-bos` - Daftar FP BOS
- `/dokumen/monitoring` - Monitoring Dokumen
