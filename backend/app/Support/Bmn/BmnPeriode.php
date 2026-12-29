<?php

namespace App\Support\Bmn;

use Carbon\Carbon;

/** Periode snapshot DBR: triwulan (`YYYY-T1` sampai `YYYY-T4`) atau bulan (`YYYY-MM`). */
final class BmnPeriode
{
    public const POLA = '/^(\d{4})-(?:T([1-4])|(0[1-9]|1[0-2]))$/';

    private const ROMAWI = [1 => 'I', 'II', 'III', 'IV'];

    /** Bulan pertama periode (`YYYY-MM`), untuk memeriksa apakah periode sudah dimulai. */
    public static function awal(string $periode): string
    {
        [$tahun, $triwulan] = self::urai($periode);

        return $triwulan ? sprintf('%s-%02d', $tahun, $triwulan * 3 - 2) : $periode;
    }

    /** Kunci urut menurut bulan terakhir; triwulan setelah bulan terakhirnya. */
    public static function urutan(string $periode): string
    {
        [$tahun, $triwulan] = self::urai($periode);

        return $triwulan ? sprintf('%s-%02dT', $tahun, $triwulan * 3) : $periode;
    }

    public static function label(string $periode): string
    {
        [$tahun, $triwulan] = self::urai($periode);

        return $triwulan
            ? 'Triwulan '.self::ROMAWI[$triwulan]." {$tahun}"
            : Carbon::createFromFormat('Y-m-d', "{$periode}-01")->locale('id')->translatedFormat('F Y');
    }

    /** @return array{0: string, 1: int|null} */
    private static function urai(string $periode): array
    {
        preg_match(self::POLA, $periode, $cocok);

        return [$cocok[1] ?? '', empty($cocok[2]) ? null : (int) $cocok[2]];
    }
}
