<?php

namespace Tests\Feature;

use App\Models\Mitra;
use App\Models\Pegawai;
use App\Models\SatuanKerja;
use App\Models\Stakeholder;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class MasterDataEnhancementTest extends TestCase
{
    use DatabaseTransactions;

    public function test_operator_only_sees_active_pegawai_mitra_and_stakeholder(): void
    {
        $satker = SatuanKerja::firstOrCreate(
            ['kode' => '1800'],
            ['nama' => 'BPS Provinsi Lampung', 'slug' => (string) Str::uuid()]
        );

        $opRole = Role::firstOrCreate(['name' => 'perjadin-operator', 'guard_name' => 'web']);
        $operator = User::factory()->create(['satuan_kerja_kode' => $satker->kode]);
        $operator->assignRole($opRole);

        $pegAktif = Pegawai::create([
            'nama' => 'Pegawai Aktif TestX',
            'nip_baru' => '199901012020121901',
            'email_bps' => 'aktif.testx@bps.go.id',
            'jenis_kelamin' => 'L',
            'satuan_kerja_kode' => $satker->kode,
            'status' => true,
            'slug' => (string) Str::uuid(),
        ]);
        $pegNonAktif = Pegawai::create([
            'nama' => 'Pegawai NonAktif TestX',
            'nip_baru' => '199901012020121902',
            'email_bps' => 'nonaktif.testx@bps.go.id',
            'jenis_kelamin' => 'L',
            'satuan_kerja_kode' => $satker->kode,
            'status' => false,
            'slug' => (string) Str::uuid(),
        ]);

        $mitraAktif = Mitra::create([
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
            'nama' => 'Mitra Aktif TestX',
            'nik_nip' => '1871000000000001',
            'status' => true,
        ]);
        $mitraNonAktif = Mitra::create([
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
            'nama' => 'Mitra NonAktif TestX',
            'nik_nip' => '1871000000000002',
            'status' => false,
        ]);

        $stkAktif = Stakeholder::create([
            'nama' => 'Stakeholder Aktif TestX',
            'nama_instansi' => 'Dinas A',
            'status' => true,
        ]);
        $stkNonAktif = Stakeholder::create([
            'nama' => 'Stakeholder NonAktif TestX',
            'nama_instansi' => 'Dinas B',
            'status' => false,
        ]);

        $pegRes = $this->actingAs($operator, 'sanctum')->getJson('/api/master/pegawai?search=TestX');
        $pegRes->assertStatus(200);
        $pegIds = collect($pegRes->json('data.data'))->pluck('id')->all();
        $this->assertContains($pegAktif->id, $pegIds);
        $this->assertNotContains($pegNonAktif->id, $pegIds);

        $mitraRes = $this->actingAs($operator, 'sanctum')->getJson('/api/master/mitra?search=TestX');
        $mitraRes->assertStatus(200);
        $mitraIds = collect($mitraRes->json('data.data'))->pluck('id')->all();
        $this->assertContains($mitraAktif->id, $mitraIds);
        $this->assertNotContains($mitraNonAktif->id, $mitraIds);

        $stkRes = $this->actingAs($operator, 'sanctum')->getJson('/api/master/stakeholder?search=TestX');
        $stkRes->assertStatus(200);
        $stkIds = collect($stkRes->json('data.data'))->pluck('id')->all();
        $this->assertContains($stkAktif->id, $stkIds);
        $this->assertNotContains($stkNonAktif->id, $stkIds);
    }

    public function test_wawai_sync_parses_pangkat_jabatan_terkini_and_foto_url(): void
    {
        $adminRole = Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
        $admin = User::factory()->create();
        $admin->assignRole($adminRole);

        $payload = [
            'data' => [
                [],
                [
                    'id' => 4627,
                    'nama' => 'A.Fikri Pazanudin, SST',
                    'nama_tanpa_gelar' => 'A.Fikri Pazanudin',
                    'nip_lama' => '340058511',
                    'nip_baru' => '199502242018021099',
                    'satker' => '1872',
                    'golongan' => 'III/c',
                    'jabatan_terkini' => 'Statistisi Ahli Muda BPS Kabupaten/Kota',
                    'jenis_kelamin' => 'L',
                    'email_bps' => 'fikri.pazanudin.test@bps.go.id',
                    'pangkat_tertinggi' => 'Penata / III/c',
                    'foto_url' => 'http://wawai.statapps.dev/api/public/pegawai/4627/foto?expires=9999999999',
                ],
            ],
        ];

        $res = $this->actingAs($admin, 'sanctum')->postJson('/api/master/pegawai/sync', $payload);
        $res->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('created', 1);

        $pegawai = Pegawai::where('nip_baru', '199502242018021099')->first();
        $this->assertNotNull($pegawai);
        $this->assertSame('A.Fikri Pazanudin', $pegawai->nama);
        $this->assertSame('A.Fikri Pazanudin, SST', $pegawai->nama_gelar);
        $this->assertSame('Penata', $pegawai->pangkat);
        $this->assertSame('III/c', $pegawai->golongan);
        $this->assertSame('Statistisi Ahli Muda BPS Kabupaten/Kota', $pegawai->jabatan);
        $this->assertStringContainsString('wawai.statapps.dev', (string) $pegawai->foto_url);
    }

    public function test_move_mitra_to_stakeholder_deletes_unreferenced_mitra(): void
    {
        $satker = SatuanKerja::firstOrCreate(
            ['kode' => '1800'],
            ['nama' => 'BPS Provinsi Lampung', 'slug' => (string) Str::uuid()]
        );
        $adminRole = Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
        $admin = User::factory()->create();
        $admin->assignRole($adminRole);

        $mitra = Mitra::create([
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
            'nama' => 'Budi Dinas Pemprov',
            'nik_nip' => '198001012005011099',
            'nomor_hp' => '081234567890',
            'jabatan' => 'Kabid Statistik',
            'status' => true,
        ]);

        $res = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/master/mitra/{$mitra->id}/move-to-stakeholder", [
                'nama_instansi' => 'Diskominfotik Provinsi Lampung',
                'tingkat_daerah' => 'pemprov',
            ]);

        $res->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.mitra_action', 'deleted');

        $this->assertDatabaseMissing('mitras', ['id' => $mitra->id]);
        $this->assertDatabaseHas('stakeholders', [
            'nip' => '198001012005011099',
            'nama' => 'Budi Dinas Pemprov',
            'nama_instansi' => 'Diskominfotik Provinsi Lampung',
        ]);
    }

    public function test_operator_can_crud_own_mitra_and_stakeholder_only(): void
    {
        $satker = SatuanKerja::firstOrCreate(
            ['kode' => '1800'],
            ['nama' => 'BPS Provinsi Lampung', 'slug' => (string) Str::uuid()]
        );
        $opRole = Role::firstOrCreate(['name' => 'perjadin-operator', 'guard_name' => 'web']);
        $opA = User::factory()->create(['email' => 'op.a@bps.go.id', 'satuan_kerja_kode' => $satker->kode]);
        $opB = User::factory()->create(['email' => 'op.b@bps.go.id', 'satuan_kerja_kode' => $satker->kode]);
        $opA->assignRole($opRole);
        $opB->assignRole($opRole);

        // Operator A buat Mitra & Stakeholder sendiri
        $mitraRes = $this->actingAs($opA, 'sanctum')->postJson('/api/master/mitra', [
            'satuan_kerja_kode' => $satker->kode,
            'nama' => 'Mitra Buatan A',
        ])->assertStatus(201);
        $mitraId = $mitraRes->json('data.id');

        $stkRes = $this->actingAs($opA, 'sanctum')->postJson('/api/master/stakeholder', [
            'nama' => 'Stakeholder Buatan A',
            'nama_instansi' => 'Dinas A',
        ])->assertStatus(201);
        $stkId = $stkRes->json('data.id');

        // Operator B ditolak edit/hapus milik A
        $this->actingAs($opB, 'sanctum')->putJson("/api/master/mitra/{$mitraId}", [
            'satuan_kerja_kode' => $satker->kode,
            'nama' => 'Diubah B',
        ])->assertStatus(403);
        $this->actingAs($opB, 'sanctum')->deleteJson("/api/master/mitra/{$mitraId}")->assertStatus(403);
        $this->actingAs($opB, 'sanctum')->deleteJson("/api/master/stakeholder/{$stkId}")->assertStatus(403);

        // Operator A boleh edit & hapus miliknya sendiri
        $this->actingAs($opA, 'sanctum')->putJson("/api/master/mitra/{$mitraId}", [
            'satuan_kerja_kode' => $satker->kode,
            'nama' => 'Mitra Buatan A Edited',
        ])->assertStatus(200);
        $this->actingAs($opA, 'sanctum')->deleteJson("/api/master/mitra/{$mitraId}")->assertStatus(200);
        $this->actingAs($opA, 'sanctum')->deleteJson("/api/master/stakeholder/{$stkId}")->assertStatus(200);
    }

    public function test_can_store_pegawai_with_custom_non_lampung_satker_code(): void
    {
        $adminRole = Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
        $admin = User::factory()->create();
        $admin->assignRole($adminRole);

        $res = $this->actingAs($admin, 'sanctum')->postJson('/api/master/pegawai', [
            'satuan_kerja_kode' => '3199',
            'nama_satuan_kerja' => 'BPS Provinsi DKI Jakarta Test',
            'nama' => 'Pegawai Luar Lampung',
            'jenis_kelamin' => 'L',
            'nip_baru' => '199105052015031099',
            'email_bps' => 'luar.lampung@bps.go.id',
        ]);

        $res->assertStatus(201);
        $this->assertDatabaseHas('satuan_kerjas', ['kode' => '3199', 'nama' => 'BPS Provinsi DKI Jakarta Test']);
        $this->assertDatabaseHas('pegawais', ['nip_baru' => '199105052015031099', 'satuan_kerja_kode' => '3199']);
    }

    public function test_search_external_queries_bps_keycloak_client_credentials_api(): void
    {
        \Illuminate\Support\Facades\Cache::forget('ssobps_pegawai_api_access_token');
        config([
            'services.ssobps.keycloak_url' => 'https://sso.bps.go.id',
            'services.ssobps.realm' => 'pegawai',
            'services.ssobps.client_id' => 'gawi-client',
            'services.ssobps.client_secret' => 'gawi-secret',
        ]);

        \Illuminate\Support\Facades\Http::fake([
            'https://sso.bps.go.id/realms/pegawai/protocol/openid-connect/token' => \Illuminate\Support\Facades\Http::response([
                'access_token' => 'fake-keycloak-token',
                'expires_in' => 300,
            ], 200),
            'https://sso.bps.go.id/realms/pegawai/api/username/jane.smith' => \Illuminate\Support\Facades\Http::response([
                [
                    'username' => 'jane.smith',
                    'email' => 'jane.smith@bps.go.id',
                    'attributes' => [
                        'attribute-nama' => ['Jane Smith, SST'],
                        'attribute-nip-baru' => ['199401012017012001'],
                        'attribute-nip-lama' => ['340099999'],
                        'attribute-kode-organisasi' => ['310000000000'],
                        'attribute-organisasi' => ['BPS Provinsi DKI Jakarta'],
                        'attribute-jabatan' => ['Statistisi Ahli Muda'],
                        'attribute-golongan' => ['III/c'],
                    ],
                ],
            ], 200),
        ]);

        $adminRole = Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
        $admin = User::factory()->create();
        $admin->assignRole($adminRole);

        $res = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/master/pegawai/search-external?query=jane.smith');

        $res->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('external_data.0.source', 'sso_bps')
            ->assertJsonPath('external_data.0.nip_baru', '199401012017012001')
            ->assertJsonPath('external_data.0.satker', '3100')
            ->assertJsonPath('external_data.0.nama_satker', 'BPS Provinsi DKI Jakarta');
    }
}
