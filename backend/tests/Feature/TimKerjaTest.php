<?php

namespace Tests\Feature;

use App\Models\Pegawai;
use App\Models\SatuanKerja;
use App\Models\TimKerja;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class TimKerjaTest extends TestCase
{
    use DatabaseTransactions;

    protected $user;

    protected $pegawai;

    protected $satuanKerja;

    protected function setUp(): void
    {
        parent::setUp();

        $this->satuanKerja = SatuanKerja::create([
            'kode' => '0000',
            'nama' => 'Satker Setup',
            'slug' => (string) Str::uuid(),
        ]);

        $this->pegawai = Pegawai::create([
            'nama' => 'Test Pegawai',
            'nip_baru' => '123456789012345678',
            'email_bps' => 'test@bps.go.id',
            'jenis_kelamin' => 'L',
            'satuan_kerja_kode' => $this->satuanKerja->kode,
            'slug' => (string) Str::uuid(),
        ]);

        $this->user = User::factory()->create([
            'email' => $this->pegawai->email_bps,
            'satuan_kerja_kode' => $this->satuanKerja->kode,
        ]);
    }

    public function test_tim_kerja_response_includes_nama_ketua()
    {
        $ketua = Pegawai::create([
            'nama' => 'Ketua Tim',
            'nip_baru' => '111111111111111111',
            'email_bps' => 'ketua@bps.go.id',
            'jenis_kelamin' => 'L',
            'satuan_kerja_kode' => $this->satuanKerja->kode,
            'slug' => (string) Str::uuid(),
        ]);

        $timKerja = TimKerja::create([
            'kode' => 'TK-TEST-01',
            'tahun' => 2024,
            'satuan_kerja_kode' => $this->satuanKerja->kode,
            'ketua_nip_baru' => $ketua->nip_baru,
            'nama' => 'Tim Kerja Test',
            'slug' => (string) Str::uuid(),
            'status' => true,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson("/api/master/tim-kerja/{$timKerja->slug}");

        $response->assertStatus(200)
            ->assertJsonPath('data.nama_ketua', 'Ketua Tim');

        // Also check index
        $responseIndex = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/master/tim-kerja?search=Tim Kerja Test');

        $responseIndex->assertStatus(200)
            ->assertJsonPath('data.data.0.nama_ketua', 'Ketua Tim');
    }
}
