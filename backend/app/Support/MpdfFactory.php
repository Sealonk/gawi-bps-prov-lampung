<?php

namespace App\Support;

use Mpdf\Config\ConfigVariables;
use Mpdf\Config\FontVariables;
use Mpdf\Mpdf;

/**
 * Factory terpusat untuk inisialisasi mPDF dengan registrasi font TrueType lokal
 * (Arial & Bookman Old Style dari public/fonts) agar font hasil generate PDF
 * benar-benar menggunakan Arial/Bookman dan tidak jatuh ke DejaVuSans bawaan mPDF.
 */
class MpdfFactory
{
    /**
     * Buat instance mPDF dengan konfigurasi font lokal dan direktori temp yang aman.
     *
     * @param  array<string, mixed>  $config  Konfigurasi tambahan mPDF (margin, format, default_font, dll.)
     */
    public static function make(array $config = [], string $preferredFont = 'arial'): Mpdf
    {
        $candidateDirs = [
            public_path('fonts'),
            base_path('fonts'),
        ];

        $fontCandidates = [
            'arial' => [
                'R' => ['Arial - Regular.ttf', 'arial.ttf', 'Arial.ttf'],
                'B' => ['Arial - Bold.ttf', 'arialbd.ttf', 'Arial-Bold.ttf'],
                'I' => ['Arial - Italic.ttf', 'ariali.ttf', 'Arial-Italic.ttf'],
                'BI' => ['Arial - Bold Italic.ttf', 'arialbi.ttf', 'Arial-BoldItalic.ttf'],
            ],
            'bookmanoldstyle' => [
                'R' => ['BookmanOldStyle - Regular.ttf', 'BOOKOS.TTF', 'bookos.ttf'],
                'B' => ['BookmanOldStyle - Bold.ttf', 'BOOKOSB.TTF', 'bookosb.ttf'],
                'I' => ['BookmanOldStyle - Italic.ttf', 'BOOKOSI.TTF', 'bookosi.ttf'],
                'BI' => ['BookmanOldStyle - Bold Italic.ttf', 'BOOKOSBI.TTF', 'bookosbi.ttf'],
            ],
        ];

        $usedDirs = [];
        $customFonts = [];

        foreach ($fontCandidates as $familyKey => $variants) {
            $resolved = [];
            foreach ($variants as $styleKey => $filenames) {
                foreach ($candidateDirs as $dir) {
                    if (! is_dir($dir)) {
                        continue;
                    }
                    foreach ($filenames as $filename) {
                        $fullPath = $dir.DIRECTORY_SEPARATOR.$filename;
                        if (is_file($fullPath)) {
                            $resolved[$styleKey] = $filename;
                            $usedDirs[$dir] = true;
                            break 2;
                        }
                    }
                }
            }
            if (! empty($resolved['R'])) {
                $customFonts[$familyKey] = $resolved;
            }
        }

        $defaultConfig = (new ConfigVariables())->getDefaults();
        $defaultFontVars = (new FontVariables())->getDefaults();

        $fontDirs = array_values(array_unique(array_merge(
            $defaultConfig['fontDir'] ?? [],
            array_keys($usedDirs)
        )));

        $fontData = $defaultFontVars['fontdata'] ?? [];
        foreach ($customFonts as $familyKey => $variants) {
            $fontData[$familyKey] = $variants;
        }

        $tempDir = $config['tempDir'] ?? self::resolveTempDir();
        $defaultFont = $config['default_font']
            ?? (isset($customFonts[$preferredFont]) ? $preferredFont : 'dejavusans');

        $mpdf = new Mpdf(array_merge([
            'tempDir' => $tempDir,
            'fontDir' => $fontDirs,
            'fontdata' => $fontData,
            'default_font' => $defaultFont,
            'list_auto_mode' => 'browser',
        ], $config, [
            'tempDir' => $tempDir,
            'fontDir' => $fontDirs,
            'fontdata' => $fontData,
            'default_font' => $defaultFont,
        ]));

        $mpdf->list_auto_mode = 'browser';

        return $mpdf;
    }

    /**
     * Tentukan direktori sementara mPDF yang writable.
     */
    private static function resolveTempDir(): string
    {
        $tempDir = storage_path('app/mpdf');
        if (! is_dir($tempDir)) {
            @mkdir($tempDir, 0775, true);
        }
        if (is_dir($tempDir) && is_writable($tempDir)) {
            return $tempDir;
        }

        $fallback = sys_get_temp_dir().DIRECTORY_SEPARATOR.'mpdf';
        if (! is_dir($fallback)) {
            @mkdir($fallback, 0775, true);
        }

        return $fallback;
    }
}
