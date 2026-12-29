<?php

namespace App\Support\Bmn;

use App\Exceptions\BmnException;
use App\Models\BmnPengajuan;

/** Penomoran pengajuan dan BAST. Panggil di dalam transaksi karena nomor terakhir dikunci. */
final class BmnNomor
{
    public static function pengajuan(): string
    {
        return self::berikutnya('nomor_pengajuan', 'BMN/'.now()->format('Y/m').'/');
    }

    /** Nomor pilihan Admin BMN dipakai bila diisi dan belum terpakai; selain itu dibuat otomatis. */
    public static function bast(string $satker, ?string $pilihan = null): string
    {
        $pilihan = trim((string) $pilihan);
        if ($pilihan === '') {
            return self::berikutnya('bast_nomor', "BAST/{$satker}/".now()->year.'/');
        }
        if (BmnPengajuan::where('bast_nomor', $pilihan)->lockForUpdate()->exists()) {
            throw BmnException::field('bast_nomor', 'Nomor BAST sudah dipakai.');
        }

        return $pilihan;
    }

    private static function berikutnya(string $kolom, string $awalan): string
    {
        // Hanya nomor berpola sama yang dihitung, jadi nomor manual tidak mengacaukan urutan
        $terakhir = BmnPengajuan::where($kolom, 'like', $awalan.'%')
            ->whereRaw("SUBSTRING({$kolom}, ?) REGEXP '^[0-9]{4,9}$'", [strlen($awalan) + 1])
            ->selectRaw("MAX(CAST(SUBSTRING({$kolom}, ?) AS UNSIGNED)) AS maks", [strlen($awalan) + 1])
            ->lockForUpdate()
            ->value('maks');

        return $awalan.str_pad((string) ((int) $terakhir + 1), 4, '0', STR_PAD_LEFT);
    }
}
