<?php

namespace App\Support\Bmn;

use App\Models\BmnBarang;

/**
 * Alasan sebuah barang tidak dapat dipakai untuk suatu aksi. Dipakai untuk menonaktifkan pilihan
 * di frontend dan diperiksa ulang di setiap service, sehingga aturannya hanya ada di sini.
 *
 * Barang harus dimuat dengan `BmnBarang::denganKonteks()` bila jumlahnya lebih dari satu.
 */
final class BmnLarangan
{
    private const AKSI = [...BmnReferensi::JENIS, BmnReferensi::AKSI_PERPINDAHAN, BmnReferensi::AKSI_PENGHAPUSAN];

    /** @return array<string, string|null> Alasan per aksi; null berarti boleh */
    public static function semua(BmnBarang $barang): array
    {
        return array_combine(self::AKSI, array_map(fn ($aksi) => self::alasan($barang, $aksi), self::AKSI));
    }

    /** `$aksi`: jenis pengajuan, `perpindahan`, atau `penghapusan`. */
    public static function alasan(BmnBarang $barang, string $aksi): ?string
    {
        if ($barang->terkunci) {
            return 'Barang sudah dihapuskan dan terkunci.';
        }

        $tiket = $barang->tiketAktif->first();
        $dipinjam = $tiket?->posisi === BmnReferensi::DIPINJAM;

        if ($aksi === BmnReferensi::AKSI_PERPINDAHAN) {
            if ($barang->perpindahanMenunggu) {
                return 'Perpindahan barang ini menunggu persetujuan Admin BMN.';
            }

            return $dipinjam ? 'Barang sedang dipinjam, jadi bukan perpindahan permanen.' : null;
        }

        if ($tiket) {
            return $dipinjam
                ? "Barang sedang dipinjam {$tiket->pemohon_nama}."
                : "Masih ada pengajuan aktif {$tiket->nomor_pengajuan}.";
        }

        if ($aksi === BmnReferensi::AKSI_PENGHAPUSAN) {
            return $barang->kondisi === BmnReferensi::RUSAK_BERAT ? null : 'Hanya barang Rusak Berat yang dapat diusulkan.';
        }

        if ($barang->usulan_penghapusan_pada) {
            return 'Barang sudah diusulkan untuk dihapuskan.';
        }

        return $aksi === BmnReferensi::PEMINJAMAN ? self::alasanPinjam($barang) : null;
    }

    private static function alasanPinjam(BmnBarang $barang): ?string
    {
        if (! in_array($barang->kondisi, BmnReferensi::KONDISI_BISA_DIPINJAM, true)) {
            return "Kondisi {$barang->kondisi}, tidak dapat dipinjam.";
        }

        return $barang->status_penggunaan === BmnReferensi::TERSEDIA
            ? null
            : 'Barang sedang dipakai '.($barang->nama_pengguna ?: 'pegawai lain').'.';
    }
}
