<?php

namespace Tests\Feature\Bmn;

use App\Models\BmnBarang;
use App\Models\BmnRekanan;
use App\Models\BmnRuangan;
use App\Models\Pegawai;
use App\Models\SatuanKerja;
use App\Models\User;
use App\Support\Bmn\BmnReferensi;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\LazyLoadingViolationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

/** Data dasar dan alat bantu test BMN. Barang dibuat langsung agar tiap test fokus ke alurnya. */
abstract class BmnTestCase extends TestCase
{
    use RefreshDatabase;

    /** Satker kabupaten, sehingga pembatasan antar satker ikut teruji. */
    protected const SATKER = '1871';

    protected const SATKER_LAIN = '1872';

    private int $urut = 0;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        // Query N+1 pada model BMN langsung menggagalkan test
        Model::preventLazyLoading();
        Model::handleLazyLoadingViolationUsing(function (Model $model, string $relasi) {
            if (str_starts_with(class_basename($model), 'Bmn')) {
                throw new LazyLoadingViolationException($model, $relasi);
            }
        });
        config(['services.uploader.enabled' => false]);

        foreach (['1800' => 'BPS Provinsi', self::SATKER => 'BPS Satker A', self::SATKER_LAIN => 'BPS Satker B'] as $kode => $nama) {
            SatuanKerja::firstOrCreate(['kode' => $kode], ['nama' => $nama, 'slug' => Str::uuid(), 'status' => true]);
        }
    }

    protected function tearDown(): void
    {
        Model::preventLazyLoading(false);
        parent::tearDown();
    }

    protected function pengguna(?string $role = null, ?string $satker = self::SATKER, ?string $nama = null): User
    {
        $no = ++$this->urut;
        $email = "pengguna{$no}@contoh.test";
        if ($satker) {
            Pegawai::create([
                'slug' => Str::uuid(),
                'nama' => $nama ?? "Pegawai {$no}",
                'jenis_kelamin' => 'P',
                'nip_baru' => str_pad((string) $no, 18, '0', STR_PAD_LEFT),
                'email_bps' => $email,
                'satuan_kerja_kode' => $satker,
            ]);
        }
        $user = User::factory()->create(['username' => "pengguna{$no}", 'email' => $email, 'satuan_kerja_kode' => $satker]);
        if ($role) {
            $user->assignRole(Role::findOrCreate($role, 'web'));
        }

        return $user->fresh();
    }

    protected function admin(string $satker = self::SATKER): User
    {
        return $this->pengguna('bmn-admin', $satker);
    }

    protected function adminTi(string $satker = self::SATKER): User
    {
        return $this->pengguna('bmn-operator-ti', $satker);
    }

    protected function barang(array $isi = []): BmnBarang
    {
        $no = ++$this->urut;

        return BmnBarang::create([
            'qr_token' => 'BMN-'.str_pad((string) $no, 10, 'A', STR_PAD_LEFT),
            'kategori' => 'tik',
            'jenis_bmn' => 'Laptop',
            'satuan_kerja_kode' => self::SATKER,
            'kode_barang' => '3100102002',
            'nup' => (string) $no,
            'nama_barang' => "Laptop {$no}",
            'kondisi' => BmnReferensi::BAIK,
            'status_penggunaan' => BmnReferensi::TERSEDIA,
            ...$isi,
        ])->fresh();
    }

    protected function ruangan(string $nama = 'Ruang Umum', array $isi = []): BmnRuangan
    {
        return BmnRuangan::create([
            'satuan_kerja_kode' => self::SATKER,
            'kode' => 'R'.(++$this->urut),
            'nama' => $nama,
            'lantai' => '1',
            ...$isi,
        ])->fresh();
    }

    protected function rekanan(string $nama = 'CV Servis'): BmnRekanan
    {
        return BmnRekanan::create(['satuan_kerja_kode' => self::SATKER, 'nama' => $nama, 'aktif' => true]);
    }

    /** Mengunggah berkas atas nama pengguna dan mengembalikan ID-nya. */
    protected function unggah(User $user, string $jenis = 'foto'): string
    {
        $file = $jenis === 'pdf'
            ? UploadedFile::fake()->createWithContent('dokumen.pdf', "%PDF-1.4\n%contoh\n")
            : UploadedFile::fake()->image('foto.jpg', 40, 40);

        return $this->sebagai($user)->post('/api/bmn/berkas', ['file' => $file], ['Accept' => 'application/json'])
            ->assertCreated()->json('data.id');
    }

    protected function sebagai(User $user): static
    {
        return $this->actingAs($user->fresh(), 'sanctum');
    }

    /** Mengajukan perbaikan sampai terkirim; mengembalikan ID tiket. */
    protected function ajukanPerbaikan(User $pemohon, BmnBarang $barang): int
    {
        return $this->ajukan($pemohon, [
            'jenis_pengajuan' => 'pemeliharaan',
            'daftar_barang_ids' => [$barang->id],
            'keperluan' => 'Layar berkedip',
            'foto_barang_id' => $this->unggah($pemohon),
            'foto_nup_id' => $this->unggah($pemohon),
        ]);
    }

    protected function ajukan(User $pemohon, array $form): int
    {
        return $this->sebagai($pemohon)->postJson('/api/bmn/pengajuans/kirim', ['keperluan' => 'Keperluan kantor', ...$form])
            ->assertOk()->json('data.id');
    }

    protected function aksi(User $petugas, int $id, string $aksi, array $isi = []): TestResponse
    {
        return $this->sebagai($petugas)->postJson("/api/bmn/tindak-lanjut/{$id}/{$aksi}", $isi);
    }
}
