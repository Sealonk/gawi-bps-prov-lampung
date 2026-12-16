<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Spatie\Permission\Models\Role as SpatieRole;
use Tests\TestCase;

class UserRoleTest extends TestCase
{
    use DatabaseTransactions;

    protected $user;

    protected function setUp(): void
    {
        parent::setUp();

        // Ensure role exists using Spatie's model or App model depending on config
        // But since User uses HasRoles trait, we can use assignRole

        // Let's create a role using Spatie's method if possible, or DB directly if needed
        // Assuming 'web' guard
        if (! SpatieRole::where('name', 'test-role')->exists()) {
            SpatieRole::create(['name' => 'test-role', 'guard_name' => 'web']);
        }
        if (! SpatieRole::where('name', 'admin-role')->exists()) {
            SpatieRole::create(['name' => 'admin-role', 'guard_name' => 'web']);
        }

        $this->user = User::factory()->create();
    }

    public function test_can_create_user_with_roles()
    {
        $payload = [
            'username' => 'newuser',
            'email' => 'newuser@bps.go.id',
            'password' => 'password123',
            'status' => true,
            'roles' => ['test-role'],
        ];

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/master/pengguna', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('data.username', 'newuser');

        // Verify role in response
        $data = $response->json('data');
        $this->assertArrayHasKey('role_names', $data);
        $this->assertContains('test-role', $data['role_names']);

        // Verify in database
        $newUser = User::where('username', 'newuser')->first();
        $this->assertTrue($newUser->hasRole('test-role'));
    }

    public function test_can_update_user_roles()
    {
        // Create user with initial role
        $targetUser = User::factory()->create();
        $targetUser->assignRole('test-role');

        $payload = [
            'username' => $targetUser->username,
            'email' => $targetUser->email,
            'status' => true,
            'roles' => ['admin-role'], // Change to admin-role
        ];

        $response = $this->actingAs($this->user, 'sanctum')
            ->putJson("/api/master/pengguna/{$targetUser->slug}", $payload);

        $response->assertStatus(200);

        // Verify role in response
        $data = $response->json('data');
        $this->assertContains('admin-role', $data['role_names']);
        $this->assertNotContains('test-role', $data['role_names']);

        // Verify in database
        $targetUser->refresh();
        $this->assertTrue($targetUser->hasRole('admin-role'));
        $this->assertFalse($targetUser->hasRole('test-role'));
    }

    public function test_user_response_includes_role_names()
    {
        // Assign roles
        $this->user->assignRole(['test-role', 'admin-role']);

        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson("/api/master/pengguna/{$this->user->slug}");

        $response->assertStatus(200);

        // Debug output if needed
        // dump($response->json());

        // Order might differ but let's check structure
        // Since we are checking role_names, it should be in data object
        $data = $response->json('data');

        $this->assertArrayHasKey('role_names', $data);
        $this->assertContains('test-role', $data['role_names']);
        $this->assertContains('admin-role', $data['role_names']);

        // Check index
        $responseIndex = $this->actingAs($this->user, 'sanctum')
            ->getJson("/api/master/pengguna?search={$this->user->username}");

        $responseIndex->assertStatus(200);
        $dataIndex = $responseIndex->json('data.data.0') ?? $responseIndex->json('data.0');
        $this->assertContains('test-role', $dataIndex['role_names']);
    }

    public function test_can_bulk_assign_remove_and_replace_roles()
    {
        SpatieRole::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
        SpatieRole::firstOrCreate(['name' => 'aktivitas-operator', 'guard_name' => 'web']);

        $this->user->assignRole('superadmin');

        $targetA = User::factory()->create();
        $targetB = User::factory()->create();
        $targetA->assignRole('test-role');

        // 1. Mode add: menambah role tanpa menghapus role lama
        $addResponse = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/master/pengguna/bulk-roles', [
                'user_ids' => [$targetA->id, $targetB->id],
                'roles' => ['aktivitas-operator'],
                'mode' => 'add',
            ]);

        $addResponse->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.affected', 2);

        $targetA->refresh();
        $targetB->refresh();
        $this->assertTrue($targetA->hasRole('test-role'));
        $this->assertTrue($targetA->hasRole('aktivitas-operator'));
        $this->assertTrue($targetB->hasRole('aktivitas-operator'));

        // 2. Mode remove: mencabut role tertentu
        $removeResponse = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/master/pengguna/bulk-roles', [
                'user_ids' => [$targetA->id],
                'roles' => ['test-role'],
                'mode' => 'remove',
            ]);

        $removeResponse->assertStatus(200)
            ->assertJsonPath('data.affected', 1);

        $targetA->refresh();
        $this->assertFalse($targetA->hasRole('test-role'));
        $this->assertTrue($targetA->hasRole('aktivitas-operator'));

        // 3. Mode replace: mengganti seluruh role
        $replaceResponse = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/master/pengguna/bulk-roles', [
                'user_ids' => [$targetB->id],
                'roles' => ['admin-role'],
                'mode' => 'replace',
            ]);

        $replaceResponse->assertStatus(200)
            ->assertJsonPath('data.affected', 1);

        $targetB->refresh();
        $this->assertTrue($targetB->hasRole('admin-role'));
        $this->assertFalse($targetB->hasRole('aktivitas-operator'));
    }

    public function test_aktivitas_roles_seeded_in_database()
    {
        foreach (['aktivitas-superadmin', 'aktivitas-admin', 'aktivitas-kepala', 'aktivitas-operator'] as $roleName) {
            $this->assertDatabaseHas('roles', [
                'name' => $roleName,
                'guard_name' => 'web',
            ]);
        }
    }
}
