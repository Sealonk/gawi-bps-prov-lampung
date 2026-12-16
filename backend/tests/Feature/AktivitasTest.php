<?php

namespace Tests\Feature;

use App\Models\AktivitasKegiatan;
use App\Models\Pegawai;
use App\Models\SatuanKerja;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AktivitasTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;

    protected User $regularUser;

    protected Pegawai $pegawai;

    protected SatuanKerja $satker;

    protected function setUp(): void
    {
        parent::setUp();

        $this->satker = SatuanKerja::firstOrCreate(
            ['kode' => '1800'],
            ['nama' => 'BPS Provinsi Lampung', 'slug' => (string) Str::uuid()]
        );

        $this->pegawai = Pegawai::create([
            'nama' => 'Pegawai Aktivitas Test',
            'nip_baru' => '199501012020121099',
            'email_bps' => 'aktivitas.test@bps.go.id',
            'jenis_kelamin' => 'L',
            'satuan_kerja_kode' => $this->satker->kode,
            'status' => true,
            'slug' => (string) Str::uuid(),
        ]);

        $adminRole = Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);

        $this->adminUser = User::factory()->create([
            'email' => 'admin.aktivitas@bps.go.id',
            'satuan_kerja_kode' => $this->satker->kode,
        ]);
        $this->adminUser->assignRole($adminRole);

        $this->regularUser = User::factory()->create([
            'email' => 'user.biasa@bps.go.id',
            'satuan_kerja_kode' => $this->satker->kode,
        ]);
    }

    public function test_non_admin_cannot_access_aktivitas_admin_endpoints(): void
    {
        $response = $this->actingAs($this->regularUser, 'sanctum')
            ->getJson('/api/aktivitas');

        $response->assertStatus(403)
            ->assertJsonPath('status', 'error');
    }

    public function test_admin_can_list_aktivitas_and_show_detail(): void
    {
        $response = $this->actingAs($this->adminUser, 'sanctum')
            ->getJson('/api/aktivitas?search=Pegawai Aktivitas Test');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonFragment(['nip_baru' => $this->pegawai->nip_baru]);

        $detail = $this->actingAs($this->adminUser, 'sanctum')
            ->getJson("/api/aktivitas/pegawai/{$this->pegawai->nip_baru}");

        $detail->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.pegawai.nip_baru', $this->pegawai->nip_baru);
    }

    public function test_admin_can_crud_kegiatan_manual_with_validation(): void
    {
        // Skenario negatif: validasi gagal dengan pesan bahasa Indonesia
        $invalid = $this->actingAs($this->adminUser, 'sanctum')
            ->postJson('/api/aktivitas/kegiatan', [
                'nip_baru' => $this->pegawai->nip_baru,
                'jenis' => 'tidak_valid',
                'judul' => '',
            ]);

        $invalid->assertStatus(422)
            ->assertJsonPath('status', 'error')
            ->assertJsonStructure(['errors' => ['jenis', 'judul', 'tanggal_mulai', 'tanggal_selesai']]);

        // Skenario positif: tambah kegiatan
        $store = $this->actingAs($this->adminUser, 'sanctum')
            ->postJson('/api/aktivitas/kegiatan', [
                'nip_baru' => $this->pegawai->nip_baru,
                'jenis' => 'pelatihan',
                'judul' => 'Pelatihan Data Science',
                'tanggal_mulai' => '2026-11-25',
                'tanggal_selesai' => '2026-11-26',
                'waktu_mulai' => '08:00',
                'waktu_selesai' => '16:00',
                'lokasi' => 'Aula BPS',
                'keterangan' => 'Peserta aktif',
            ]);

        $store->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.judul', 'Pelatihan Data Science');

        $slug = $store->json('data.slug');

        // Perbarui kegiatan
        $update = $this->actingAs($this->adminUser, 'sanctum')
            ->putJson("/api/aktivitas/kegiatan/{$slug}", [
                'nip_baru' => $this->pegawai->nip_baru,
                'jenis' => 'wfh',
                'judul' => 'WFH Analisis Data',
                'tanggal_mulai' => '2026-11-25',
                'tanggal_selesai' => '2026-11-25',
            ]);

        $update->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.jenis', 'wfh');

        // Hapus kegiatan
        $delete = $this->actingAs($this->adminUser, 'sanctum')
            ->deleteJson("/api/aktivitas/kegiatan/{$slug}");

        $delete->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $this->assertDatabaseMissing('aktivitas_kegiatans', ['slug' => $slug]);
    }

    public function test_admin_can_regenerate_qr_token_and_public_endpoint_respects_it(): void
    {
        $regen = $this->actingAs($this->adminUser, 'sanctum')
            ->postJson("/api/aktivitas/pegawai/{$this->pegawai->nip_baru}/regenerate-token");

        $regen->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $token = $regen->json('data.aktivitas_token');
        $this->assertNotEmpty($token);

        AktivitasKegiatan::create([
            'slug' => (string) Str::uuid(),
            'nip_baru' => $this->pegawai->nip_baru,
            'jenis' => 'lapangan',
            'judul' => 'Supervisi Lapangan',
            'tanggal_mulai' => '2026-11-25',
            'tanggal_selesai' => '2026-11-25',
        ]);

        // Token valid
        $publicShow = $this->getJson("/api/aktivitas/publik/{$token}?tanggal=2026-11-25");
        $publicShow->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.pegawai.nip_baru', $this->pegawai->nip_baru)
            ->assertJsonPath('data.pada_tanggal.0.judul', 'Supervisi Lapangan');

        // Direktori publik
        $publicDir = $this->getJson("/api/aktivitas/publik/{$token}/direktori");
        $publicDir->assertStatus(200)
            ->assertJsonPath('status', 'success');

        // Token tidak valid -> 404
        $invalidPublic = $this->getJson('/api/aktivitas/publik/token-tidak-ada-123');
        $invalidPublic->assertStatus(404)
            ->assertJsonPath('status', 'error');
    }

    public function test_role_scoping_for_aktivitas_admin_kepala_and_operator(): void
    {
        $otherSatker = SatuanKerja::firstOrCreate(
            ['kode' => '1801'],
            ['nama' => 'BPS Kabupaten Lampung Barat', 'slug' => (string) Str::uuid()]
        );

        $pegawaiLainSatker = Pegawai::create([
            'nama' => 'Pegawai Satker Lain',
            'nip_baru' => '199502022020121088',
            'email_bps' => 'satker.lain@bps.go.id',
            'jenis_kelamin' => 'L',
            'satuan_kerja_kode' => $otherSatker->kode,
            'status' => true,
            'slug' => (string) Str::uuid(),
        ]);

        $rekanSatuSatker = Pegawai::create([
            'nama' => 'Rekan Satu Satker',
            'nip_baru' => '199503032020121077',
            'email_bps' => 'rekan.satker@bps.go.id',
            'jenis_kelamin' => 'P',
            'satuan_kerja_kode' => $this->satker->kode,
            'status' => true,
            'slug' => (string) Str::uuid(),
        ]);

        // 1. aktivitas-admin: bisa lihat & CRUD satkernya sendiri, ditolak untuk satker lain
        $adminRole = Role::firstOrCreate(['name' => 'aktivitas-admin', 'guard_name' => 'web']);
        $aktAdmin = User::factory()->create([
            'email' => 'akt.admin@bps.go.id',
            'satuan_kerja_kode' => $this->satker->kode,
        ]);
        $aktAdmin->assignRole($adminRole);

        $this->actingAs($aktAdmin, 'sanctum')
            ->getJson("/api/aktivitas/pegawai/{$pegawaiLainSatker->nip_baru}")
            ->assertStatus(403);

        $this->actingAs($aktAdmin, 'sanctum')
            ->postJson('/api/aktivitas/kegiatan', [
                'nip_baru' => $rekanSatuSatker->nip_baru,
                'jenis' => 'lapangan',
                'judul' => 'Tugas Admin Satker',
                'tanggal_mulai' => '2026-11-25',
                'tanggal_selesai' => '2026-11-25',
            ])
            ->assertStatus(201);

        // 2. aktivitas-operator: hanya melihat dirinya sendiri & CRUD nip_baru sendiri
        //    aktivitas-kepala: melihat semua pegawai satkernya & CRUD nip_baru sendiri
        foreach (['aktivitas-operator', 'aktivitas-kepala'] as $idx => $roleName) {
            $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
            $ownUser = User::factory()->create([
                'email' => $this->pegawai->email_bps."_{$idx}",
                'pegawai_nip_baru' => $this->pegawai->nip_baru,
                'satuan_kerja_kode' => $this->satker->kode,
            ]);
            $ownUser->assignRole($role);

            // Daftar index: operator hanya melihat dirinya sendiri, kepala melihat rekan satu satker
            $indexList = $this->actingAs($ownUser, 'sanctum')
                ->getJson('/api/aktivitas?from=2026-11-01&to=2026-11-25&per_page=50')
                ->assertStatus(200);
            $listedNips = collect($indexList->json('data.data'))->pluck('nip_baru')->all();
            $this->assertContains($this->pegawai->nip_baru, $listedNips);
            if ($roleName === 'aktivitas-operator') {
                $this->assertNotContains($rekanSatuSatker->nip_baru, $listedNips);
                $this->actingAs($ownUser, 'sanctum')
                    ->getJson("/api/aktivitas/pegawai/{$rekanSatuSatker->nip_baru}")
                    ->assertStatus(403);
            } else {
                $this->assertContains($rekanSatuSatker->nip_baru, $listedNips);
                $this->actingAs($ownUser, 'sanctum')
                    ->getJson("/api/aktivitas/pegawai/{$rekanSatuSatker->nip_baru}")
                    ->assertStatus(200);
            }

            // Ditolak melihat pegawai satker lain
            $this->actingAs($ownUser, 'sanctum')
                ->getJson("/api/aktivitas/pegawai/{$pegawaiLainSatker->nip_baru}")
                ->assertStatus(403);

            // Ditolak menambah kegiatan untuk rekan lain
            $this->actingAs($ownUser, 'sanctum')
                ->postJson('/api/aktivitas/kegiatan', [
                    'nip_baru' => $rekanSatuSatker->nip_baru,
                    'jenis' => 'wfh',
                    'judul' => 'Tidak Boleh',
                    'tanggal_mulai' => '2026-11-25',
                    'tanggal_selesai' => '2026-11-25',
                ])
                ->assertStatus(403);

            // Boleh menambah kegiatan untuk diri sendiri
            $created = $this->actingAs($ownUser, 'sanctum')
                ->postJson('/api/aktivitas/kegiatan', [
                    'nip_baru' => $this->pegawai->nip_baru,
                    'jenis' => 'wfh',
                    'judul' => "Kegiatan Sendiri {$roleName}",
                    'tanggal_mulai' => '2026-11-25',
                    'tanggal_selesai' => '2026-11-25',
                ])
                ->assertStatus(201);

            $slug = $created->json('data.slug');
            $this->actingAs($ownUser, 'sanctum')
                ->deleteJson("/api/aktivitas/kegiatan/{$slug}")
                ->assertStatus(200);
        }
    }

    public function test_summary_and_status_aktivitas_filter(): void
    {
        $pegawaiKosong = Pegawai::create([
            'nama' => 'Pegawai Aktivitas Kosong Test',
            'nip_baru' => '199504042020121066',
            'email_bps' => 'kosong.test@bps.go.id',
            'jenis_kelamin' => 'P',
            'satuan_kerja_kode' => $this->satker->kode,
            'status' => true,
            'slug' => (string) Str::uuid(),
        ]);

        AktivitasKegiatan::create([
            'slug' => (string) Str::uuid(),
            'nip_baru' => $this->pegawai->nip_baru,
            'jenis' => 'lapangan',
            'judul' => 'Pendataan Lapangan',
            'tanggal_mulai' => '2026-11-25',
            'tanggal_selesai' => '2026-11-25',
        ]);

        // Filter dengan pencarian yang mencakup kedua pegawai test
        $resAll = $this->actingAs($this->adminUser, 'sanctum')
            ->getJson('/api/aktivitas?search=Pegawai Aktivitas&from=2026-11-25&to=2026-11-25');

        $resAll->assertStatus(200)
            ->assertJsonPath('summary.total', 2)
            ->assertJsonPath('summary.ada_aktivitas', 1)
            ->assertJsonPath('summary.tanpa_aktivitas', 1)
            ->assertJsonPath('summary.kegiatan', 1);

        // Filter hanya tanpa aktivitas
        $resTanpa = $this->actingAs($this->adminUser, 'sanctum')
            ->getJson('/api/aktivitas?search=Pegawai Aktivitas&from=2026-11-25&to=2026-11-25&status_aktivitas=tanpa_aktivitas');

        $resTanpa->assertStatus(200)
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.nip_baru', $pegawaiKosong->nip_baru);

        // Filter hanya ada aktivitas
        $resAda = $this->actingAs($this->adminUser, 'sanctum')
            ->getJson('/api/aktivitas?search=Pegawai Aktivitas&from=2026-11-25&to=2026-11-25&status_aktivitas=ada_aktivitas');

        $resAda->assertStatus(200)
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.data.0.nip_baru', $this->pegawai->nip_baru);
    }
}
