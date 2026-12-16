<?php

namespace Tests\Feature;

use App\Models\Pegawai;
use App\Models\SatuanKerja;
use App\Models\TimKerja;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class LoginTest extends TestCase
{
    use DatabaseTransactions;

    public function test_login_success()
    {
        $user = User::factory()->create([
            'email' => 'test@example.com',
            'password' => Hash::make('password'),
            'status' => true,
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'test@example.com',
            'password' => 'password',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure(['access_token']);
    }

    public function test_login_failed_user_not_found()
    {
        $response = $this->postJson('/api/auth/login', [
            'email' => 'notfound@example.com',
            'password' => 'password',
        ]);

        $response->assertStatus(404)
            ->assertJsonPath('status', 'error')
            ->assertJsonPath('message', 'Akun tidak ditemukan. Silakan periksa kembali email Anda.');
    }

    public function test_login_failed_wrong_password()
    {
        $user = User::factory()->create([
            'email' => 'wrongpass@example.com',
            'password' => Hash::make('password'),
            'status' => true,
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'wrongpass@example.com',
            'password' => 'wrong',
        ]);

        $response->assertStatus(401)
            ->assertJsonPath('status', 'error')
            ->assertJsonPath('message', 'Password yang Anda masukkan salah.');
    }

    public function test_login_failed_inactive_user()
    {
        $user = User::factory()->create([
            'email' => 'inactive@example.com',
            'password' => Hash::make('password'),
            'status' => false,
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'inactive@example.com',
            'password' => 'password',
        ]);

        $response->assertStatus(403)
            ->assertJsonPath('status', 'error')
            ->assertJsonPath('message', 'Akun Anda saat ini tidak aktif. Silakan hubungi administrator.');
    }

    public function test_login_validation_error()
    {
        $response = $this->postJson('/api/auth/login', [
            'email' => 'not-an-email',
            'password' => '',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('status', 'error');
    }

    public function test_login_with_circular_pegawai_tim_kerja_does_not_infinite_recurse()
    {
        $satker = SatuanKerja::firstOrCreate(
            ['kode' => '1800'],
            ['nama' => 'BPS Provinsi Lampung', 'slug' => (string) Str::uuid()]
        );

        $tim = TimKerja::create([
            'kode' => 'TIM-RECUR-01',
            'nama' => 'Tim Uji Rekursi',
            'tahun' => '2026',
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
        ]);

        $pegawai = Pegawai::create([
            'nama' => 'Ketua Tim Rekursi',
            'nip_baru' => '199001012020121888',
            'email_bps' => 'ketua.rekursi@bps.go.id',
            'jenis_kelamin' => 'L',
            'satuan_kerja_kode' => $satker->kode,
            'tim_kerja_kode' => $tim->kode,
            'status' => true,
            'slug' => (string) Str::uuid(),
        ]);

        // Referensi melingkar: pegawai -> timKerja -> ketuaPegawai (pegawai yg sama)
        $tim->update(['ketua_nip_baru' => $pegawai->nip_baru]);

        User::factory()->create([
            'email' => $pegawai->email_bps,
            'password' => Hash::make('password'),
            'satuan_kerja_kode' => $satker->kode,
            'status' => true,
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => $pegawai->email_bps,
            'password' => 'password',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('user.pegawai.tim_kerja_id', $tim->id);
    }
}
