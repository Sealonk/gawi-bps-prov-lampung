<?php

namespace Tests\Feature;

use App\Models\Pegawai;
use App\Models\PerjadinPermohonan;
use App\Models\PerjadinPermohonanPelaksana;
use App\Models\SatuanKerja;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class PermohonanCreateSuratTugasStatusKehadiranTest extends TestCase
{
    use DatabaseTransactions;

    protected User $user;

    protected Pegawai $pegawai;

    protected SatuanKerja $satuanKerja;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate([
            'name' => 'perjadin-operator',
            'guard_name' => 'web',
        ]);

        $this->satuanKerja = SatuanKerja::create([
            'nama' => 'BPS Provinsi Lampung',
            'kode' => '1234',
            'slug' => (string) Str::uuid(),
            'status' => true,
        ]);

        $this->pegawai = Pegawai::create([
            'slug' => (string) Str::uuid(),
            'nama' => 'Operator Perjadin',
            'email_bps' => 'operator.perjadin@bps.go.id',
            'nip_baru' => '198001012006041001',
            'jabatan' => 'Analis',
            'satuan_kerja_kode' => $this->satuanKerja->kode,
            'status' => true,
        ]);

        $this->user = User::factory()->create([
            'email' => $this->pegawai->email_bps,
            'satuan_kerja_kode' => $this->satuanKerja->kode,
        ]);
        $this->user->assignRole('perjadin-operator');
    }

    public function test_generate_surat_tugas_sets_status_kehadiran_zero_when_kode_anggaran_exists(): void
    {
        $permohonan = $this->createApprovedPermohonan([
            'sumber_anggaran' => 'DIPA 2026',
            'kode_anggaran' => '521219',
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/perjalanan-dinas/permohonan/'.$permohonan->slug.'/create-surat', [
                'tgl_surat' => '2026-05-18',
            ]);

        $response->assertStatus(200);

        $suratTugasId = data_get($response->json(), 'data.0.id');
        $this->assertNotNull($suratTugasId);

        $this->assertDatabaseHas('perjadin_surat_tugas_pelaksanas', [
            'surat_tugas_id' => $suratTugasId,
            'nip_nik' => $this->pegawai->nip_baru,
            'status_kehadiran' => 0,
        ]);
    }

    public function test_generate_surat_tugas_sets_status_kehadiran_one_when_kode_anggaran_is_empty(): void
    {
        $permohonan = $this->createApprovedPermohonan([
            'sumber_anggaran' => 'DIPA 2026',
            'kode_anggaran' => null,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/perjalanan-dinas/permohonan/'.$permohonan->slug.'/create-surat', [
                'tgl_surat' => '2026-05-18',
            ]);

        $response->assertStatus(200);

        $suratTugasId = data_get($response->json(), 'data.0.id');
        $this->assertNotNull($suratTugasId);

        $this->assertDatabaseHas('perjadin_surat_tugas_pelaksanas', [
            'surat_tugas_id' => $suratTugasId,
            'nip_nik' => $this->pegawai->nip_baru,
            'status_kehadiran' => 1,
        ]);
    }

    protected function createApprovedPermohonan(array $overrides = []): PerjadinPermohonan
    {
        $permohonan = PerjadinPermohonan::create(array_merge([
            'slug' => (string) Str::uuid(),
            'satuan_kerja_kode' => $this->satuanKerja->kode,
            'judul' => 'Permohonan Perjalanan Dinas',
            'tujuan_kegiatan' => 'Koordinasi kegiatan',
            'output_kegiatan' => 'Output kegiatan',
            'sumber_anggaran' => null,
            'kode_anggaran' => null,
            'pembuat_nip_baru' => $this->pegawai->nip_baru,
            'status' => 'approve',
        ], $overrides));

        PerjadinPermohonanPelaksana::create([
            'permohonan_id' => $permohonan->id,
            'nip_nik' => $this->pegawai->nip_baru,
            'tipe_pelaksana' => 'Organik',
            'jabatan' => $this->pegawai->jabatan,
            'pangkat_golongan' => null,
            'satuan_kerja_kode' => $this->satuanKerja->kode,
            'is_ketua_tim' => true,
            'tgl_berangkat' => '2026-05-20',
            'tgl_pulang' => '2026-05-22',
            'lokasi_tujuan' => 'Bandar Lampung',
        ]);

        return $permohonan;
    }
}
