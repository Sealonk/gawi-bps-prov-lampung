<?php

namespace Tests\Feature;

use App\Models\KeuanganBlast;
use App\Models\KeuanganKategori;
use App\Models\KeuanganNotifikasi;
use App\Models\KeuanganNotifikasiDetail;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class KeuanganKategoriNotifikasiTest extends TestCase
{
    use DatabaseTransactions;

    protected $user;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);

        $this->user = User::factory()->create();
        $this->user->assignRole('superadmin');
    }

    public function test_can_create_kategori()
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/keuangan/kategoris', [
                'kode'      => 'GAJI_TEST',
                'nama'      => 'Gaji Test',
                'jenis'     => 'pendapatan',
                'urutan'    => 1,
                'is_active' => true,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.kode', 'GAJI_TEST')
            ->assertJsonPath('data.jenis', 'pendapatan');

        $this->assertNotNull(KeuanganKategori::where('kode', 'GAJI_TEST')->first());
    }

    public function test_kategori_code_must_be_unique()
    {
        KeuanganKategori::create(['kode' => 'DUP', 'nama' => 'Dup', 'jenis' => 'pendapatan']);

        $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/keuangan/kategoris', [
                'kode'  => 'DUP',
                'nama'  => 'Duplikat',
                'jenis' => 'pendapatan',
            ])
            ->assertStatus(422);
    }

    public function test_can_update_kategori_template()
    {
        $kategori = KeuanganKategori::create(['kode' => 'TK_TEST', 'nama' => 'TK Test', 'jenis' => 'pendapatan']);

        $this->actingAs($this->user, 'sanctum')
            ->postJson("/api/keuangan/kategoris/{$kategori->id}/template", [
                'template' => 'Halo {nama}, {kategori} periode {periode} sebesar {nominal}.',
            ])
            ->assertStatus(200);

        $this->assertEquals(
            'Halo {nama}, {kategori} periode {periode} sebesar {nominal}.',
            $kategori->fresh()->template
        );
    }

    public function test_store_manual_creates_notifikasi_and_detail()
    {
        $kategori = KeuanganKategori::create(['kode' => 'HONOR_TEST', 'nama' => 'Honor Test', 'jenis' => 'pendapatan']);

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/keuangan/notifikasis/manual', [
                'kategori_id'   => $kategori->id,
                'nama_penerima' => 'Budi Santoso',
                'nip_nik'       => '199001012014031002',
                'no_hp'         => '081234567891',
                'periode'       => '2026-10',
                'nominal'       => 1500000,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.kategori_id', $kategori->id)
            ->assertJsonPath('data.periode', '2026-10');

        $notifId = $response->json('data.id');

        $this->assertEquals(1, KeuanganNotifikasiDetail::where('keuangan_notifikasi_id', $notifId)->count());
        $this->assertEquals(
            $kategori->id,
            KeuanganNotifikasiDetail::where('keuangan_notifikasi_id', $notifId)->value('kategori_id')
        );
        $this->assertEquals(1, KeuanganBlast::where('kategori_id', $kategori->id)->where('mode', 'kategori')->count());

        $this->assertStringContainsString('Budi Santoso', KeuanganNotifikasi::find($notifId)->pesan_notifikasi);
    }

    public function test_store_kolektif_shares_single_blast()
    {
        $kategori = KeuanganKategori::create(['kode' => 'UM_TEST', 'nama' => 'Uang Makan', 'jenis' => 'pendapatan']);

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/keuangan/notifikasis/kolektif', [
                'kategori_id' => $kategori->id,
                'periode'     => '2026-10',
                'rows'        => [
                    ['nama_penerima' => 'Penerima Satu', 'nip_nik' => '111', 'no_hp' => '081200000001', 'nominal' => 300000],
                    ['nama_penerima' => 'Penerima Dua', 'nip_nik' => '222', 'no_hp' => '081200000002', 'nominal' => 300000],
                ],
            ]);

        $response->assertStatus(201)->assertJsonPath('count', 2);

        $blast = KeuanganBlast::where('kategori_id', $kategori->id)->first();
        $this->assertNotNull($blast);
        $this->assertEquals(2, KeuanganNotifikasi::where('blast_id', $blast->id)->count());
    }

    public function test_recap_aggregates_pendapatan_and_potongan_per_penerima()
    {
        $gaji = KeuanganKategori::create(['kode' => 'GAJI_R', 'nama' => 'Gaji', 'jenis' => 'pendapatan']);
        $potongan = KeuanganKategori::create(['kode' => 'POT_R', 'nama' => 'Potongan', 'jenis' => 'potongan']);

        $base = [
            'nama_penerima' => 'Citra Dewi',
            'nip_nik'       => '199001012014031003',
            'no_hp'         => '081234567892',
            'periode'       => '2026-10',
            'nominal'       => 0,
        ];

        foreach ([[$gaji, 4000000], [$gaji, 1000000], [$potongan, 500000]] as $idx => [$kategori, $nominal]) {
            $notif = KeuanganNotifikasi::create($base + [
                'kategori_id' => $kategori->id,
                'perihal'     => $kategori->nama,
                'jenis'       => 'manual',
                'nominal'     => $nominal,
                'status'      => 'pending',
            ]);
            KeuanganNotifikasiDetail::create([
                'keuangan_notifikasi_id' => $notif->id,
                'kategori_id'            => $kategori->id,
                'label'                  => $kategori->nama,
                'nominal'                => $nominal,
            ]);
        }

        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/keuangan/notifikasis/recap?periode=2026-10');

        $response->assertStatus(200)
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.penerima.0.total_pendapatan', 5000000)
            ->assertJsonPath('data.penerima.0.total_potongan', 500000)
            ->assertJsonPath('data.penerima.0.total_bersih', 4500000);

        $pesan = $response->json('data.penerima.0.pesan_rekap');
        $this->assertStringContainsString('PENDAPATAN', $pesan);
        $this->assertStringContainsString('POTONGAN', $pesan);
        $this->assertStringContainsString('Total Bersih', $pesan);
    }

    public function test_store_recap_creates_pending_notifikasi()
    {
        $kategori = KeuanganKategori::create(['kode' => 'REKAP_SRC', 'nama' => 'Honor', 'jenis' => 'pendapatan']);

        $notif = KeuanganNotifikasi::create([
            'kategori_id'   => $kategori->id,
            'perihal'       => $kategori->nama,
            'periode'       => '2026-09',
            'jenis'         => 'manual',
            'nama_penerima' => 'Dewi Lestari',
            'nip_nik'       => '199001012014031004',
            'no_hp'         => '081234567893',
            'nominal'       => 750000,
            'status'        => 'terkirim',
        ]);

        KeuanganNotifikasiDetail::create([
            'keuangan_notifikasi_id' => $notif->id,
            'kategori_id'            => $kategori->id,
            'label'                  => 'Honor',
            'nominal'                => 750000,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/keuangan/notifikasis/recap/store', ['periode' => '2026-09']);

        $response->assertStatus(201)->assertJsonPath('count', 1);

        $rekap = KeuanganNotifikasi::where('nip_nik', '199001012014031004')
            ->where('periode', '2026-09')
            ->where('jenis', 'rekap')
            ->first();

        $this->assertNotNull($rekap);
        $this->assertEquals('pending', $rekap->status);
    }

    public function test_supervisor_cannot_manage_kategori()
    {
        Role::firstOrCreate(['name' => 'keuangan-supervisor', 'guard_name' => 'web']);

        $supervisor = User::factory()->create();
        $supervisor->assignRole('keuangan-supervisor');

        $this->actingAs($supervisor, 'sanctum')
            ->postJson('/api/keuangan/kategoris', [
                'kode'  => 'DENIED',
                'nama'  => 'Ditolak',
                'jenis' => 'pendapatan',
            ])
            ->assertStatus(403);

        $this->assertNull(KeuanganKategori::where('kode', 'DENIED')->first());
    }
}
