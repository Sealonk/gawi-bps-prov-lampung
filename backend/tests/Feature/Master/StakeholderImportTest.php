<?php

namespace Tests\Feature\Master;

use App\Models\Stakeholder;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class StakeholderImportTest extends TestCase
{
    use DatabaseTransactions;

    private function createUserWithRole(string $roleName, array $attrs = []): User
    {
        $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
        $user = User::factory()->create($attrs);
        $user->assignRole($role);

        return $user;
    }

    public function test_can_import_and_update_stakeholders_from_template_csv(): void
    {
        $user = $this->createUserWithRole('perjadin-operator-keuangan', ['email' => 'import-tester@bps.go.id']);
        Sanctum::actingAs($user);

        Stakeholder::create([
            'nama' => 'Budi Lama',
            'nip' => '197805122005011999',
            'nama_instansi' => 'Dinas Lama',
            'tingkat_daerah' => 'pemprov',
            'status' => true,
        ]);

        $csv = implode("\n", [
            'Nama Lengkap,Nama dengan Gelar,NIP,Jenis Kelamin (L/P),Nama Instansi,Tingkat Daerah,Jabatan,Golongan / Pangkat,Nomor HP / WhatsApp,Email,Status (Aktif/Tidak Aktif),Keterangan',
            'Budi Santoso,"Dr. Budi Santoso, M.Si.",197805122005011999,L,Dinas Kominfotik Provinsi Lampung,Pemprov Lampung,Kepala Dinas,IV/c,081234567890,budi@lampungprov.go.id,Aktif,Diperbarui via import',
            'Siti Rahma,"Siti Rahma, S.E.",198501012010012888,P,Bappeda Kota Bandar Lampung,Pemkab / Pemkot,Kabid Perencanaan,IV/a,081298765432,siti@bandarlampungkota.go.id,Tidak Aktif,Data baru',
        ]);

        $file = UploadedFile::fake()->createWithContent('template_stakeholder.csv', $csv);

        $response = $this->post('/api/master/stakeholder/import', [
            'file' => $file,
        ]);

        $response->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.imported', 2)
            ->assertJsonPath('data.created', 1)
            ->assertJsonPath('data.updated', 1);

        $this->assertDatabaseHas('stakeholders', [
            'nip' => '197805122005011999',
            'nama' => 'Budi Santoso',
            'nama_instansi' => 'Dinas Kominfotik Provinsi Lampung',
            'tingkat_daerah' => 'pemprov',
            'status' => 1,
        ]);

        $this->assertDatabaseHas('stakeholders', [
            'nip' => '198501012010012888',
            'nama' => 'Siti Rahma',
            'jenis_kelamin' => 'P',
            'tingkat_daerah' => 'pemkab_pemkot',
            'status' => 0,
            'created_by' => 'import-tester@bps.go.id',
        ]);
    }

    public function test_import_rolls_back_atomically_when_validation_fails(): void
    {
        $user = $this->createUserWithRole('admin');
        Sanctum::actingAs($user);

        $csv = implode("\n", [
            'Nama Lengkap,Nama Instansi,Email',
            'Valid Row,Dinas Valid,valid@example.com',
            'Invalid Row,,bukan-email',
        ]);

        $file = UploadedFile::fake()->createWithContent('invalid_stakeholder.csv', $csv);

        $response = $this->post('/api/master/stakeholder/import', [
            'file' => $file,
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('status', 'error');

        $this->assertDatabaseMissing('stakeholders', [
            'nama' => 'Valid Row',
            'nama_instansi' => 'Dinas Valid',
        ]);
    }

    public function test_regular_operator_cannot_import_stakeholders(): void
    {
        $user = $this->createUserWithRole('perjadin-operator');
        Sanctum::actingAs($user);

        $file = UploadedFile::fake()->createWithContent(
            'template.csv',
            "Nama Lengkap,Nama Instansi\nBudi,Dinas A"
        );

        $this->post('/api/master/stakeholder/import', ['file' => $file])
            ->assertStatus(403);
    }
}
