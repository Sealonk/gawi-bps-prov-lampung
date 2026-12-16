<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;
use ZipArchive;

class BackupZipTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        $user = User::factory()->create();
        Sanctum::actingAs($user);
    }

    public function test_create_zip_backup_and_restore()
    {
        // 1. Create backup
        $response = $this->postJson('/api/pengaturan/backup');
        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $filename = $response->json('data.filename');
        $this->assertNotEmpty($filename);
        $this->assertStringEndsWith('.zip', $filename);

        // 2. Verify file exists in server storage
        $fullPath = Storage::disk('local')->path('backups/' . $filename);
        $this->assertFileExists($fullPath);

        // 3. Verify ZIP contains multiple JSON files and manifest.json
        $zip = new ZipArchive();
        $this->assertTrue($zip->open($fullPath));
        $this->assertNotFalse($zip->getFromName('manifest.json'));
        $this->assertNotFalse($zip->getFromName('users.json'));
        $zip->close();

        // 4. Test list backups
        $listRes = $this->getJson('/api/pengaturan/backup');
        $listRes->assertStatus(200);
        $filenames = collect($listRes->json('data'))->pluck('filename');
        $this->assertTrue($filenames->contains($filename));

        // 5. Test restore from this zip
        $restoreRes = $this->postJson('/api/pengaturan/backup/restore', [
            'filename' => $filename,
        ]);
        $restoreRes->assertStatus(200)
            ->assertJsonPath('status', 'success');

        // Clean up created file
        if (file_exists($fullPath)) {
            unlink($fullPath);
        }
    }
}
