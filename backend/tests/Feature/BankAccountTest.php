<?php

namespace Tests\Feature;

use App\Models\BankAccount;
use App\Models\Pegawai;
use App\Models\SatuanKerja;
use App\Models\Stakeholder;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;
use Tests\TestCase;

class BankAccountTest extends TestCase
{
    use DatabaseTransactions;

    protected $user;

    protected $pegawai;

    protected function setUp(): void
    {
        parent::setUp();

        $satker = SatuanKerja::create([
            'kode' => (string) rand(1000, 9999),
            'nama' => 'Satker Bank Test',
            'slug' => (string) Str::uuid(),
            'status' => true,
        ]);

        $this->pegawai = Pegawai::create([
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
            'nama' => 'Pegawai Bank Test',
            'jenis_kelamin' => 'L',
            'email_bps' => 'pegawai.bank.'.Str::random(6).'@bps.go.id',
            'nip_baru' => (string) rand(100000000000000000, 999999999999999999),
            'status' => true,
        ]);

        $this->user = User::factory()->create([
            'email' => $this->pegawai->email_bps,
            'satuan_kerja_kode' => $satker->kode,
        ]);
    }

    public function test_can_crud_bank_account()
    {
        $payload = [
            'satuan_kerja_kode' => $this->pegawai->satuan_kerja_kode,
            'tipe_pemilik' => 'Pegawai',
            'nik_nip' => $this->pegawai->nip_baru,
            'no_rekening' => '1234567890',
            'nama_rekening' => 'Pegawai Bank Test',
            'nama_bank' => 'Bank A',
            'status' => true,
        ];

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/master/bank-accounts', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('data.nip_baru', $this->pegawai->nip_baru)
            ->assertJsonPath('data.no_rekening', '1234567890');

        $slug = $response->json('data.slug');

        $this->assertDatabaseHas('bank_accounts', [
            'nip_baru' => $this->pegawai->nip_baru,
            'no_rekening' => '1234567890',
            'nama_bank' => 'Bank A',
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/master/bank-accounts');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/master/bank-accounts/'.$slug);

        $response->assertStatus(200)
            ->assertJsonPath('data.slug', $slug);

        $response = $this->actingAs($this->user, 'sanctum')
            ->putJson('/api/master/bank-accounts/'.$slug, [
                'satuan_kerja_kode' => $this->pegawai->satuan_kerja_kode,
                'tipe_pemilik' => 'Pegawai',
                'nik_nip' => $this->pegawai->nip_baru,
                'no_rekening' => '9999999999',
                'nama_rekening' => 'Pegawai Bank Test',
                'nama_bank' => 'Bank B',
                'status' => false,
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.no_rekening', '9999999999')
            ->assertJsonPath('data.nama_bank', 'Bank B');

        $this->assertDatabaseHas('bank_accounts', [
            'slug' => $slug,
            'no_rekening' => '9999999999',
            'nama_bank' => 'Bank B',
            'status' => false,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->deleteJson('/api/master/bank-accounts/'.$slug);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $this->assertDatabaseMissing('bank_accounts', [
            'slug' => $slug,
        ]);
    }

    public function test_import_bank_accounts_uses_excel_import()
    {
        Excel::fake();

        $file = UploadedFile::fake()->create('bank_accounts.xlsx');

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/master/bank-accounts/import', [
                'file' => $file,
            ]);

        $response->assertStatus(200);

        Excel::assertImported('bank_accounts.xlsx', function (\App\Imports\BankAccountImport $import) {
            return true;
        });
    }

    public function test_export_bank_accounts_returns_file_response()
    {
        BankAccount::create([
            'slug' => (string) Str::uuid(),
            'nip_baru' => $this->pegawai->nip_baru,
            'no_rekening' => '1234567890',
            'nama_rekening' => 'Pegawai Bank Test',
            'nama_bank' => 'Bank A',
            'status' => true,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->get('/api/master/bank-accounts/export');

        $response->assertStatus(200);
    }

    public function test_can_crud_stakeholder_bank_account()
    {
        $stakeholder = Stakeholder::create([
            'slug' => (string) Str::uuid(),
            'nama' => 'Dr. Budi Stakeholder',
            'nip' => null,
            'jenis_kelamin' => 'L',
            'nama_instansi' => 'Bappeda Provinsi Lampung',
            'tingkat_daerah' => 'pemprov',
            'status' => true,
        ]);

        $payload = [
            'satuan_kerja_kode' => $this->pegawai->satuan_kerja_kode,
            'tipe_pemilik' => 'Stakeholder',
            'stakeholder_id' => $stakeholder->id,
            'no_rekening' => '7778889990',
            'nama_rekening' => 'Dr. Budi Stakeholder',
            'nama_bank' => 'Bank Lampung',
            'status' => true,
        ];

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/master/bank-accounts', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('data.tipe_pemilik', 'Stakeholder')
            ->assertJsonPath('data.stakeholder_id', $stakeholder->id);

        $slug = $response->json('data.slug');

        // Cek duplikasi stakeholder ditolak (422)
        $dupResponse = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/master/bank-accounts', $payload);
        $dupResponse->assertStatus(422);

        // Cek filter tipe_pemilik=Stakeholder dan summary.stakeholder
        $indexResponse = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/master/bank-accounts?tipe_pemilik=Stakeholder');
        $indexResponse->assertStatus(200)
            ->assertJsonPath('summary.stakeholder', 1);

        // Update & Delete
        $this->actingAs($this->user, 'sanctum')
            ->putJson('/api/master/bank-accounts/'.$slug, array_merge($payload, ['nama_bank' => 'Bank Mandiri']))
            ->assertStatus(200)
            ->assertJsonPath('data.nama_bank', 'Bank Mandiri');

        $this->actingAs($this->user, 'sanctum')
            ->deleteJson('/api/master/bank-accounts/'.$slug)
            ->assertStatus(200);
    }
}
