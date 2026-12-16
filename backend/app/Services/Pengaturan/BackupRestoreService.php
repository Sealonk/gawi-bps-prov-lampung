<?php

namespace App\Services\Pengaturan;

use Carbon\Carbon;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\Process\Exception\ProcessFailedException;
use Symfony\Component\Process\Process;

/**
 * Service BackupRestoreService
 * Menangani logika pembuatan berkas dump MySQL, restorasi, unduhan, dan manajemen berkas cadangan.
 */
class BackupRestoreService
{
    private string $backupDisk = 'local';

    private string $backupPath = 'backups';

    /**
     * Mengambil semua berkas cadangan terurut modifikasi terbaru.
     */
    public function getAllBackups(): array
    {
        $disk = Storage::disk($this->backupDisk);
        $backups = [];

        foreach ($disk->files($this->backupPath) as $file) {
            if (pathinfo($file, PATHINFO_EXTENSION) !== 'sql') {
                continue;
            }
            $basename = basename($file);
            $type = str_starts_with($basename, 'backup-structure-') ? 'structure' : 'database';

            if (preg_match('/^backup-(structure|database)-(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})-(\d{2})\.sql$/', $basename, $m)) {
                $lastModified = "{$m[2]}-{$m[3]}-{$m[4]} {$m[5]}:{$m[6]}:{$m[7]}";
            } else {
                $lastModified = Carbon::createFromTimestamp($disk->lastModified($file))->toDateTimeString();
            }

            $backups[] = [
                'filename' => $basename,
                'size' => $disk->size($file),
                'last_modified' => $lastModified,
                'path' => $file,
                'type' => $type,
            ];
        }

        usort($backups, fn ($a, $b) => $b['last_modified'] <=> $a['last_modified']);

        return $backups;
    }

    /**
     * Mengambil daftar berkas cadangan dengan paginasi.
     */
    public function getPaginatedBackups(int $page = 1, int $perPage = 10, string $url = '', array $query = []): LengthAwarePaginator
    {
        $backups = $this->getAllBackups();
        $items = array_slice($backups, ($page - 1) * $perPage, $perPage);

        return new LengthAwarePaginator($items, count($backups), $perPage, $page, ['path' => $url, 'query' => $query]);
    }

    /**
     * Membuat dump database baru (database penuh atau struktur saja).
     */
    public function createBackup(string $type = 'database'): array
    {
        $filename = 'backup-'.$type.'-'.Carbon::now()->format('Y-m-d-H-i-s').'.sql';
        $path = storage_path('app/'.$this->backupPath);
        if (! file_exists($path)) {
            mkdir($path, 0755, true);
        }

        $extraArgs = $type === 'structure' ? ['--no-data'] : [];
        $command = $this->buildMysqlCommand('mysqldump', $extraArgs, false);
        $disk = Storage::disk($this->backupDisk);
        $relativeFile = $this->backupPath.'/'.$filename;

        try {
            $process = new Process($command);
            $process->setTimeout(300);
            $process->run();

            if (! $process->isSuccessful()) {
                throw new ProcessFailedException($process);
            }

            $sql = $process->getOutput();
            if ($type === 'structure') {
                $sql .= $this->generateSuperAdminSeedSql();
            }

            $disk->put($relativeFile, $sql);

            return [
                'filename' => $filename,
                'size' => $disk->size($relativeFile),
                'type' => $type,
            ];
        } catch (\Exception $e) {
            if ($disk->exists($relativeFile)) {
                $disk->delete($relativeFile);
            }
            throw $e;
        }
    }

    /**
     * Melakukan restorasi database dari berkas dump SQL.
     */
    public function restoreBackup(string $filename): void
    {
        $relativePath = $this->resolveExistingBackupPath($filename, 'Backup file not found');
        $filePath = storage_path('app/'.$relativePath);

        $process = new Process($this->buildMysqlCommand('mysql', [], true));
        $process->setTimeout(300);
        $process->setInput(fopen($filePath, 'r'));
        $process->run();

        if (! $process->isSuccessful()) {
            throw new ProcessFailedException($process);
        }
    }

    /**
     * Unduh berkas cadangan SQL.
     */
    public function downloadBackup(string $filename)
    {
        $relativePath = $this->resolveExistingBackupPath($filename, 'File not found');

        return Storage::disk($this->backupDisk)->download($relativePath);
    }

    /**
     * Hapus berkas cadangan SQL.
     */
    public function deleteBackup(string $filename): void
    {
        $relativePath = $this->resolveExistingBackupPath($filename, 'File not found');
        Storage::disk($this->backupDisk)->delete($relativePath);
    }

    private function resolveExistingBackupPath(string $filename, string $notFoundMessage): string
    {
        $relativePath = $this->backupPath.'/'.basename($filename);
        if (! Storage::disk($this->backupDisk)->exists($relativePath)) {
            throw new \InvalidArgumentException($notFoundMessage);
        }

        return $relativePath;
    }

    /**
     * Bangun perintah CLI mysqldump atau mysql restore (lokal maupun Docker).
     */
    private function buildMysqlCommand(string $binary, array $extraArgs = [], bool $interactiveDocker = false): array
    {
        $useDocker = env('DB_DUMP_USE_DOCKER', false);
        $dockerContainer = env('DB_DUMP_DOCKER_CONTAINER', 'mysql');

        $prefix = $useDocker
            ? ($interactiveDocker ? ['docker', 'exec', '-i', $dockerContainer, $binary] : ['docker', 'exec', $dockerContainer, $binary])
            : [$binary];

        $args = [
            '--host='.config('database.connections.mysql.host'),
            '--port='.config('database.connections.mysql.port'),
            '--user='.config('database.connections.mysql.username'),
        ];

        $password = config('database.connections.mysql.password');
        if (! empty($password)) {
            $args[] = '--password='.$password;
        }

        return array_merge($prefix, $args, $extraArgs, [config('database.connections.mysql.database')]);
    }

    /**
     * Membuat SQL tambahan untuk akun superadmin pada backup tipe structure.
     */
    private function generateSuperAdminSeedSql(): string
    {
        $superEmail = config('app.superadmin_email', 'superadmin@example.com');
        $hashed = Hash::make(config('app.superadmin_pass', 'password'));
        $slug = (string) Str::uuid();
        $now = Carbon::now()->format('Y-m-d H:i:s');

        $sql = "\n\n-- Insert superadmin user\n";
        $sql .= 'INSERT INTO `users` (`satuan_kerja_kode`, `slug`, `username`, `email`, `password`, `status`, `remember_token`, `created_at`, `updated_at`) VALUES ';
        $sql .= "(NULL, '".addslashes($slug)."', 'superadmin', '".addslashes($superEmail)."', '".addslashes($hashed)."', 1, NULL, '".$now."', '".$now."');\n";

        $roles = array_filter(array_map('trim', explode(',', config('app.superadmin_roles', 'general-superadmin,perjadin-superadmin,zoom-superadmin'))));
        $sql .= "\n-- Insert superadmin roles\n";
        foreach ($roles as $role) {
            $sql .= "INSERT INTO `roles` (`name`, `guard_name`, `created_at`, `updated_at`) VALUES ('".addslashes($role)."', 'web', '".$now."', '".$now."');\n";
        }

        $sql .= "\n-- Map roles to superadmin user\n";
        foreach ($roles as $role) {
            $sql .= 'INSERT INTO `model_has_roles` (`role_id`, `model_type`, `model_id`) ';
            $sql .= "SELECT r.id, 'App\\\\Models\\\\User', u.id FROM `roles` r ";
            $sql .= "CROSS JOIN (SELECT id FROM `users` WHERE `email`='".addslashes($superEmail)."' LIMIT 1) u ";
            $sql .= "WHERE r.`name`='".addslashes($role)."' AND r.`guard_name`='web';\n";
        }

        return $sql;
    }
}
