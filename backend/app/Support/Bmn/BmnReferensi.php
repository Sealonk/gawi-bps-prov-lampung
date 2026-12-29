<?php

namespace App\Support\Bmn;

/**
 * Nilai baku modul BMN. Harus sama dengan `frontend/src/constants/bmn.js`.
 */
final class BmnReferensi
{
    // Kondisi barang
    public const BAIK = 'Baik';

    public const KENDALA = 'Baik - Ada Kendala';

    public const TIDAK_BISA = 'Baik - Tidak Bisa Digunakan';

    public const RUSAK_RINGAN = 'Rusak Ringan';

    public const RUSAK_BERAT = 'Rusak Berat';

    public const KONDISI = [self::BAIK, self::KENDALA, self::TIDAK_BISA, self::RUSAK_RINGAN, self::RUSAK_BERAT];

    public const KONDISI_BISA_DIPINJAM = [self::BAIK, self::KENDALA];

    /** Rusak Ringan/Berat hanya lewat Admin BMN, jadi tidak bisa dilaporkan saat pengembalian. */
    public const KONDISI_KEMBALI = [self::BAIK, self::KENDALA, self::TIDAK_BISA];

    // Status penggunaan
    public const TERSEDIA = 'Tersedia / Siap Pakai';

    public const DIGUNAKAN = 'Digunakan Sendiri untuk Operasional';

    public const PEMELIHARAAN_BERJALAN = 'Dalam Proses Pemeliharaan / Perbaikan';

    public const DISIMPAN = 'Disimpan di Gudang BMN';

    public const DIHAPUSKAN = 'Dihapuskan / Dimusnahkan';

    // Posisi pengajuan
    public const DRAFT = 'draft';

    public const ADMIN_TI = 'admin_ti';

    public const ADMIN_BMN = 'admin_bmn';

    public const REKANAN = 'rekanan';

    public const DITUNDA = 'ditunda';

    public const SERAH_KEMBALI = 'serah_kembali';

    public const DIPINJAM = 'dipinjam';

    public const SELESAI = 'selesai';

    public const POSISI = [
        self::DRAFT, self::ADMIN_TI, self::ADMIN_BMN, self::REKANAN,
        self::DITUNDA, self::SERAH_KEMBALI, self::DIPINJAM, self::SELESAI,
    ];

    /** Posisi yang tidak menambah hitungan hari kerja. */
    public const POSISI_TANPA_SLA = [self::DRAFT, self::DIPINJAM, self::DITUNDA];

    public const POSISI_TIDAK_AKTIF = [self::DRAFT, self::SELESAI];

    // Jenis pengajuan
    public const PEMELIHARAAN = 'pemeliharaan';

    public const PEMINJAMAN = 'peminjaman';

    public const PENGEMBALIAN = 'pengembalian';

    public const PENYERAHAN = 'penyerahan';

    public const PENGADAAN = 'pengadaan_baru';

    public const JENIS = [self::PEMELIHARAAN, self::PEMINJAMAN, self::PENGEMBALIAN, self::PENYERAHAN, self::PENGADAAN];

    public const JENIS_BERBAST = [self::PEMINJAMAN, self::PENGEMBALIAN, self::PENYERAHAN];

    // Aksi di luar pengajuan yang juga punya larangan per barang
    public const AKSI_PERPINDAHAN = 'perpindahan';

    public const AKSI_PENGHAPUSAN = 'penghapusan';

    /** Pilihan saat Admin BMN menutup tiket tanpa rekanan: label dan kondisi akhirnya. */
    public const PENYELESAIAN = [
        'selesai_langsung' => ['label' => 'Selesai dan normal kembali', 'kondisi' => self::BAIK],
        'ditutup_kendala' => ['label' => 'Ditutup, belum diperbaiki (kendala masih ada)', 'kondisi' => self::KENDALA],
        'ditutup_belum_bisa' => ['label' => 'Ditutup, belum bisa dipakai sementara', 'kondisi' => self::TIDAK_BISA],
    ];

    public const NAMA_GUDANG = 'Gudang BMN';

    /**
     * Kondisi barang bila tiket berhenti tanpa perbaikan. Rusak Berat tetap Rusak Berat,
     * dan Rusak Ringan tidak naik menjadi "Baik - Ada Kendala".
     */
    public static function kondisiTanpaPerbaikan(?string $kondisiAwal, string $target): string
    {
        $tetap = $kondisiAwal === self::RUSAK_BERAT
            || ($kondisiAwal === self::RUSAK_RINGAN && $target === self::KENDALA);

        return $tetap ? $kondisiAwal : $target;
    }
}
