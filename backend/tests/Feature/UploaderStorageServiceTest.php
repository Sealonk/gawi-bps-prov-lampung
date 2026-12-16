<?php

namespace Tests\Feature;

use App\Services\UploaderStorageService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class UploaderStorageServiceTest extends TestCase
{
    public function test_upload_read_download_and_delete_via_remote_uploader(): void
    {
        Storage::fake('public');

        config([
            'services.uploader.enabled' => true,
            'services.uploader.base_url' => 'https://gawi.web.bps.go.id/storage',
            'services.uploader.api_token' => 'test-secret-token',
            'services.uploader.timeout' => 15,
        ]);

        Http::fake([
            'https://gawi.web.bps.go.id/storage/api/v1/files/upload' => Http::response([
                'status' => 'success',
                'message' => 'File berhasil diunggah.',
                'data' => [
                    'path' => 'penugasan/surat-tugas/6300/2026/st-001.pdf',
                    'filename' => 'st-001.pdf',
                ],
            ], 201),
            'https://gawi.web.bps.go.id/storage/api/v1/files/info*' => Http::response([
                'status' => 'success',
                'data' => ['path' => 'penugasan/surat-tugas/6300/2026/st-001.pdf'],
            ], 200),
            'https://gawi.web.bps.go.id/storage/api/v1/files/read*' => Http::response(
                '%PDF-1.4 sample content',
                200,
                ['Content-Type' => 'application/pdf']
            ),
            'https://gawi.web.bps.go.id/storage/api/v1/files/download*' => Http::response(
                '%PDF-1.4 sample content',
                200,
                ['Content-Type' => 'application/pdf']
            ),
            'https://gawi.web.bps.go.id/storage/api/v1/files*' => Http::response([
                'status' => 'success',
                'message' => 'File berhasil dihapus.',
            ], 200),
        ]);

        $service = app(UploaderStorageService::class);
        $file = UploadedFile::fake()->create('st-001.pdf', 100, 'application/pdf');

        $path = $service->upload($file, 'penugasan/surat-tugas', '6300', '2026', 'st-001.pdf');
        $this->assertSame('penugasan/surat-tugas/6300/2026/st-001.pdf', $path);
        $this->assertTrue($service->exists($path));

        // Proxy read endpoint
        $readResp = $this->get('/api/files/read?path='.rawurlencode($path));
        $readResp->assertStatus(200);
        $this->assertStringContainsString('inline', (string) $readResp->headers->get('Content-Disposition'));
        $this->assertSame('%PDF-1.4 sample content', $readResp->getContent());

        // Proxy download endpoint
        $dlResp = $this->get('/api/files/download?path='.rawurlencode($path));
        $dlResp->assertStatus(200);
        $this->assertStringContainsString('attachment', (string) $dlResp->headers->get('Content-Disposition'));

        // Delete
        $this->assertTrue($service->delete($path));
    }

    public function test_fallback_to_local_public_disk_when_uploader_disabled(): void
    {
        Storage::fake('public');

        config([
            'services.uploader.enabled' => false,
        ]);

        $service = app(UploaderStorageService::class);
        $file = UploadedFile::fake()->create('foto-01.jpg', 50, 'image/jpeg');

        $path = $service->upload($file, 'perjadin/laporan/foto', '6301', '2026', 'foto-01.jpg');
        $this->assertSame('perjadin/laporan/foto/6301/2026/foto-01.jpg', $path);
        Storage::disk('public')->assertExists($path);

        // Path traversal via proxy must be rejected
        $this->get('/api/files/read?path=../../.env')->assertStatus(400);

        $this->assertTrue($service->delete($path));
        Storage::disk('public')->assertMissing($path);
    }
}
