<?php

namespace Tests\Feature;

use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinLaporanPublicLink;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinSuratTugas;
use App\Models\SatuanKerja;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class LaporanPublicLinkTest extends TestCase
{
    use RefreshDatabase;

    private SatuanKerja $satker;

    private User $adminUser;

    private User $operatorUser;

    private User $keuanganUser;

    private PerjadinSuratTugas $suratTugas;

    private PerjadinPelaksana $pelaksana;

    protected function setUp(): void
    {
        parent::setUp();

        $this->satker = SatuanKerja::create([
            'slug' => (string) Str::uuid(),
            'kode' => '1800',
            'nama' => 'BPS Provinsi Lampung',
            'status' => true,
        ]);

        Role::firstOrCreate(['name' => 'perjadin-admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'perjadin-operator', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'perjadin-operator-keuangan', 'guard_name' => 'web']);

        $this->adminUser = User::create([
            'slug' => (string) Str::uuid(),
            'username' => 'admin_test',
            'email' => 'admin_test@bps.go.id',
            'password' => bcrypt('Password123!'),
            'satuan_kerja_kode' => '1800',
            'status' => true,
        ]);
        $this->adminUser->assignRole('perjadin-admin');

        $this->operatorUser = User::create([
            'slug' => (string) Str::uuid(),
            'username' => 'operator_test',
            'email' => 'operator_test@bps.go.id',
            'password' => bcrypt('Password123!'),
            'satuan_kerja_kode' => '1800',
            'status' => true,
        ]);
        $this->operatorUser->assignRole('perjadin-operator');

        $pegawaiKeuangan = Pegawai::create([
            'slug' => (string) Str::uuid(),
            'satuan_kerja_kode' => '1800',
            'nama' => 'Siti Keuangan',
            'nama_gelar' => 'Siti Keuangan, S.E.',
            'jenis_kelamin' => 'P',
            'nip_baru' => '198805052010012001',
            'email_bps' => 'siti.keuangan@bps.go.id',
            'status' => true,
        ]);

        $this->keuanganUser = User::create([
            'slug' => (string) Str::uuid(),
            'username' => 'keuangan_test',
            'email' => 'siti.keuangan@bps.go.id',
            'pegawai_nip_baru' => $pegawaiKeuangan->nip_baru,
            'password' => bcrypt('Password123!'),
            'satuan_kerja_kode' => '1800',
            'status' => true,
        ]);
        $this->keuanganUser->assignRole('perjadin-operator-keuangan');

        $pegawai = Pegawai::create([
            'slug' => (string) Str::uuid(),
            'satuan_kerja_kode' => '1800',
            'nama' => 'Budi Santoso',
            'nama_gelar' => 'Budi Santoso, SST',
            'jenis_kelamin' => 'L',
            'nip_baru' => '199001012015011001',
            'email_bps' => 'budi.santoso@bps.go.id',
            'status' => true,
        ]);

        $this->suratTugas = PerjadinSuratTugas::create([
            'satuan_kerja_kode' => '1800',
            'slug' => (string) Str::uuid(),
            'no_surat' => 'B-001/18000/VS.100/2026',
            'tgl_surat' => '2026-11-18',
            'judul' => 'Perjalanan Dinas Supervisi',
            'tujuan_kegiatan' => 'Supervisi Lapangan',
            'output_kegiatan' => 'Laporan Supervisi Lapangan',
            'lokasi_tujuan' => 'Bandar Lampung',
            'tgl_berangkat' => '2026-11-19',
            'tgl_pulang' => '2026-11-20',
            'sumber_anggaran' => 'DIPA BPS Provinsi Lampung',
            'status' => true,
        ]);

        $this->pelaksana = PerjadinPelaksana::create([
            'surat_tugas_id' => $this->suratTugas->id,
            'tipe_pelaksana' => 'Organik',
            'nip_nik' => $pegawai->nip_baru,
            'is_ketua_tim' => true,
            'status_kehadiran' => 0,
        ]);
    }

    public function test_public_token_column_removed_and_dedicated_table_exists(): void
    {
        $this->assertFalse(Schema::hasColumn('perjadin_surat_tugas', 'public_token'));
        $this->assertTrue(Schema::hasTable('perjadin_laporan_public_links'));
        $this->assertDatabaseCount('perjadin_laporan_public_links', 0);
    }

    public function test_non_admin_cannot_generate_public_link(): void
    {
        $res = $this->actingAs($this->operatorUser, 'sanctum')
            ->postJson("/api/perjalanan-dinas/surat-tugas/{$this->suratTugas->slug}/public-link/generate", [
                'duration_days' => 3,
            ]);

        $res->assertStatus(403);
        $this->assertDatabaseCount('perjadin_laporan_public_links', 0);
    }

    public function test_admin_cannot_generate_with_invalid_duration(): void
    {
        $res = $this->actingAs($this->adminUser, 'sanctum')
            ->postJson("/api/perjalanan-dinas/surat-tugas/{$this->suratTugas->slug}/public-link/generate", [
                'duration_days' => 10,
            ]);

        $res->assertStatus(422);
    }

    public function test_full_public_link_pin_submit_reject_and_revision_flow(): void
    {
        // 1. Admin generates public link (7 days max) -> creates 1 row in perjadin_laporan_public_links
        $gen = $this->actingAs($this->adminUser, 'sanctum')
            ->postJson("/api/perjalanan-dinas/surat-tugas/{$this->suratTugas->slug}/public-link/generate", [
                'duration_days' => 7,
            ]);

        $gen->assertStatus(200)
            ->assertJsonPath('data.has_pin', false)
            ->assertJsonPath('data.is_valid', true);

        $token = $gen->json('data.token');
        $this->assertNotEmpty($token);
        $this->assertDatabaseCount('perjadin_laporan_public_links', 1);

        // 2. Public user opens link -> sees has_pin = false (no sensitive payload leaked)
        $show = $this->getJson("/api/laporan/publik/{$token}");
        $show->assertStatus(200)
            ->assertJsonPath('data.has_pin', false)
            ->assertJsonPath('data.is_locked', false)
            ->assertJsonMissingPath('data.pelaksanas');

        // 3. Setup PIN fails when confirmation mismatches
        $this->postJson("/api/laporan/publik/{$token}/setup-pin", [
            'pin' => '123456',
            'pin_confirmation' => '654321',
        ])->assertStatus(422);

        // 4. Setup PIN succeeds
        $this->postJson("/api/laporan/publik/{$token}/setup-pin", [
            'pin' => '123456',
            'pin_confirmation' => '123456',
        ])->assertStatus(200)->assertJsonPath('data.has_pin', true);

        // 5. Wrong PIN rejected
        $this->postJson("/api/laporan/publik/{$token}/verify-pin", [
            'pin' => '000000',
        ])->assertStatus(422);

        // 6. Correct PIN returns full payload
        $this->postJson("/api/laporan/publik/{$token}/verify-pin", [
            'pin' => '123456',
        ])->assertStatus(200)
            ->assertJsonPath('data.no_surat', 'B-001/18000/VS.100/2026')
            ->assertJsonCount(1, 'data.pelaksanas');

        // 7. Submit fails with wrong PIN
        $this->postJson("/api/laporan/publik/{$token}/submit", [
            'pin' => '999999',
            'status_laporan' => 'draft',
            'agenda' => '<p>Test</p>',
        ])->assertStatus(403);

        // 8. Submit laporan with valid PIN + rincian biaya + pelaksana checklist
        $this->postJson("/api/laporan/publik/{$token}/submit", [
            'pin' => '123456',
            'status_laporan' => 'submit',
            'agenda' => '<p>Hasil supervisi lapangan</p>',
            'daftar_pejabat' => json_encode(['Kepala Dinas Statistik']),
            'pelaksana_checklist' => json_encode([
                ['id' => $this->pelaksana->id, 'status_kehadiran' => 1],
            ]),
            'rincian_biaya' => json_encode([
                [
                    'index' => 0,
                    'pelaksana_id' => $this->pelaksana->id,
                    'jenis_biaya' => 'Uang Harian',
                    'jumlah' => 2,
                    'satuan' => 380000,
                    'biaya' => 760000,
                    'keterangan' => 'Uang harian 2 hari',
                ],
            ]),
        ])->assertStatus(200);

        // 9. After submit -> link shows is_locked = true (waiting finance verification)
        $afterSubmit = $this->getJson("/api/laporan/publik/{$token}");
        $afterSubmit->assertStatus(200)
            ->assertJsonPath('data.is_locked', true)
            ->assertJsonPath('data.status_laporan', 'submit');

        // 10. Operator Keuangan rejects laporan with revision note
        $laporan = PerjadinLaporan::where('surat_tugas_id', $this->suratTugas->id)->first();
        $this->assertNotNull($laporan);

        $rejectRes = $this->actingAs($this->keuanganUser, 'sanctum')
            ->postJson("/api/perjalanan-dinas/laporan/{$laporan->slug}/reject", [
                'catatan' => 'Mohon lampirkan bukti PDF kwitansi penginapan dan perbaiki nominal transport.',
            ]);
        $rejectRes->assertStatus(200);

        // 11. Pelaksana opens link again -> unlocked & sees reject_info note!
        $reopen = $this->postJson("/api/laporan/publik/{$token}/verify-pin", [
            'pin' => '123456',
        ]);
        $reopen->assertStatus(200)
            ->assertJsonPath('data.is_locked', false)
            ->assertJsonPath('data.status_laporan', 'reject')
            ->assertJsonPath('data.reject_info.catatan', 'Mohon lampirkan bukti PDF kwitansi penginapan dan perbaiki nominal transport.')
            ->assertJsonPath('data.reject_info.rejected_by', 'Siti Keuangan, S.E.')
            ->assertJsonPath('data.pelaksanas.0.status_kehadiran', 1)
            ->assertJsonPath('data.laporan.rincian_biayas.0.biaya', 760000);

        // 12. Pelaksana submits revised laporan
        $this->postJson("/api/laporan/publik/{$token}/submit", [
            'pin' => '123456',
            'status_laporan' => 'submit',
            'agenda' => '<p>Hasil supervisi lapangan (diperbaiki)</p>',
        ])->assertStatus(200);

        // 13. Admin resets PIN -> has_pin becomes false while same token remains active
        $this->actingAs($this->adminUser, 'sanctum')
            ->postJson("/api/perjalanan-dinas/surat-tugas/{$this->suratTugas->slug}/public-link/reset-pin")
            ->assertStatus(200)
            ->assertJsonPath('data.has_pin', false)
            ->assertJsonPath('data.token', $token);

        // 14. Expired link returns 410
        PerjadinLaporanPublicLink::where('token', $token)->update(['expires_at' => now()->subMinute()]);
        $this->getJson("/api/laporan/publik/{$token}")
            ->assertStatus(410)
            ->assertJsonPath('code', 'expired');

        // 15. Admin revokes link -> returns 404
        $this->actingAs($this->adminUser, 'sanctum')
            ->postJson("/api/perjalanan-dinas/surat-tugas/{$this->suratTugas->slug}/public-link/revoke")
            ->assertStatus(200);

        $this->getJson("/api/laporan/publik/{$token}")->assertStatus(404);
    }
}
