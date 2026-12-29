# Service BMN

Pemanggil API modul BMN (`/api/bmn`). Halaman tidak memanggil axios langsung; semuanya lewat folder ini.

| File | Isi |
|---|---|
| `bmnApi.js` | Dasar: `ambil`, `ambilDaftar`, `kirim`, `ubah`, `hapus`, dan `pesanGalat` |
| `barangService.js`, `kondisiService.js` | Data barang, import, dan update kondisi massal |
| `ruanganService.js`, `rekananService.js` | Data master ruangan dan rekanan |
| `pengajuanService.js` | Draft, kirim, pinjaman aktif, dan BAST |
| `tindakLanjutService.js`, `perbaikanService.js`, `rekapService.js` | Persetujuan, alur perbaikan, dan rekap pemeliharaan |
| `perpindahanService.js`, `penghapusanService.js`, `dbrService.js` | Laporan pindah, penampungan dan SK, serta DBR |
| `berkasService.js` | Unggah dan baca berkas; foto diperkecil di browser sebelum dikirim |

## Aturan yang perlu diketahui

- **Hak akses** diatur di `backend/config/roles.php` dan `frontend/src/constants/roles.js`. Role khusus: `bmn-superadmin`, `bmn-admin`, `bmn-operator-ti`. Server selalu memeriksa ulang.
- **Berkas**: foto maksimal 500 KB dan PDF maksimal 1 MB, mengikuti layanan uploader. Foto besar diperkecil otomatis; PDF tidak.
- **DBR publik** (`/bmn/dbr/{token}`) terbuka tanpa login. Respons tidak memuat nama atau NIP pemegang. Mengganti token membuat QR lama tidak berlaku. PDF bertanda tangan juga terbuka untuk pemilik tautan.
- **Pengaturan** ada di `backend/config/bmn.php`: `dbr_publik_info_terkini` dan `hari_libur`.
- Setelah mutasi, `useBmnAksi` menyegarkan cache modul BMN.

## Mencoba di lokal

1. Jalankan `php artisan migrate`.
2. Opsional: `php artisan db:seed --class=BmnSeeder` untuk data contoh. Jangan dijalankan di server.
3. Tanpa contoh data, mulai dari **Data Master BMN > Master Ruangan**, lalu Master Barang.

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
11. **Info terkini di QR pintu** (Pak Darma): menampilkan kondisi dan keberadaan terkini, atau murni data snapshot.
12. **Format QR lama** diasumsikan `kode barang.NUP`. Perlu dicek dengan stiker asli.
13. **Hari libur nasional** belum diisi, jadi hitungan SLA baru melewati Sabtu dan Minggu.
