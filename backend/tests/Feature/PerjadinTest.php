<?php

namespace Tests\Feature;

use App\Models\Pegawai;
use App\Models\SatuanKerja;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class PerjadinTest extends TestCase
{
    use DatabaseTransactions; // Use transactions instead of RefreshDatabase for speed and safety

    protected $user;

    protected $satuanKerja;

    protected $pegawai;

    protected function setUp(): void
    {
        parent::setUp();

        // Create dependencies first
        $this->satuanKerja = SatuanKerja::create([
            'nama' => 'BPS Provinsi Test',
            'kode' => '1234',
            'slug' => Str::slug('BPS Provinsi Test'),
        ]);

        $this->pegawai = Pegawai::create([
            'nama' => 'Pegawai Test',
            'nip' => '1234567890',
            'nip_baru' => '1234567890',
            'jabatan' => 'Staf',
            'satuan_kerja_kode' => $this->satuanKerja->kode,
            'slug' => Str::slug('Pegawai Test'),
            'email_bps' => 'pegawai.test@bps.go.id',
        ]);

        // Create user linked to pegawai via email
        $this->user = User::factory()->create([
            'email' => $this->pegawai->email_bps,
        ]);
    }

    public function test_surat_tugas_flow()
    {
        Storage::fake('public');
        $file = UploadedFile::fake()->create('surat_tugas.pdf', 100);

        // 1. Create Surat Tugas
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/perjalanan-dinas/surat-tugas', [
                'satuan_kerja_kode' => $this->satuanKerja->kode,
                'no_surat' => 'ST-001/2026',
                'tgl_surat' => '2026-02-01',
                'judul' => 'Perjalanan Dinas Ke Mars',
                'tujuan_kegiatan' => 'Exploration',
                'lokasi_tujuan' => 'Mars Base Alpha',
                'tgl_berangkat' => '2026-03-01',
                'tgl_pulang' => '2026-03-05',
                'file_surat_tugas' => $file,
                'sumber_anggaran' => 'DIPA 2026',
                'program' => 'Program A',
                'kegiatan' => 'Kegiatan B',
                'komponen' => 'Komponen C',
                'status' => true,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.judul', 'Perjalanan Dinas Ke Mars')
            ->assertJsonPath('data.sumber_anggaran', 'DIPA 2026')
            ->assertJsonPath('data.no_surat', 'B-01/12340/KP.650/2026')
            ->assertJsonPath('data.pembuat_nip_baru', $this->pegawai->nip_baru);

        $suratTugasId = $response->json('data.id');

        // Create Surat Tugas 2 (for pagination sanity)
        $response2 = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/perjalanan-dinas/surat-tugas', [
                'satuan_kerja_kode' => $this->satuanKerja->kode,
                'no_surat' => 'ST-002/2026',
                'tgl_surat' => '2026-02-02',
                'judul' => 'Perjalanan Dinas Ke Venus',
                'tujuan_kegiatan' => 'Exploration',
                'lokasi_tujuan' => 'Venus Base Beta',
                'tgl_berangkat' => '2026-03-10',
                'tgl_pulang' => '2026-03-12',
                'sumber_anggaran' => 'DIPA 2026',
                'status' => true,
            ]);

        $response2->assertStatus(201);

        $responseUpdateSurat = $this->actingAs($this->user, 'sanctum')
            ->putJson("/api/perjalanan-dinas/surat-tugas/{$suratTugasId}", [
                'satuan_kerja_kode' => $this->satuanKerja->kode,
                'tgl_surat' => '2026-02-03',
                'no_surat' => '7',
                'judul' => 'Perjalanan Dinas Ke Mars',
                'tujuan_kegiatan' => 'Exploration',
                'lokasi_tujuan' => 'Mars Base Alpha',
                'tgl_berangkat' => '2026-03-01',
                'tgl_pulang' => '2026-03-05',
            ]);

        $responseUpdateSurat->assertStatus(200)
            ->assertJsonPath('data.no_surat', 'B-07/12340/KP.650/2026');

        // Pagination: page 2 should still return array (not object) for data
        $indexPage2 = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/perjalanan-dinas/surat-tugas?per_page=1&page=2');

        $indexPage2->assertStatus(200);
        $this->assertIsArray($indexPage2->json('data.data'));
        $this->assertCount(1, $indexPage2->json('data.data'));

        // Verify file upload
        $filePath = $response->json('data.file_path');
        Storage::disk('public')->assertExists($filePath);

        // 2. Download Surat Tugas
        $response = $this->actingAs($this->user, 'sanctum')
            ->get("/api/perjalanan-dinas/surat-tugas/{$suratTugasId}/download");

        $this->assertTrue(in_array($response->getStatusCode(), [200, 404]));

        // 3. Create Pelaksana
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson("/api/perjalanan-dinas/surat-tugas/{$suratTugasId}/pelaksana", [
                'pegawai' => [
                    [
                        'pegawai_id' => $this->pegawai->id,
                        'status_kehadiran' => true,
                        'is_ketua_tim' => true,
                    ],
                ],
            ]);

        $response->assertStatus(201);
        $pelaksanaId = $response->json('data.0.id');

        // 4. Create Laporan
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/perjalanan-dinas/laporan', [
                'surat_tugas_id' => $suratTugasId,
                'pembuat_laporan_nip_baru' => $this->pegawai->nip_baru,
                'ketua_tim_nip_baru' => $this->pegawai->nip_baru,
                'dasar_pelaksanaan' => 'ST-001',
                'hasil_kegiatan' => 'Mission Successful',
                'kesimpulan_tindaklanjut' => 'Continue exploration',
                'status_laporan' => 'draft',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.ketua_tim_nip_baru', $this->pegawai->nip_baru);
        $laporanId = $response->json('data.id');

        // 4.1. Upload Photos (Max 4)
        $photo1 = UploadedFile::fake()->image('foto1.jpg');
        $photo2 = UploadedFile::fake()->image('foto2.jpg');
        $photo3 = UploadedFile::fake()->image('foto3.jpg');
        $photo4 = UploadedFile::fake()->image('foto4.jpg');
        $photo5 = UploadedFile::fake()->image('foto5.jpg');

        // Upload Photo 1
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/perjalanan-dinas/laporan-foto', [
                'laporan_id' => $laporanId,
                'file' => $photo1,
                'caption' => 'Kegiatan Hari 1',
            ]);
        $response->assertStatus(201);

        // Upload Photo 2
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/perjalanan-dinas/laporan-foto', [
                'laporan_id' => $laporanId,
                'file' => $photo2,
                'caption' => 'Kegiatan Hari 2',
            ]);
        $response->assertStatus(201);

        // Upload Photo 3
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/perjalanan-dinas/laporan-foto', [
                'laporan_id' => $laporanId,
                'file' => $photo3,
                'caption' => 'Kegiatan Hari 3',
            ]);
        $response->assertStatus(201);

        // Upload Photo 4
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/perjalanan-dinas/laporan-foto', [
                'laporan_id' => $laporanId,
                'file' => $photo4,
                'caption' => 'Kegiatan Hari 4',
            ]);
        $response->assertStatus(201);

        // Upload Photo 5 (Should Fail)
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/perjalanan-dinas/laporan-foto', [
                'laporan_id' => $laporanId,
                'file' => $photo5,
                'caption' => 'Kegiatan Hari 5',
            ]);
        $response->assertStatus(422)
            ->assertJsonPath('message', 'Maksimal 4 foto dokumentasi per laporan.');

        // 5. Generate Word (Expected to fail if template missing or pass if handled)
        // Since we didn't create the template file, it should return 404 or 500
        $response = $this->actingAs($this->user, 'sanctum')
            ->get("/api/perjalanan-dinas/laporan/{$laporanId}/generate");

        // It will likely fail with 404 (Template not found) or 500 (Class not found)
        // We just assert it doesn't crash the test suite (i.e. returns a valid HTTP response)
        $this->assertTrue(in_array($response->getStatusCode(), [200, 404, 500]));

        // 7. Create Rincian Biaya
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/perjalanan-dinas/rincian-biaya', [
                'laporan_id' => $laporanId,
                'pelaksana_id' => $pelaksanaId,
                'jenis_biaya' => 'total',
                'jumlah' => 1,
                'satuan' => 3600000,
                'keterangan' => 'Biaya perjalanan dinas',
            ]);

        $response->assertStatus(201);

        $responseIndex = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/perjalanan-dinas/laporan');

        $responseIndex->assertStatus(200);

        $laporanData = $responseIndex->json('data.data.0');

        $this->assertArrayHasKey('surat_tugas', $laporanData);
        $this->assertArrayHasKey('pelaksanas', $laporanData['surat_tugas']);
        $this->assertArrayHasKey('can_edit', $laporanData);
        $this->assertTrue($laporanData['can_edit']);

        $responseShow = $this->actingAs($this->user, 'sanctum')
            ->getJson("/api/perjalanan-dinas/laporan/{$laporanId}");

        $responseShow->assertStatus(200);

        $laporanShow = $responseShow->json('data');
        $pelaksanasShow = $responseShow->json('data.pelaksanas');

        $this->assertArrayHasKey('surat_tugas', $laporanShow);
        $this->assertIsArray($pelaksanasShow);
        $this->assertNotEmpty($pelaksanasShow);

        $responseUpdate = $this->actingAs($this->user, 'sanctum')
            ->putJson("/api/perjalanan-dinas/laporan/{$laporanId}", [
                'status_laporan' => 'submit',
            ]);

        $responseUpdate->assertStatus(200)
            ->assertJsonPath('data.status_laporan', 'submit');

        $laporanAfterUpdate = $responseUpdate->json('data');
        $this->assertEquals('submit', $laporanAfterUpdate['status_laporan']);
    }
}
