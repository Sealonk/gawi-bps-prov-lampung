<?php

namespace Tests\Feature;

use App\Models\Diskusi;
use App\Models\Panduan;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class DokumentasiTest extends TestCase
{
    use DatabaseTransactions;

    protected $user;

    protected function setUp(): void
    {
        parent::setUp();
        // Create user with necessary fields to avoid SQL errors
        $this->user = User::create([
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => bcrypt('password'),
            'username' => 'testuser',
            'slug' => Str::slug('Test User'),
        ]);

        // Acting as this user for all requests
        $this->actingAs($this->user);
    }

    /** @test */
    public function test_it_cannot_create_diskusi_if_unauthenticated()
    {
        // Logout the user for this specific test
        auth()->logout();

        // To clear it:
        $this->app['auth']->forgetGuards();

        $response = $this->postJson('/api/dokumentasi/diskusi', [
            'judul' => 'Diskusi Baru',
            'konten' => 'Isi diskusi baru',
        ]);

        $response->assertStatus(401);
    }

    /**
     * A basic test example.
     */
    public function test_basic_example(): void
    {
        $this->assertTrue(true);
    }

    public function test_it_can_create_panduan()
    {
        Storage::fake('public');
        $file = UploadedFile::fake()->create('document.pdf', 100);

        $response = $this->postJson('/api/dokumentasi/panduan', [
            'kategori' => 'umum',
            'judul' => 'Panduan Test',
            'konten' => 'Isi panduan test',
            'file' => $file,
            'is_active' => true,
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'judul' => 'Panduan Test',
                    'kategori' => 'umum',
                ],
            ]);

        $this->assertDatabaseHas('panduans', [
            'judul' => 'Panduan Test',
            'kategori' => 'umum',
        ]);
    }

    public function test_it_can_download_panduan()
    {
        Storage::fake('public');
        // Use a more realistic filename
        $file = UploadedFile::fake()->create('laporan.xlsx', 100);
        $filename = time().'_laporan.xlsx';
        $path = $file->storeAs('panduan', $filename, 'public');

        $panduan = Panduan::create([
            'slug' => Str::uuid(),
            'user_email' => $this->user->email,
            'kategori' => 'umum',
            'judul' => 'Panduan Download',
            'konten' => 'Konten download',
            'file_path' => $path,
            'is_active' => true,
        ]);

        $response = $this->getJson("/api/dokumentasi/panduan/{$panduan->slug}/download");

        $response->assertStatus(200);
        // Expect original filename without timestamp prefix
        $response->assertHeader('content-disposition', 'attachment; filename=laporan.xlsx');
    }

    public function test_it_can_view_panduan()
    {
        Storage::fake('public');
        $file = UploadedFile::fake()->create('document.pdf', 100);
        $filename = time().'_document.pdf';
        $path = $file->storeAs('panduan', $filename, 'public');

        $panduan = Panduan::create([
            'slug' => Str::uuid(),
            'user_email' => $this->user->email,
            'kategori' => 'umum',
            'judul' => 'Panduan View',
            'konten' => 'Konten view',
            'file_path' => $path,
            'is_active' => true,
        ]);

        $response = $this->getJson("/api/dokumentasi/panduan/{$panduan->slug}/view");

        $response->assertStatus(200);
        $response->assertHeader('content-disposition', 'inline; filename=document.pdf');
    }

    public function test_it_cleans_trailing_underscore_in_extension_when_download_panduan()
    {
        Storage::fake('public');
        $file = UploadedFile::fake()->create('Contoh.pdf_', 100);
        $filename = time().'_Contoh.pdf_';
        $path = $file->storeAs('panduan', $filename, 'public');

        $panduan = Panduan::create([
            'slug' => Str::uuid(),
            'user_email' => $this->user->email,
            'kategori' => 'umum',
            'judul' => 'Panduan Download',
            'konten' => 'Konten download',
            'file_path' => $path,
            'is_active' => true,
        ]);

        $response = $this->getJson("/api/dokumentasi/panduan/{$panduan->slug}/download");

        $response->assertStatus(200);
        $response->assertHeader('content-disposition', 'attachment; filename=Contoh.pdf');
    }

    public function test_it_can_list_panduan()
    {
        Panduan::create([
            'slug' => Str::uuid(),
            'user_email' => $this->user->email,
            'kategori' => 'umum',
            'judul' => 'Panduan 1',
            'konten' => 'Konten 1',
            'is_active' => true,
        ]);

        $response = $this->getJson('/api/dokumentasi/panduan');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'data' => [
                    'data' => [
                        '*' => ['id', 'judul', 'kategori', 'user'],
                    ],
                ],
            ]);
    }

    public function test_it_can_create_diskusi()
    {
        $response = $this->postJson('/api/dokumentasi/diskusi', [
            'judul' => 'Diskusi Baru',
            'konten' => 'Isi diskusi baru',
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'judul' => 'Diskusi Baru',
                    'konten' => 'Isi diskusi baru',
                ],
            ]);
    }

    public function test_it_can_reply_to_diskusi()
    {
        $parent = Diskusi::create([
            'user_email' => $this->user->email,
            'judul' => 'Parent Diskusi',
            'konten' => 'Konten parent',
            'likes_count' => 0,
            'dislikes_count' => 0,
        ]);

        $response = $this->postJson('/api/dokumentasi/diskusi', [
            'konten' => 'Ini balasan',
            'parent_id' => $parent->id,
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'status' => 'success',
                'message' => 'Reply posted successfully',
            ]);

        $this->assertDatabaseHas('diskusis', [
            'konten' => 'Ini balasan',
            'parent_id' => $parent->id,
        ]);
    }

    public function test_it_can_reply_to_diskusi_via_custom_route()
    {
        $parent = Diskusi::create([
            'user_email' => $this->user->email,
            'judul' => 'Parent Diskusi',
            'konten' => 'Konten parent',
            'likes_count' => 0,
            'dislikes_count' => 0,
        ]);

        $response = $this->postJson("/api/dokumentasi/diskusi/{$parent->id}/reply", [
            'konten' => 'Ini balasan via custom route',
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'status' => 'success',
                'message' => 'Reply posted successfully',
            ]);

        $this->assertDatabaseHas('diskusis', [
            'konten' => 'Ini balasan via custom route',
            'parent_id' => $parent->id,
        ]);
    }

    public function test_it_can_vote_diskusi_via_custom_route()
    {
        $diskusi = Diskusi::create([
            'user_email' => $this->user->email,
            'judul' => 'Diskusi Vote',
            'konten' => 'Konten vote',
            'likes_count' => 0,
            'dislikes_count' => 0,
        ]);

        // First like via custom route
        $response = $this->postJson("/api/dokumentasi/diskusi/{$diskusi->id}/vote", [
            'vote_type' => 'like',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'message' => 'Vote added',
            ]);

        $this->assertDatabaseHas('diskusi_votes', [
            'user_email' => $this->user->email,
            'discussion_id' => $diskusi->id,
            'vote_type' => 'like',
        ]);
    }
}
