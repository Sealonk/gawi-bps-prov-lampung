<?php

namespace Tests\Feature;

use App\Models\Pegawai;
use App\Models\SatuanKerja;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class SatuanKerjaTest extends TestCase
{
    use DatabaseTransactions;

    protected $user;

    protected $pegawai;

    protected function setUp(): void
    {
        parent::setUp();

        $satker = SatuanKerja::create([
            'kode' => '0000',
            'nama' => 'Satker Setup',
            'slug' => (string) Str::uuid(),
        ]);

        $this->pegawai = Pegawai::create([
            'nama' => 'Test Pegawai',
            'nip_baru' => '123456789012345678',
            'email_bps' => 'test@bps.go.id',
            'jenis_kelamin' => 'L',
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
        ]);

        $this->user = User::factory()->create([
            'email' => $this->pegawai->email_bps,
            'satuan_kerja_kode' => $satker->kode,
        ]);
    }

    public function test_satuan_kerja_response_includes_nama_kepala()
    {
        $kepala = Pegawai::create([
            'nama' => 'Kepala Satker',
            'nip_baru' => '987654321098765432',
            'email_bps' => 'kepala@bps.go.id',
            'jenis_kelamin' => 'L',
            'satuan_kerja_kode' => $this->pegawai->satuan_kerja_kode,
            'slug' => (string) Str::uuid(),
        ]);

        $satker = SatuanKerja::create([
            'kode' => '1234',
            'nama' => 'Satuan Kerja Test',
            'kepala_nip_baru' => $kepala->nip_baru,
            'slug' => (string) Str::uuid(),
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson("/api/master/satuan-kerja/{$satker->id}");

        $response->assertStatus(200)
            ->assertJsonPath('data.nama_kepala', 'Kepala Satker');

        // Also check index
        $responseIndex = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/master/satuan-kerja?search=Satuan Kerja Test');

        $responseIndex->assertStatus(200)
            ->assertJsonPath('data.data.0.nama_kepala', 'Kepala Satker');
    }

    public function test_can_get_satuan_kerja_by_kode()
    {
        $satker = SatuanKerja::create([
            'kode' => '9999',
            'nama' => 'Satker By Kode',
            'slug' => (string) Str::uuid(),
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson("/api/master/satuan-kerja/kode/{$satker->kode}");

        $response->assertStatus(200)
            ->assertJsonPath('data.kode', '9999')
            ->assertJsonPath('data.nama', 'Satker By Kode');
    }

    public function test_import_satuan_kerja_uses_excel_import()
    {
        \Maatwebsite\Excel\Facades\Excel::fake();

        $file = \Illuminate\Http\UploadedFile::fake()->create('satker.xlsx');

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/master/satuan-kerja/import', [
                'file' => $file,
            ]);

        // Note: Controller returns success immediately inside transaction in try block
        // But with Fake, the import logic inside ToCollection isn't executed against DB
        // However, the controller structure returns success if Excel::import doesn't throw.
        // The mock will intercept Excel::import and return null/void, so controller proceeds to return success.

        $response->assertStatus(200);

        \Maatwebsite\Excel\Facades\Excel::assertImported('satker.xlsx', function (\App\Imports\SatuanKerjaImport $import) {
            return true;
        });
    }
}
