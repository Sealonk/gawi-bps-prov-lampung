# Service BMN (data contoh)

Semua service di folder ini membaca dan menulis data contoh di `localStorage` lewat `bmnDemoStore.js`.
Isi foto dan PDF disimpan di IndexedDB lewat `berkasService.js`. Tidak ada permintaan ke server. **Jangan rilis ke produksi sebelum disambungkan ke API.**

## Menjalankan demo tanpa backend

1. Isi `VITE_BMN_DEMO_MODE=true` di `frontend/.env.local`.
2. Jalankan `npm run dev`, lalu buka `/bmn`.

`VITE_BMN_DEMO_MODE` hanya berlaku pada `npm run dev`; build selalu mengabaikannya.

## Deploy preview ke Vercel

1. Root Directory: `frontend`.
2. Isi `VITE_BMN_PREVIEW_DEPLOY=true` hanya untuk environment **Preview** dan hanya untuk branch demo ini.
3. Variabel lain tidak perlu diisi. Jangan salin API key: semua `VITE_*` terbaca publik.
4. Periksa Deployment Protection. Bila aktif, scan QR di HP akan meminta login Vercel.

**Flag ini mematikan login seluruh aplikasi. Jangan aktifkan di produksi atau branch `main`.**
`vite.config.js` menggagalkan build Vercel bila flag aktif pada branch `main`.

Data tersimpan per perangkat. Snapshot dan PDF yang dibuat di laptop tidak muncul di HP;
yang tampil di semua perangkat hanya data contoh dari `seed/`.

## Menyambungkan ke backend

Bentuk respons sudah sama dengan API: `{ status, message, data, errors }` dan paginator Laravel di `data`.
Ganti isi fungsi di folder ini dengan panggilan axios. Acuan endpoint ada di `../bmnService.js`.
Hook dan halaman tidak perlu diubah.

## Yang belum ada di backend

| Field / nilai | Tabel | Keterangan |
|---|---|---|
| `jenis_pengajuan = pengembalian` | pengajuan | Saat ini pengembalian memakai endpoint `complete` |
| `posisi`, `riwayat_posisi[]`, `diajukan_pada`, `selesai_pada` | pengajuan | Posisi tiket dan perhitungan hari kerja |
| `rekomendasi_tim_ti`, `rekomendasi_ti_oleh`, `rekomendasi_ti_nip`, `rekomendasi_ti_pada` | pengajuan | Rekomendasi beserta penulis dan waktunya |
| `rekanan_id`, `riwayat_rekanan[]`, `eksekutor`, `hasil`, `kondisi_awal` | pengajuan | Alur perbaikan; posisi baru `ditunda` dan `serah_kembali` |
| `foto_barang`, `foto_nup`, `nota_perbaikan` | pengajuan | Berkas; dua foto wajib untuk perbaikan |
| `hasil` = `selesai_langsung`, `ditutup_kendala`, `ditutup_belum_bisa` | pengajuan | Tiket ditutup Admin BMN tanpa rekanan; kondisi akhir mengikuti pilihannya |
| `barang_didaftarkan_ids[]` | pengajuan | Barang yang didaftarkan dari usulan pengadaan |
| `kondisi_kembali`, `dikembalikan_ids` | pengajuan | Pengembalian per barang |
| `target_pemegang_*`, `target_lokasi` | pengajuan | Penyerahan / pindah kepemilikan |
| `kondisi` | barang | Dua nilai baru: `Baik - Ada Kendala` dan `Baik - Tidak Bisa Digunakan` |
| `spesifikasi`, `nama_lain`, `foto`, `nota_pembelian`, `usulan_penghapusan` | barang | Data master dan Penampungan |
| `software[]` | barang | `jenis`: `lisensi` (melekat) atau `subscription` |
| `qr_lama`, `terkunci` | barang | Stiker lama dan barang yang sudah dihapuskan |
| `pada`, `lampiran[]` (`label`, `berkas`) | riwayat | Jam kejadian serta foto dan nota yang tampil di histori dan Galeri Foto |
| Aksi massal usulan penghapusan (`ids[]`) | endpoint baru | Barang yang statusnya tidak sesuai dilewati; respons memuat `diproses` dan `dilewati` |
| `jenis_aktivitas = perpindahan_lokasi` | riwayat | Laporan Barang Berpindah |
| Tabel rekanan | baru | Belum ada di backend |
| Tabel SK penghapusan (`nomor_sk`, `tanggal_sk`, `dokumen`, `barang_ids[]`) | baru | Satu SK untuk banyak barang |
| Tabel laporan perpindahan (`asal`, `tujuan`, `status`, pelapor, pemutus) | baru | Menunggu persetujuan Admin BMN |
| Tabel ruangan dan snapshot DBR (`periode`, salinan `barangs[]`, `pdf`) | baru | `periode`: `2026-T2` atau `2026-06`. `id` ruangan dicetak pada QR pintu, jadi tidak boleh berubah |
| Endpoint DBR publik | baru | Tanpa login; nama pemegang harus dibuang di server |

## TODO: menunggu konfirmasi Pak Darman / Pak Teguh

1. **Matriks role**: kepastian izin Pegawai Biasa, Admin TI, dan Admin BMN.
2. **Penamaan**: "Penyerahan" atau "Pindah Kepemilikan".
3. **Status Ditolak**: apakah diperlukan di semua alur.
4. **Master Rekanan**: hanya servis, atau termasuk vendor pengadaan.
5. **SLA > 5 hari kerja**: berlaku seragam, atau khusus perbaikan/rekanan.

6. **Nama lima kondisi**: penamaan final (Pak Darma).
7. **Export SAKTI**: nama kolom pada file kondisi, untuk mode Update Kondisi.
8. **DBR tanpa login**: bolehkah daftar barang ruangan dilihat siapa pun, walaupun tanpa nama pemegang.
9. **Tanda tangan DBR**: penanda tangan kedua Admin BMN atau Kepala BMN.
10. **SLA saat Ditunda**: hitungan hari kerja berhenti selama tiket Ditunda.
11. **Info terkini di QR pintu** (Pak Darma): halaman publik menampilkan kondisi dan keberadaan terkini, atau murni data snapshot. Diatur lewat `DBR_PUBLIK_INFO_TERKINI` di `constants/bmnDemo.js`.

Pertanyaan tambahan dari prototipe:

- Format isi QR lama diasumsikan `kode barang.NUP`. Perlu dicek dengan stiker asli.
- Batas unggah memakai CODING_STANDARDS Bagian 9.3 (gambar 2 MB, PDF 5 MB). Bagian 14.5 menyebut 500 KB dan 1 MB untuk layanan uploader; perlu disamakan sebelum disambungkan.
- Hari libur nasional belum diisi (`HARI_LIBUR` di `constants/bmnDemo.js`).
