<?php

namespace App\Services\Dokumentasi;

use App\Models\Panduan;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Service PanduanService
 * Menangani logika manajemen dokumen panduan sistem dan berkas fisik
 */
class PanduanService
{
    /**
     * Membersihkan nama file untuk header Content-Disposition
     */
    public function cleanFilenameForDisposition(string $filePath): string
    {
        $filename = basename($filePath);
        $cleanName = preg_replace('/^\d+_/', '', $filename);
        $cleanName = preg_replace('/[\x00-\x1F\x7F]/', '', $cleanName);
        $cleanName = preg_replace('/\p{Cf}/u', '', $cleanName);
        $cleanName = trim($cleanName);
        $cleanName = preg_replace('/\.([A-Za-z0-9]{1,10})_+$/', '.$1', $cleanName);
        $cleanName = rtrim($cleanName, ". \t\n\r\0\x0B");

        return $cleanName !== '' ? $cleanName : 'file';
    }

    /**
     * Mendapatkan daftar panduan terpaginasi
     */
    public function getPaginatedGuides(Request $request)
    {
        $query = Panduan::with(['user:id,email,username', 'user.pegawai:id,email_bps,nama']);

        if ($request->filled('kategori')) {
            $query->where('kategori', $request->kategori);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('judul', 'like', "%{$search}%")
                    ->orWhere('konten', 'like', "%{$search}%");
            });
        }

        if ($request->has('is_active')) {
            $query->where('is_active', $request->is_active);
        }

        $perPage = (int) $request->query('per_page', 10);
        return $query->latest()->paginate($perPage);
    }

    /**
     * Cari panduan berdasarkan slug atau ID
     */
    public function findByIdOrSlug(string $identifier): ?Panduan
    {
        return Panduan::with(['user:id,email,username', 'user.pegawai:id,email_bps,nama'])
            ->where('slug', $identifier)
            ->orWhere('id', $identifier)
            ->first();
    }

    /**
     * Simpan materi panduan baru beserta berkas lampiran
     */
    public function createGuide(array $data, ?UploadedFile $file, string $userEmail): Panduan
    {
        $filePath = null;
        if ($file) {
            $filename = time().'_'.$file->getClientOriginalName();
            $filePath = app(\App\Services\UploaderStorageService::class)->upload(
                $file,
                'dokumentasi/panduan',
                '0000',
                date('Y'),
                $filename
            );
        }

        return Panduan::create([
            'slug' => Str::uuid(),
            'user_email' => $userEmail,
            'kategori' => $data['kategori'],
            'judul' => $data['judul'],
            'konten' => $data['konten'] ?? null,
            'file_path' => $filePath,
            'is_active' => $data['is_active'] ?? true,
            'view_count' => 0,
        ]);
    }

    /**
     * Perbarui materi panduan beserta penggantian berkas
     */
    public function updateGuide(Panduan $panduan, array $data, ?UploadedFile $file): Panduan
    {
        $updateData = [
            'kategori' => $data['kategori'],
            'judul' => $data['judul'],
            'konten' => $data['konten'] ?? null,
            'is_active' => $data['is_active'] ?? true,
        ];

        if ($file) {
            $uploader = app(\App\Services\UploaderStorageService::class);
            if ($panduan->file_path) {
                $uploader->delete($panduan->file_path);
            }
            $filename = time().'_'.$file->getClientOriginalName();
            $updateData['file_path'] = $uploader->upload(
                $file,
                'dokumentasi/panduan',
                '0000',
                date('Y'),
                $filename
            );
        }

        $panduan->update($updateData);
        return $panduan;
    }

    /**
     * Hapus panduan dan berkas fisiknya
     */
    public function deleteGuide(Panduan $panduan): bool
    {
        if ($panduan->file_path) {
            app(\App\Services\UploaderStorageService::class)->delete($panduan->file_path);
        }

        return (bool) $panduan->delete();
    }

    /**
     * Download berkas fisik panduan
     */
    public function downloadFile(Panduan $panduan)
    {
        $cleanName = $this->cleanFilenameForDisposition($panduan->file_path);

        return app(\App\Services\UploaderStorageService::class)->downloadResponse($panduan->file_path, $cleanName);
    }

    /**
     * Preview inline berkas panduan di peramban
     */
    public function viewFileInline(Panduan $panduan)
    {
        $cleanName = $this->cleanFilenameForDisposition($panduan->file_path);

        return app(\App\Services\UploaderStorageService::class)->readResponse($panduan->file_path, $cleanName);
    }
}
