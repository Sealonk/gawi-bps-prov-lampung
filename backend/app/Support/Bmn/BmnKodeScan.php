<?php

namespace App\Support\Bmn;

/**
 * Membaca isi QR atau ketikan manual menjadi kunci pencarian barang.
 *
 * - QR baru : token `BMN-XXXXXXXXXX`, atau URL yang memuatnya.
 * - QR lama : kode barang 10 digit diikuti NUP, misalnya `3100102002.15`.
 * - Manual  : salah satu bentuk di atas, atau NUP saja.
 */
final class BmnKodeScan
{
    /**
     * @return array{qr_token?: string, kode_barang?: string, nup?: int}|null
     */
    public static function baca(string $input): ?array
    {
        $teks = trim($input);

        if (preg_match('/\bBMN-[A-Z0-9]{10}\b/', strtoupper($teks), $cocok)) {
            return ['qr_token' => $cocok[0]];
        }
        if (preg_match('/(?:^|\D)(\d{10})\D+0*(\d{1,9})\s*$/', $teks, $cocok)) {
            return ['kode_barang' => $cocok[1], 'nup' => (int) $cocok[2]];
        }
        if (preg_match('/^(?:NUP\s*)?0*(\d{1,6})$/i', $teks, $cocok)) {
            return ['nup' => (int) $cocok[1]];
        }

        return null;
    }
}
