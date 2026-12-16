<?php

namespace App\Services\PerjalananDinas;

use App\Models\PerjadinLaporan;
use Illuminate\Support\Facades\Storage;
use ZipArchive;

/**
 * Service Layer untuk mengemas dan mengekspor arsip dokumen ZIP Rekapitulasi Akun.
 */
class RekapitulasiExportService
{
    public function __construct(
        protected ?RekapitulasiAkunService $akunService = null
    ) {
        $this->akunService = $akunService ?? new RekapitulasiAkunService;
    }

    /**
     * Bangun file arsip ZIP berisi Surat Tugas, Laporan, Kwitansi, dan Bukti Biaya.
     */
    public function generateZipByAkun(?string $satkerId, array $filters): ?string
    {
        $query = PerjadinLaporan::with([
            'suratTugas',
            'rincianBiayas.pelaksana.pegawai:id,nip_baru,nama',
            'rincianBiayas.pelaksana.mitra:id,nik_nip,nama',
        ]);

        $this->akunService->applyAkunFilters($query, $satkerId, $filters);
        $files = $this->collectArchiveFiles($query->get());

        if (empty($files)) {
            return null;
        }

        return $this->createZipArchive($files);
    }

    /**
     * Kumpulkan daftar path dokumen yang valid di storage untuk dimasukkan ke dalam ZIP.
     */
    private function collectArchiveFiles($laporans): array
    {
        $files = [];
        $uploader = app(\App\Services\UploaderStorageService::class);

        foreach ($laporans as $laporan) {
            $surat = $laporan->suratTugas;

            if ($surat && $surat->file_path && $uploader->exists($surat->file_path)) {
                $safe = $this->sanitizeFilename($surat->no_surat ?: 'surat-tugas-'.$surat->id);
                $files['surat-tugas/'.$safe.'.pdf'] = $surat->file_path;
            }

            if ($laporan->file_path && $uploader->exists($laporan->file_path)) {
                $safe = $this->sanitizeFilename($surat && $surat->no_surat ? $surat->no_surat : 'laporan-'.$laporan->id);
                $files['laporan/'.$safe.'.pdf'] = $laporan->file_path;
            }

            if ($laporan->kwitansi_path && $uploader->exists($laporan->kwitansi_path)) {
                $safe = $this->sanitizeFilename($surat && $surat->no_surat ? $surat->no_surat : 'kwitansi-'.$laporan->id);
                $files['kwitansi/'.$safe.'.pdf'] = $laporan->kwitansi_path;
            }

            $this->collectBuktiBiayaFiles($files, $laporan, $surat, $uploader);
        }

        return $files;
    }

    /**
     * Kumpulkan seluruh file bukti biaya dari rincian biaya laporan tanpa tabrakan nama.
     */
    private function collectBuktiBiayaFiles(array &$files, PerjadinLaporan $laporan, $surat, $uploader): void
    {
        foreach ($laporan->rincianBiayas as $rincian) {
            if (! $rincian->bukti_file) {
                continue;
            }

            $decoded = json_decode($rincian->bukti_file, true);
            if (! is_array($decoded)) {
                continue;
            }

            $jenis = $rincian->jenis_biaya ?: 'Biaya';
            $pelaksanaNama = $this->resolvePelaksanaNama($rincian->pelaksana);
            $noSuratStr = $surat && $surat->no_surat ? $surat->no_surat : ('ST-'.($surat ? $surat->id : $laporan->id));
            $safeBase = $this->sanitizeFilename(preg_replace('/\s+/', '-', 'Bukti_'.$jenis.'_'.$pelaksanaNama.'_'.$noSuratStr));

            foreach ($decoded as $path) {
                if (! $path || ! $uploader->exists($path)) {
                    continue;
                }

                $ext = pathinfo($path, PATHINFO_EXTENSION) ?: 'pdf';
                $zipName = $this->resolveUniqueZipName($files, 'bukti/'.$safeBase, $ext);
                $files[$zipName] = $path;
            }
        }
    }

    /**
     * Buat file ZIP fisik di direktori sementara storage aplikasi.
     */
    private function createZipArchive(array $files): ?string
    {
        $tmpPath = storage_path('app/temp');
        if (! is_dir($tmpPath)) {
            mkdir($tmpPath, 0755, true);
        }

        $zipPath = $tmpPath.'/'.uniqid('rekap-akun-', true).'.zip';
        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            return null;
        }

        $uploader = app(\App\Services\UploaderStorageService::class);
        foreach ($files as $zipName => $storagePath) {
            $fullPath = $uploader->ensureLocalPath($storagePath);
            if ($fullPath && is_file($fullPath)) {
                $zip->addFile($fullPath, $zipName);
            }
        }
        $zip->close();

        return $zipPath;
    }

    private function resolvePelaksanaNama($pelaksana): string
    {
        if (! $pelaksana) {
            return 'Tanpa-Nama';
        }
        if ($pelaksana->pegawai) {
            return $pelaksana->pegawai->nama;
        }

        return $pelaksana->mitra ? $pelaksana->mitra->nama : 'Tanpa-Nama';
    }

    private function resolveUniqueZipName(array $files, string $basePath, string $ext): string
    {
        $zipName = $basePath.'.'.$ext;
        if (! isset($files[$zipName])) {
            return $zipName;
        }

        $idx = 2;
        do {
            $candidate = $basePath.'-'.$idx.'.'.$ext;
            $idx++;
        } while (isset($files[$candidate]));

        return $candidate;
    }

    private function sanitizeFilename(string $name): string
    {
        return str_replace(['/', '\\'], '-', $name);
    }
}
