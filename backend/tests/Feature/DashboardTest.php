<?php

namespace Tests\Feature;

use App\Models\Pegawai;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinSuratTugas;
use App\Models\SatuanKerja;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use DatabaseTransactions;

    protected $user;

    protected $satuanKerja;

    protected $pegawai;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();

        $this->satuanKerja = SatuanKerja::create([
            'nama' => 'BPS Provinsi Test',
            'kode' => '1234',
            'slug' => Str::slug('BPS Provinsi Test '.Str::random(5)),
        ]);

        $this->pegawai = Pegawai::create([
            'nama' => 'Pegawai Test',
            'nip_baru' => '123456789012345678',
            'jabatan' => 'Staf',
            'satuan_kerja_kode' => $this->satuanKerja->kode,
            'slug' => Str::slug('Pegawai Test '.Str::random(5)),
            'email_bps' => 'pegawai.test@bps.go.id',
        ]);
    }

    public function test_dashboard_stats()
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/dashboard/stats');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'data' => [
                    'jumlah_pegawai',
                    'jumlah_surat_tugas_terbit',
                    'jumlah_permohonan_menunggu',
                    'jumlah_laporan_submit',
                ],
            ]);
    }

    public function test_dashboard_chart()
    {
        // Create a dummy surat tugas
        PerjadinSuratTugas::create([
            'satuan_kerja_kode' => $this->satuanKerja->kode,
            'no_surat' => 'ST-TEST/2026',
            'tgl_surat' => now()->toDateString(),
            'judul' => 'Test Chart',
            'tujuan_kegiatan' => 'Testing',
            'output_kegiatan' => 'Output Chart',
            'lokasi_tujuan' => 'Office',
            'tgl_berangkat' => now(),
            'tgl_pulang' => now()->addDays(2),
            'slug' => Str::uuid(),
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/dashboard/chart?year='.date('Y'));

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'data' => [
                    'categories',
                    'series',
                ],
            ]);
    }

    public function test_dashboard_travel_today()
    {
        // Create Surat Tugas active today
        $suratTugas = PerjadinSuratTugas::create([
            'satuan_kerja_kode' => $this->satuanKerja->kode,
            'no_surat' => 'ST-TRAVEL/2026',
            'tgl_surat' => now()->toDateString(),
            'judul' => 'Travel Today',
            'tujuan_kegiatan' => 'Testing',
            'output_kegiatan' => 'Output Travel',
            'lokasi_tujuan' => 'Bandung',
            'tgl_berangkat' => Carbon::today()->subDay(),
            'tgl_pulang' => Carbon::today()->addDay(),
            'slug' => Str::uuid(),
        ]);

        // Create Pelaksana
        PerjadinPelaksana::create([
            'surat_tugas_id' => $suratTugas->id,
            'nip_nik' => $this->pegawai->nip_baru,
            'tipe_pelaksana' => 'Organik',
            'status_kehadiran' => true,
            'is_ketua_tim' => true,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/dashboard/travel-today');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');
    }
}
