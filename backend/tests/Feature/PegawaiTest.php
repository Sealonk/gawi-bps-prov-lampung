<?php

namespace Tests\Feature;

use App\Models\Pegawai;
use App\Models\SatuanKerja;
use App\Models\TimKerja;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class PegawaiTest extends TestCase
{
    use DatabaseTransactions;

    protected $user;

    protected $satuanKerja;

    protected $timKerja;

    protected function setUp(): void
    {
        parent::setUp();

        $this->satuanKerja = SatuanKerja::create([
            'kode' => '9999',
            'nama' => 'Satker Test',
            'slug' => (string) Str::uuid(),
        ]);

        $this->timKerja = TimKerja::create([
            'kode' => 'TK-9999-01',
            'tahun' => 2024,
            'satuan_kerja_kode' => $this->satuanKerja->kode,
            'nama' => 'Tim Kerja Test',
            'slug' => (string) Str::uuid(),
        ]);

        $this->user = User::factory()->create();
    }

    public function test_can_create_pegawai_with_tim_kerja()
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/master/pegawai', [
                'satuan_kerja_kode' => $this->satuanKerja->kode,
                'tim_kerja_kode' => $this->timKerja->kode,
                'nama' => 'Pegawai Test',
                'jenis_kelamin' => 'L',
                'email_bps' => 'pegawai.test@bps.go.id',
                'nip_baru' => '123456789012345678',
                'status' => true,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.tim_kerja_kode', $this->timKerja->kode);

        $this->assertDatabaseHas('pegawais', [
            'email_bps' => 'pegawai.test@bps.go.id',
            'tim_kerja_kode' => $this->timKerja->kode,
        ]);
    }

    public function test_can_update_pegawai_with_tim_kerja()
    {
        $pegawai = Pegawai::create([
            'satuan_kerja_kode' => $this->satuanKerja->kode,
            'nama' => 'Pegawai Awal',
            'jenis_kelamin' => 'L',
            'email_bps' => 'awal@bps.go.id',
            'slug' => (string) Str::uuid(),
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->putJson("/api/master/pegawai/{$pegawai->slug}", [
                'satuan_kerja_kode' => $this->satuanKerja->kode,
                'tim_kerja_kode' => $this->timKerja->kode,
                'nama' => 'Pegawai Update',
                'jenis_kelamin' => 'L',
                'email_bps' => 'awal@bps.go.id',
                'status' => true,
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.tim_kerja_kode', $this->timKerja->kode);

        $this->assertDatabaseHas('pegawais', [
            'id' => $pegawai->id,
            'tim_kerja_kode' => $this->timKerja->kode,
        ]);
    }
}
