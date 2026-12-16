<?php

namespace App\Http\Controllers;

use App\Services\UploaderStorageService;
use Illuminate\Http\Request;

/**
 * Proxy endpoint aman untuk membaca dan mengunduh file yang tersimpan
 * di GAWI File Uploader tanpa mengekspos API_TOKEN ke sisi frontend.
 */
class FileProxyController extends Controller
{
    public function __construct(
        private readonly UploaderStorageService $storageService
    ) {}

    /**
     * Menampilkan file secara inline (PDF, foto dokumentasi, dll.).
     */
    public function read(Request $request)
    {
        $path = $this->validateSafePath((string) $request->query('path', ''));

        return $this->storageService->readResponse($path);
    }

    /**
     * Mengunduh file sebagai attachment.
     */
    public function download(Request $request)
    {
        $path = $this->validateSafePath((string) $request->query('path', ''));
        $filename = $request->query('filename') ? basename((string) $request->query('filename')) : null;

        return $this->storageService->downloadResponse($path, $filename);
    }

    /**
     * Mencegah karakter path traversal pada parameter query path.
     */
    private function validateSafePath(string $path): string
    {
        $normalized = ltrim(str_replace('\\', '/', trim($path)), '/');
        if ($normalized === '' || str_contains($normalized, '..') || str_contains($normalized, "\0")) {
            abort(400, 'Path file tidak valid.');
        }

        return $normalized;
    }
}
