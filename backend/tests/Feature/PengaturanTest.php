<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PengaturanTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();

        // Create admin user and authenticate
        $user = User::factory()->create();
        Sanctum::actingAs($user);
    }

    /**
     * Test AplikasiController
     */
    public function test_get_aplikasi_settings()
    {
        $response = $this->getJson('/api/pengaturan/aplikasi');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'data' => [
                    'app_name',
                    'app_long_name',
                    'version',
                ],
            ]);
    }

    public function test_update_aplikasi_settings()
    {
        $data = [
            'app_name' => 'TAPIS Updated',
            'app_long_name' => 'Updated Long Name',
            'version' => '1.0.1',
        ];

        $response = $this->postJson('/api/pengaturan/aplikasi', $data);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.app_name', 'TAPIS Updated');

        $this->assertDatabaseHas('app_settings', ['app_name' => 'TAPIS Updated']);
    }

    /**
     * Test RoleController
     */
    public function test_create_role()
    {
        $data = ['name' => 'test-role'];

        $response = $this->postJson('/api/pengaturan/roles', $data);

        $response->assertStatus(201)
            ->assertJsonPath('data.name', 'test-role');

        $this->assertDatabaseHas('roles', ['name' => 'test-role']);
    }

    public function test_update_role()
    {
        $role = Role::create([
            'name' => 'old-role',
            'guard_name' => 'web',
        ]);

        $data = ['name' => 'new-role'];

        $response = $this->putJson("/api/pengaturan/roles/{$role->id}", $data);

        $response->assertStatus(200)
            ->assertJsonPath('data.name', 'new-role');

        $this->assertDatabaseHas('roles', ['name' => 'new-role']);
    }

    public function test_delete_role()
    {
        $role = Role::create([
            'name' => 'delete-role',
            'guard_name' => 'web',
        ]);

        $response = $this->deleteJson("/api/pengaturan/roles/{$role->id}");

        $response->assertStatus(200);

        $this->assertDatabaseMissing('roles', ['id' => $role->id]);
    }

    /**
     * Test PermissionController
     */
    public function test_create_permission()
    {
        $data = ['name' => 'test-permission'];

        $response = $this->postJson('/api/pengaturan/permissions', $data);

        $response->assertStatus(201)
            ->assertJsonPath('data.name', 'test-permission');

        $this->assertDatabaseHas('permissions', ['name' => 'test-permission']);
    }

    /**
     * Test BackupRestoreController
     */
    public function test_list_backups()
    {
        Storage::fake('local');
        Storage::put('backups/test.sql', 'dummy content');

        $response = $this->getJson('/api/pengaturan/backup');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');

        // Check if data contains test.sql
        $data = $response->json('data');
        $this->assertNotEmpty($data);
        $this->assertEquals('test.sql', $data[0]['filename']);
    }

    public function test_delete_backup()
    {
        Storage::fake('local');
        Storage::put('backups/delete-me.sql', 'dummy content');

        $response = $this->deleteJson('/api/pengaturan/backup/delete-me.sql');

        $response->assertStatus(200);

        Storage::assertMissing('backups/delete-me.sql');
    }
}
