<?php

/**
 * Pengaturan modul BMN. Semua nilai punya bawaan di sini, tanpa variabel .env wajib.
 * Setelah mengubah file ini di server, jalankan `php artisan optimize:clear`.
 */
return [
    /**
     * Halaman DBR publik (QR pintu) ikut menampilkan kondisi dan keberadaan terkini pada snapshot.
     * Isi `false` agar halaman publik murni menampilkan data snapshot.
     */
    'dbr_publik_info_terkini' => true,

    /** Batas hari kerja sebelum pengajuan ditandai terlambat. */
    'sla_hari_kerja' => 5,

    /** Libur nasional format YYYY-MM-DD sesuai SKB. Kosong berarti hanya akhir pekan yang dilewati. */
    'hari_libur' => [],

    /** Batas unggah dalam KB. Tidak boleh melebihi batas layanan uploader (lihat uploader/README.md). */
    'maks_gambar_kb' => 500,
    'maks_pdf_kb' => 1024,

    /** Batas baris sekali import dan jumlah barang yang ikut dimuat pada satu daftar. */
    'maks_baris_import' => 1000,

    /** Lama notifikasi hasil pengajuan tetap muncul, dalam hari. */
    'notifikasi_hasil_hari' => 14,

    /** Satker bawaan bila pengguna lintas satker tidak memilih satker. */
    'satker_bawaan' => '1800',

    'tipe_barang' => [
        'Laptop', 'PC Unit', 'Monitor', 'Printer', 'Scanner', 'Proyektor', 'Kamera', 'Tablet',
        'AC', 'Kursi', 'Meja', 'Lemari', 'Mobil Dinas', 'Motor Dinas', 'Lainnya',
    ],
];
