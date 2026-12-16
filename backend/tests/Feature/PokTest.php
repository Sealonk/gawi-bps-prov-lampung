<?php

namespace Tests\Feature;

use App\Models\Pok;
use App\Models\SatuanKerja;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Foundation\Testing\WithFaker;
use Illuminate\Support\Str;
use Tests\TestCase;

class PokTest extends TestCase
{
    use DatabaseTransactions, WithFaker;

    protected $user;

    protected $satker;

    protected function setUp(): void
    {
        parent::setUp();

        // Create a user for authentication
        $this->user = User::factory()->create();

        // Create a Satuan Kerja
        // Note: Using a random kode to avoid unique constraint violation if running multiple times
        $this->satker = SatuanKerja::create([
            'slug' => (string) Str::uuid(),
            'kode' => (string) rand(1000, 9999),
            'nama' => 'BPS Test',
            'status' => true,
        ]);
    }

    public function test_can_list_poks()
    {
        Pok::create([
            'tahun_anggaran' => '2024',
            'satuan_kerja_kode' => $this->satker->kode,
            'kode_program' => 'P01',
            'nama_program' => 'Program 1',
            'kode_kegiatan' => 'K01',
            'nama_kegiatan' => 'Kegiatan 1',
            'kode_komponen' => 'C01',
            'nama_komponen' => 'Komponen 1',
            'full_code' => 'P01.K01.C01',
        ]);

        $response = $this->actingAs($this->user)
            ->getJson('/api/master/pok');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'data' => [
                    'data' => [
                        '*' => [
                            'id',
                            'tahun_anggaran',
                            'nama_program',
                            'satuan_kerja_kode',
                        ],
                    ],
                ],
            ]);
    }

    public function test_can_filter_poks()
    {
        // POK 1
        Pok::create([
            'tahun_anggaran' => '2024',
            'satuan_kerja_kode' => $this->satker->kode,
            'kode_program' => 'P01',
            'nama_program' => 'Program A',
            'kode_kegiatan' => 'K01',
            'nama_kegiatan' => 'Kegiatan A',
            'kode_komponen' => 'C01',
            'nama_komponen' => 'Komponen A',
            'full_code' => 'P01.K01.C01',
        ]);

        // POK 2 (Different Program)
        Pok::create([
            'tahun_anggaran' => '2024',
            'satuan_kerja_kode' => $this->satker->kode,
            'kode_program' => 'P02',
            'nama_program' => 'Program B',
            'kode_kegiatan' => 'K01',
            'nama_kegiatan' => 'Kegiatan A',
            'kode_komponen' => 'C01',
            'nama_komponen' => 'Komponen A',
            'full_code' => 'P02.K01.C01',
        ]);

        // POK 3 (Different Komponen)
        Pok::create([
            'tahun_anggaran' => '2024',
            'satuan_kerja_kode' => $this->satker->kode,
            'kode_program' => 'P01',
            'nama_program' => 'Program A',
            'kode_kegiatan' => 'K01',
            'nama_kegiatan' => 'Kegiatan A',
            'kode_komponen' => 'C02',
            'nama_komponen' => 'Komponen B',
            'full_code' => 'P01.K01.C02',
        ]);

        // Filter by kode_program = P01
        $response = $this->actingAs($this->user)
            ->getJson('/api/master/pok?kode_program=P01');

        $response->assertStatus(200);
        $data = $response->json('data.data');
        // POK 1 and POK 3 have P01
        $this->assertCount(2, $data);

        // Filter by kode_program = P02
        $response = $this->actingAs($this->user)
            ->getJson('/api/master/pok?kode_program=P02');

        $response->assertStatus(200);
        $data = $response->json('data.data');
        $this->assertCount(1, $data);
        $this->assertEquals('P02', $data[0]['kode_program']);

        // Filter by kode_komponen = C02
        $response = $this->actingAs($this->user)
            ->getJson('/api/master/pok?kode_komponen=C02');

        $response->assertStatus(200);
        $data = $response->json('data.data');
        $this->assertCount(1, $data);
        $this->assertEquals('C02', $data[0]['kode_komponen']);
    }
}
