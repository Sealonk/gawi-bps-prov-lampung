# Service BMN (data contoh)

Semua service di folder ini membaca dan menulis data contoh di `localStorage` lewat `bmnDemoStore.js`.
Tidak ada permintaan ke server. **Jangan rilis ke produksi sebelum disambungkan ke API.**

## Menjalankan demo tanpa backend

1. Isi `VITE_BMN_DEMO_MODE=true` di `frontend/.env.local`.
2. Jalankan `npm run dev`, lalu buka `/bmn`.

Mode demo hanya berlaku pada `npm run dev`; build produksi selalu mengabaikannya.

## Menyambungkan ke backend

Bentuk respons sudah sama dengan API: `{ status, message, data, errors }` dan paginator Laravel di `data`.
Ganti isi fungsi di folder ini dengan panggilan axios. Acuan endpoint ada di `../bmnService.js`.
Hook dan halaman tidak perlu diubah.

## Yang belum ada di backend

| Field / nilai | Tabel | Keterangan |
|---|---|---|
| `jenis_pengajuan = pengembalian` | pengajuan | Saat ini pengembalian memakai endpoint `complete` |
| `posisi`, `riwayat_posisi[]`, `diajukan_pada`, `selesai_pada` | pengajuan | Posisi tiket dan perhitungan hari kerja |
| `rekomendasi_tim_ti`, `rekanan_id`, `hasil` | pengajuan | Alur perbaikan |
| `kondisi_kembali`, `dikembalikan_ids` | pengajuan | Pengembalian per barang |
| `target_pemegang_*`, `target_lokasi` | pengajuan | Penyerahan / pindah kepemilikan |
| `software[]` | barang | `jenis`: `lisensi` (melekat) atau `subscription` |
| `qr_lama`, `terkunci` | barang | Stiker lama dan barang yang sudah dihapuskan |
| `jenis_aktivitas = perpindahan_lokasi` | riwayat | Laporan Barang Berpindah |
| Tabel rekanan dan penghapusan | baru | Belum ada di backend |

## TODO: menunggu konfirmasi Pak Darman / Pak Teguh

1. **Matriks role**: kepastian izin Pegawai Biasa, Admin TI, dan Admin BMN.
2. **Penamaan**: "Penyerahan" atau "Pindah Kepemilikan".
3. **Status Ditolak**: apakah diperlukan di semua alur.
4. **Master Rekanan**: hanya servis, atau termasuk vendor pengadaan.
5. **SLA > 5 hari kerja**: berlaku seragam, atau khusus perbaikan/rekanan.

Pertanyaan tambahan dari prototipe:

- Barang Berpindah langsung mengubah lokasi. Apakah perlu konfirmasi Admin BMN lebih dulu?
- Format isi QR lama diasumsikan `kode barang.NUP`. Perlu dicek dengan stiker asli.
- Hari libur nasional belum diisi (`HARI_LIBUR` di `constants/bmnDemo.js`).
