<?php

namespace App\Services;

use Illuminate\Http\Response;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Service terpusat untuk mengunggah, membaca, mengunduh, dan menghapus file
 * melalui microservice GAWI File Uploader (Python FastAPI) dengan fallback
 * otomatis ke disk 'public' lokal (backward-compatible untuk file lama).
 */
class UploaderStorageService
{
    /**
     * Memeriksa apakah integrasi microservice uploader aktif dan terkonfigurasi.
     */
    public function isEnabled(): bool
    {
        return (bool) config('services.uploader.enabled', false)
            && ! empty(config('services.uploader.base_url'))
            && ! empty(config('services.uploader.api_token'));
    }

    /**
     * Mengunggah file sesuai struktur <fitur>/<kode_satker>/<tahun>/<nama_file>.<ext>.
     */
    public function upload(
        UploadedFile $file,
        string $fitur,
        ?string $kodeSatker,
        string|int|null $tahun = null,
        ?string $namaFile = null,
        bool $overwrite = true
    ): string {
        $safeFitur = trim(str_replace('\\', '/', $fitur), '/');
        $safeSatker = $this->normalizeSatker($kodeSatker);
        $safeTahun = $this->normalizeTahun($tahun);
        $safeFilename = $this->normalizeFilename($namaFile, $file);

        if (! $this->isEnabled()) {
            $directory = "{$safeFitur}/{$safeSatker}/{$safeTahun}";

            return $file->storeAs($directory, $safeFilename, 'public');
        }

        $stream = fopen($file->getRealPath(), 'r');
        try {
            $response = $this->httpClient()
                ->attach('file', $stream, $file->getClientOriginalName() ?: $safeFilename)
                ->post($this->endpoint('/api/v1/files/upload'), [
                    'fitur' => $safeFitur,
                    'kode_satker' => $safeSatker,
                    'tahun' => $safeTahun,
                    'nama_file' => $safeFilename,
                    'overwrite' => $overwrite ? 'true' : 'false',
                ]);
        } finally {
            if (is_resource($stream)) {
                fclose($stream);
            }
        }

        if (! $response->successful()) {
            $msg = $response->json('message') ?? 'Gagal mengunggah file ke server penyimpanan.';
            Log::error('UploaderStorageService upload gagal', [
                'status' => $response->status(),
                'fitur' => $safeFitur,
                'satker' => $safeSatker,
                'tahun' => $safeTahun,
                'response' => $response->body(),
            ]);

            throw new \RuntimeException($msg, $response->status() ?: 502);
        }

        $savedPath = $response->json('data.path');
        if (! is_string($savedPath) || $savedPath === '') {
            throw new \RuntimeException('Respons server penyimpanan tidak menyertakan path file.', 502);
        }

        return $savedPath;
    }

    /**
     * Mengunggah file lokal (mis. arsip ZIP backup yang baru dibuat) ke API Uploader.
     */
    public function uploadLocalFile(
        string $localPath,
        string $fitur,
        ?string $kodeSatker,
        string|int|null $tahun = null,
        ?string $namaFile = null,
        bool $overwrite = true
    ): string {
        if (! is_file($localPath)) {
            throw new \RuntimeException('File lokal yang akan diunggah tidak ditemukan.', 404);
        }

        $safeFitur = trim(str_replace('\\', '/', $fitur), '/');
        $safeSatker = $this->normalizeSatker($kodeSatker);
        $safeTahun = $this->normalizeTahun($tahun);
        $safeFilename = basename($namaFile ?: $localPath);

        if (! $this->isEnabled()) {
            $directory = "{$safeFitur}/{$safeSatker}/{$safeTahun}";
            $dest = Storage::disk('public')->path("{$directory}/{$safeFilename}");
            if (! is_dir(dirname($dest))) {
                mkdir(dirname($dest), 0755, true);
            }
            copy($localPath, $dest);

            return "{$directory}/{$safeFilename}";
        }

        $stream = fopen($localPath, 'r');
        try {
            $response = Http::withToken((string) config('services.uploader.api_token'))
                ->timeout(max(120, (int) config('services.uploader.timeout', 30)))
                ->acceptJson()
                ->attach('file', $stream, $safeFilename)
                ->post($this->endpoint('/api/v1/files/upload'), [
                    'fitur' => $safeFitur,
                    'kode_satker' => $safeSatker,
                    'tahun' => $safeTahun,
                    'nama_file' => $safeFilename,
                    'overwrite' => $overwrite ? 'true' : 'false',
                ]);
        } finally {
            if (is_resource($stream)) {
                fclose($stream);
            }
        }

        if (! $response->successful()) {
            $msg = $response->json('message') ?? 'Gagal mengunggah arsip ke server penyimpanan.';
            Log::error('UploaderStorageService uploadLocalFile gagal', [
                'status' => $response->status(),
                'fitur' => $safeFitur,
                'filename' => $safeFilename,
                'response' => $response->body(),
            ]);

            throw new \RuntimeException($msg, $response->status() ?: 502);
        }

        $savedPath = $response->json('data.path');
        if (! is_string($savedPath) || $savedPath === '') {
            throw new \RuntimeException('Respons server penyimpanan tidak menyertakan path file.', 502);
        }

        return $savedPath;
    }

    /**
     * Mengambil daftar file dari microservice uploader berdasarkan prefix direktori.
     *
     * @return array<int, array<string, mixed>>
     */
    public function listFiles(string $prefix = ''): array
    {
        if (! $this->isEnabled()) {
            return [];
        }

        try {
            $response = $this->httpClient()->get($this->endpoint('/api/v1/files/list'), [
                'prefix' => trim(str_replace('\\', '/', $prefix), '/'),
            ]);

            if (! $response->successful()) {
                return [];
            }

            $data = $response->json('data');

            return is_array($data) ? $data : [];
        } catch (\Throwable $e) {
            Log::warning('Gagal mengambil daftar file dari uploader', [
                'prefix' => $prefix,
                'error' => $e->getMessage(),
            ]);

            return [];
        }
    }

    /**
     * Mengunduh satu file dari microservice uploader ke file temporer lokal.
     */
    public function downloadToTempFile(string $remotePath): ?string
    {
        if (! $this->isEnabled() || trim($remotePath) === '') {
            return null;
        }

        try {
            $tempDir = storage_path('app/temp');
            if (! is_dir($tempDir)) {
                mkdir($tempDir, 0755, true);
            }
            $ext = pathinfo($remotePath, PATHINFO_EXTENSION);
            $tmpFile = $tempDir.'/uploader-dl-'.uniqid().($ext ? ".{$ext}" : '');

            $response = Http::withToken((string) config('services.uploader.api_token'))
                ->timeout(max(120, (int) config('services.uploader.timeout', 30)))
                ->sink($tmpFile)
                ->get($this->endpoint('/api/v1/files/download'), ['path' => $remotePath]);

            if (! $response->successful() || ! is_file($tmpFile)) {
                @unlink($tmpFile);

                return null;
            }

            return $tmpFile;
        } catch (\Throwable $e) {
            Log::warning('Gagal mengunduh file dari uploader ke temp', [
                'path' => $remotePath,
                'error' => $e->getMessage(),
            ]);

            return null;
        }
    }

    /**
     * Memeriksa keberadaan file baik di storage lokal maupun remote uploader.
     */
    public function exists(?string $path): bool
    {
        if (! $path) {
            return false;
        }

        if (Storage::disk('public')->exists($path)) {
            return true;
        }

        if (! $this->isEnabled()) {
            return false;
        }

        try {
            $response = $this->httpClient()->get($this->endpoint('/api/v1/files/info'), [
                'path' => $path,
            ]);

            return $response->successful();
        } catch (\Throwable $e) {
            Log::warning('Gagal memeriksa info file di uploader', ['path' => $path, 'error' => $e->getMessage()]);

            return false;
        }
    }

    /**
     * Mengembalikan HTTP response untuk membaca/preview file secara inline.
     */
    public function readResponse(string $path, ?string $filename = null): Response|StreamedResponse
    {
        return $this->serveFileResponse($path, $filename, 'inline');
    }

    /**
     * Mengembalikan HTTP response untuk mengunduh file sebagai attachment.
     */
    public function downloadResponse(string $path, ?string $filename = null): Response|StreamedResponse
    {
        return $this->serveFileResponse($path, $filename, 'attachment');
    }

    /**
     * Mengambil konten biner file (untuk pembuatan ZIP atau pengolahan dokumen).
     */
    public function getContents(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        if (Storage::disk('public')->exists($path)) {
            return Storage::disk('public')->get($path);
        }

        if (! $this->isEnabled()) {
            return null;
        }

        try {
            $response = $this->httpClient()->get($this->endpoint('/api/v1/files/read'), [
                'path' => $path,
            ]);

            return $response->successful() ? $response->body() : null;
        } catch (\Throwable $e) {
            Log::warning('Gagal mengambil konten file dari uploader', ['path' => $path, 'error' => $e->getMessage()]);

            return null;
        }
    }

    /**
     * Memastikan file tersedia sebagai path lokal sementara (untuk mPDF / OpenTBS).
     */
    public function ensureLocalPath(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        if (Storage::disk('public')->exists($path)) {
            return Storage::disk('public')->path($path);
        }

        $contents = $this->getContents($path);
        if ($contents === null) {
            return null;
        }

        $cacheDir = storage_path('app/temp/uploader-cache');
        if (! is_dir($cacheDir)) {
            mkdir($cacheDir, 0755, true);
        }

        $ext = pathinfo($path, PATHINFO_EXTENSION) ?: 'bin';
        $localPath = $cacheDir.'/'.sha1($path).'.'.$ext;
        file_put_contents($localPath, $contents);

        return $localPath;
    }

    /**
     * Menghapus file dari storage lokal (jika ada) dan/atau remote uploader.
     */
    public function delete(?string $path): bool
    {
        if (! $path) {
            return false;
        }

        $deleted = false;
        if (Storage::disk('public')->exists($path)) {
            $deleted = Storage::disk('public')->delete($path);
        }

        if ($this->isEnabled()) {
            try {
                $response = $this->httpClient()->delete($this->endpoint('/api/v1/files'), [
                    'path' => $path,
                ]);
                $deleted = $deleted || $response->successful();
            } catch (\Throwable $e) {
                Log::warning('Gagal menghapus file di uploader', ['path' => $path, 'error' => $e->getMessage()]);
            }
        }

        return $deleted;
    }

    /**
     * Menghasilkan URL aman untuk preview file (lokal atau proxy Laravel).
     */
    public function fileUrl(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        if (Storage::disk('public')->exists($path)) {
            return Storage::disk('public')->url($path);
        }

        return url('/api/files/read?path='.rawurlencode($path));
    }

    /**
     * Mengunduh arsip ZIP backup seluruh berkas dari microservice uploader ke file sementara.
     */
    public function downloadBackupZip(): ?string
    {
        if (! $this->isEnabled()) {
            return null;
        }

        try {
            $tempDir = storage_path('app/temp');
            if (! is_dir($tempDir)) {
                mkdir($tempDir, 0755, true);
            }
            $tmpZip = $tempDir.'/uploader-backup-'.uniqid().'.zip';

            $response = Http::withToken((string) config('services.uploader.api_token'))
                ->timeout(max(120, (int) config('services.uploader.timeout', 30)))
                ->sink($tmpZip)
                ->get($this->endpoint('/api/v1/files/backup'));

            if (! $response->successful() || ! is_file($tmpZip)) {
                @unlink($tmpZip);

                return null;
            }

            return $tmpZip;
        } catch (\Throwable $e) {
            Log::warning('Gagal mengunduh arsip backup dari uploader', ['error' => $e->getMessage()]);

            return null;
        }
    }

    /**
     * Mengirim arsip ZIP backup ke microservice uploader untuk dipulihkan ke STORAGE_ROOT.
     */
    public function uploadRestoreZip(string $zipPath): int
    {
        if (! $this->isEnabled() || ! is_file($zipPath)) {
            return 0;
        }

        $stream = fopen($zipPath, 'r');
        try {
            $response = Http::withToken((string) config('services.uploader.api_token'))
                ->timeout(max(120, (int) config('services.uploader.timeout', 30)))
                ->acceptJson()
                ->attach('file', $stream, 'uploader-restore.zip')
                ->post($this->endpoint('/api/v1/files/restore'));

            if (! $response->successful()) {
                Log::warning('Gagal memulihkan arsip backup ke uploader', [
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);

                return 0;
            }

            return (int) ($response->json('data.restored_files') ?? 0);
        } catch (\Throwable $e) {
            Log::warning('Error saat restore ke uploader', ['error' => $e->getMessage()]);

            return 0;
        } finally {
            if (is_resource($stream)) {
                fclose($stream);
            }
        }
    }

    /**
     * Helper internal untuk mengalirkan file inline/attachment dengan fallback lokal.
     */
    private function serveFileResponse(string $path, ?string $filename, string $disposition): Response|StreamedResponse
    {
        $downloadName = $filename ?: basename($path);

        if (Storage::disk('public')->exists($path)) {
            return $disposition === 'attachment'
                ? Storage::disk('public')->download($path, $downloadName)
                : Storage::disk('public')->response($path, $downloadName, [], 'inline');
        }

        if (! $this->isEnabled()) {
            abort(404, 'File tidak ditemukan.');
        }

        $endpoint = $disposition === 'attachment' ? '/api/v1/files/download' : '/api/v1/files/read';
        $response = $this->httpClient()->get($this->endpoint($endpoint), ['path' => $path]);

        if ($response->status() === 404) {
            abort(404, 'File tidak ditemukan.');
        }

        if (! $response->successful()) {
            abort(502, 'Gagal mengambil file dari server penyimpanan.');
        }

        $contentType = $response->header('Content-Type') ?: 'application/octet-stream';

        return response($response->body(), 200, [
            'Content-Type' => $contentType,
            'Content-Disposition' => "{$disposition}; filename=\"{$downloadName}\"",
            'Cache-Control' => 'private, max-age=3600',
        ]);
    }

    private function httpClient()
    {
        return Http::withToken((string) config('services.uploader.api_token'))
            ->timeout((int) config('services.uploader.timeout', 30))
            ->acceptJson();
    }

    private function endpoint(string $suffix): string
    {
        return rtrim((string) config('services.uploader.base_url'), '/').$suffix;
    }

    private function normalizeSatker(?string $kodeSatker): string
    {
        $cleaned = preg_replace('/[^A-Za-z0-9_-]/', '', (string) $kodeSatker);

        return strlen($cleaned) >= 2 ? $cleaned : '0000';
    }

    private function normalizeTahun(string|int|null $tahun): string
    {
        $yearStr = (string) ($tahun ?: date('Y'));

        return preg_match('/^\d{4}$/', $yearStr) ? $yearStr : date('Y');
    }

    private function normalizeFilename(?string $namaFile, UploadedFile $file): string
    {
        $origExt = strtolower($file->getClientOriginalExtension() ?: '');
        $base = $namaFile ?: $file->getClientOriginalName() ?: ('file-'.Str::random(10));
        $ext = strtolower(pathinfo($base, PATHINFO_EXTENSION) ?: $origExt);
        $stem = preg_replace('/[^A-Za-z0-9._-]+/', '-', pathinfo($base, PATHINFO_FILENAME));
        $stem = trim((string) $stem, '.-_') ?: ('file-'.Str::random(10));

        return $ext ? "{$stem}.{$ext}" : $stem;
    }
}
