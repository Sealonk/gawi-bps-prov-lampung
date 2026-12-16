<?php

namespace App\Http\Controllers\Pengaturan;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use ZipArchive;

class BackupRestoreController extends Controller
{
    private string $backupDisk = 'local';
    private string $backupPath = 'backups';
    private string $uploaderBackupFitur = 'pengaturan/backup';
    private const MAX_ZIP_SIZE_KB = 32768; // 32 MB

    /**
     * Menentukan kode satuan kerja untuk folder penyimpanan backup di API Uploader.
     */
    private function resolveBackupSatker(?Request $request = null): string
    {
        $user = $request?->user() ?? auth()->user();
        $kode = trim((string) ($user?->satuan_kerja_kode ?: $user?->pegawai?->satuan_kerja_kode ?: ''));

        return $kode !== '' ? $kode : '0000';
    }

    /**
     * Mencari path relatif arsip backup pada microservice uploader berdasarkan nama file.
     */
    private function findRemoteBackupPath(\App\Services\UploaderStorageService $uploader, string $filename): ?string
    {
        if (! $uploader->isEnabled()) {
            return null;
        }

        foreach ($uploader->listFiles($this->uploaderBackupFitur) as $item) {
            if (($item['filename'] ?? '') === $filename && ! empty($item['path'])) {
                return (string) $item['path'];
            }
        }

        return null;
    }

    /**
     * Daftar tabel sistem/framework yang tidak perlu dimasukkan ke dalam backup data aplikasi.
     */
    private array $excludedTables = [
        'cache',
        'cache_locks',
        'failed_jobs',
        'job_batches',
        'jobs',
        'password_reset_tokens',
        'personal_access_tokens',
        'sessions',
    ];

    /**
     * Tampilkan daftar file backup yang tersimpan di server.
     */
    public function index(Request $request)
    {
        $storage = Storage::disk($this->backupDisk);
        if (! $storage->exists($this->backupPath)) {
            $storage->makeDirectory($this->backupPath);
        }

        $files = $storage->files($this->backupPath);
        $backups = [];

        foreach ($files as $file) {
            $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
            if ($ext !== 'zip' && $ext !== 'sql') {
                continue;
            }

            $basename = basename($file);
            $fullPath = $storage->path($file);
            if (! file_exists($fullPath) && file_exists(storage_path('app/' . $file))) {
                $fullPath = storage_path('app/' . $file);
            }
            $size = $storage->size($file);
            $lastModified = Carbon::createFromTimestamp($storage->lastModified($file))->format('Y-m-d H:i:s');

            $meta = null;
            $type = ($ext === 'zip') ? 'zip' : 'sql';

            // Jika file zip, coba baca manifest.json langsung dari archive
            if ($ext === 'zip' && class_exists('ZipArchive') && file_exists($fullPath)) {
                $zip = new ZipArchive();
                if ($zip->open($fullPath) === true) {
                    $manifestJson = $zip->getFromName('manifest.json');
                    if ($manifestJson) {
                        $meta = json_decode($manifestJson, true);
                        if (! empty($meta['created_at'])) {
                            $lastModified = $meta['created_at'];
                        }
                    }
                    $zip->close();
                }
            }

            $backups[] = [
                'filename'            => $basename,
                'size'                => $size,
                'last_modified'       => $lastModified,
                'created_at'          => $lastModified,
                'path'                => $file,
                'type'                => $type,
                'total_tables'        => $meta['total_tables'] ?? null,
                'total_records'       => $meta['total_records'] ?? null,
                'total_storage_files' => $meta['total_storage_files'] ?? null,
                'total_storage_size'  => $meta['total_storage_size'] ?? null,
                'status'              => 'success',
                'storage_source'      => 'local',
            ];
        }

        // Gabungkan arsip backup yang tersimpan di microservice GAWI File Uploader
        $uploader = app(\App\Services\UploaderStorageService::class);
        if ($uploader->isEnabled()) {
            $existingNames = array_flip(array_column($backups, 'filename'));
            foreach ($uploader->listFiles($this->uploaderBackupFitur) as $remote) {
                $rName = (string) ($remote['filename'] ?? '');
                if ($rName === '' || isset($existingNames[$rName])) {
                    continue;
                }
                $rExt = strtolower(pathinfo($rName, PATHINFO_EXTENSION));
                if ($rExt !== 'zip' && $rExt !== 'sql') {
                    continue;
                }
                $rManifest = is_array($remote['manifest'] ?? null) ? $remote['manifest'] : null;
                $rModified = ! empty($rManifest['created_at'])
                    ? (string) $rManifest['created_at']
                    : (! empty($remote['modified_at'])
                        ? Carbon::parse($remote['modified_at'])->timezone(config('app.timezone', 'Asia/Jakarta'))->format('Y-m-d H:i:s')
                        : Carbon::now()->format('Y-m-d H:i:s'));

                $backups[] = [
                    'filename'            => $rName,
                    'size'                => (int) ($remote['size_bytes'] ?? 0),
                    'last_modified'       => $rModified,
                    'created_at'          => $rModified,
                    'path'                => (string) ($remote['path'] ?? ''),
                    'type'                => $rExt,
                    'total_tables'        => $rManifest['total_tables'] ?? null,
                    'total_records'       => $rManifest['total_records'] ?? null,
                    'total_storage_files' => $rManifest['total_storage_files'] ?? null,
                    'total_storage_size'  => $rManifest['total_storage_size'] ?? null,
                    'status'              => 'success',
                    'storage_source'      => 'uploader',
                ];
                $existingNames[$rName] = true;
            }
        }

        // Urutkan berdasarkan waktu terakhir diubah (terbaru di atas)
        usort($backups, function ($a, $b) {
            return strcmp($b['last_modified'], $a['last_modified']);
        });

        // Filter pencarian jika ada
        if ($request->filled('search')) {
            $search = strtolower($request->query('search'));
            $backups = array_values(array_filter($backups, function ($item) use ($search) {
                return str_contains(strtolower($item['filename']), $search);
            }));
        }

        // Pagination
        $perPage = (int) $request->query('per_page', $request->query('limit', 10));
        $page = (int) $request->query('page', 1);
        $offset = ($page - 1) * $perPage;

        $items = array_slice($backups, $offset, $perPage);
        $total = count($backups);

        return response()->json([
            'status' => 'success',
            'data'   => $items,
            'meta'   => [
                'current_page' => $page,
                'last_page'    => (int) ceil($total / max(1, $perPage)),
                'per_page'     => $perPage,
                'total'        => $total,
            ],
        ]);
    }

    /**
     * Buat backup seluruh data ke dalam format JSON multi-files dan di-compress ke file .ZIP di server.
     */
    public function store(Request $request)
    {
        if (! class_exists('ZipArchive')) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Ekstensi PHP ZipArchive tidak tersedia di server.',
            ], 500);
        }

        $timestamp = Carbon::now()->format('Y-m-d-His');
        $filename = 'backup-gawi-data-' . $timestamp . '.zip';
        $uploader = app(\App\Services\UploaderStorageService::class);
        $useUploader = $uploader->isEnabled();

        if ($useUploader) {
            $dirPath = storage_path('app/temp');
            if (! file_exists($dirPath)) {
                mkdir($dirPath, 0755, true);
            }
        } else {
            $storage = Storage::disk($this->backupDisk);
            if (! $storage->exists($this->backupPath)) {
                $storage->makeDirectory($this->backupPath);
            }
            $dirPath = $storage->path($this->backupPath);
            if (! file_exists($dirPath)) {
                mkdir($dirPath, 0755, true);
            }
        }

        $zipFullPath = $dirPath . '/' . $filename;

        // Ambil daftar tabel di database
        $rawTables = DB::select('SHOW TABLES');
        $allTables = [];
        foreach ($rawTables as $row) {
            $vals = array_values((array) $row);
            if (! empty($vals[0])) {
                $allTables[] = $vals[0];
            }
        }

        // Saring tabel-tabel data aplikasi
        $tablesToBackup = array_values(array_diff($allTables, $this->excludedTables));

        $zip = new ZipArchive();
        if ($zip->open($zipFullPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal membuat file ZIP di direktori penyimpanan server.',
            ], 500);
        }

        $totalRecords = 0;
        $tableStats = [];

        try {
            foreach ($tablesToBackup as $table) {
                // Ambil seluruh data tabel
                $rows = DB::table($table)->get()->toArray();
                $rowCount = count($rows);
                $totalRecords += $rowCount;
                $tableStats[$table] = $rowCount;

                // Format ke JSON
                $jsonContent = json_encode(
                    $rows,
                    JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE
                );

                // Tambahkan file JSON ke dalam ZIP
                $zip->addFromString("{$table}.json", $jsonContent);
            }

            // Tambahkan file-file media & dokumen dari storage publik ke dalam ZIP
            $publicDisk = Storage::disk('public');
            $publicFiles = $publicDisk->allFiles();
            $totalStorageFiles = 0;
            $totalStorageSize = 0;

            foreach ($publicFiles as $relFile) {
                if (basename($relFile) === '.gitignore') {
                    continue;
                }
                $filePath = $publicDisk->path($relFile);
                if (file_exists($filePath)) {
                    $zip->addFile($filePath, "storage_public/{$relFile}");
                    $totalStorageFiles++;
                    $totalStorageSize += filesize($filePath);
                }
            }

            // Jika microservice GAWI File Uploader aktif, ikut sertakan seluruh berkasnya ke uploader_storage/
            $uploader = app(\App\Services\UploaderStorageService::class);
            if ($uploader->isEnabled()) {
                $remoteZipPath = $uploader->downloadBackupZip();
                if ($remoteZipPath && file_exists($remoteZipPath)) {
                    $remoteZip = new ZipArchive();
                    if ($remoteZip->open($remoteZipPath) === true) {
                        for ($i = 0; $i < $remoteZip->numFiles; $i++) {
                            $stat = $remoteZip->statIndex($i);
                            $name = $stat['name'] ?? '';
                            if (! $name || str_ends_with($name, '/')) {
                                continue;
                            }
                            $content = $remoteZip->getFromIndex($i);
                            if ($content !== false) {
                                $zip->addFromString("uploader_storage/{$name}", $content);
                                $totalStorageFiles++;
                                $totalStorageSize += strlen($content);
                            }
                        }
                        $remoteZip->close();
                    }
                    @unlink($remoteZipPath);
                }
            }

            // Tambahkan file manifest.json berisi metadata backup
            $manifest = [
                'app_name'            => 'GAWI BPS',
                'version'             => '1.0.0',
                'created_at'          => Carbon::now()->format('Y-m-d H:i:s'),
                'format'              => 'multi-json-zip',
                'total_tables'        => count($tablesToBackup),
                'total_records'       => $totalRecords,
                'total_storage_files' => $totalStorageFiles,
                'total_storage_size'  => $totalStorageSize,
                'tables'              => $tableStats,
            ];

            $zip->addFromString(
                'manifest.json',
                json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)
            );

            $zip->close();

            $fileSize = file_exists($zipFullPath) ? filesize($zipFullPath) : 0;
            $remotePath = null;

            if ($useUploader) {
                if ($fileSize > self::MAX_ZIP_SIZE_KB * 1024) {
                    @unlink($zipFullPath);

                    return response()->json([
                        'status'  => 'error',
                        'message' => 'Ukuran file backup melebihi batas maksimal 32 MB untuk penyimpanan API Uploader.',
                    ], 422);
                }

                $remotePath = $uploader->uploadLocalFile(
                    $zipFullPath,
                    $this->uploaderBackupFitur,
                    $this->resolveBackupSatker($request),
                    date('Y'),
                    $filename,
                    true
                );
                @unlink($zipFullPath);
            }

            $message = "Backup berhasil dibuat! " . count($tablesToBackup) . " tabel ({$totalRecords} data)";
            if ($totalStorageFiles > 0) {
                $storageSizeMB = number_format($totalStorageSize / 1048576, 2);
                $message .= " dan {$totalStorageFiles} berkas storage/media ({$storageSizeMB} MB)";
            }
            $message .= $useUploader
                ? " berhasil disimpan ke API Uploader ({$remotePath})."
                : " berhasil disimpan ke dalam {$filename}.";

            return response()->json([
                'status'  => 'success',
                'message' => $message,
                'data'    => [
                    'filename'            => $filename,
                    'path'                => $remotePath ?? ($this->backupPath . '/' . $filename),
                    'size'                => $fileSize,
                    'total_tables'        => count($tablesToBackup),
                    'total_records'       => $totalRecords,
                    'total_storage_files' => $totalStorageFiles,
                    'total_storage_size'  => $totalStorageSize,
                    'type'                => 'zip',
                    'storage_source'      => $useUploader ? 'uploader' : 'local',
                ],
            ]);
        } catch (\Exception $e) {
            if ($zip->filename) {
                $zip->close();
            }
            if (file_exists($zipFullPath)) {
                unlink($zipFullPath);
            }

            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal membuat backup database: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Restore database dari file .ZIP (berisi multiple JSON files).
     */
    public function restore(Request $request)
    {
        $filename = null;

        $tempDownloadedPath = null;
        $uploader = app(\App\Services\UploaderStorageService::class);

        // 1. Jika ada file ZIP yang diunggah langsung pada request
        if ($request->hasFile('file')) {
            $request->validate([
                'file' => 'required|file|mimes:zip|max:' . self::MAX_ZIP_SIZE_KB,
            ], [
                'file.required' => 'Pilih file .zip cadangan untuk dipulihkan.',
                'file.mimes'    => 'File harus berformat .zip.',
                'file.max'      => 'Ukuran file backup maksimal 32 MB.',
            ]);

            $uploadedFile = $request->file('file');
            $originalName = $uploadedFile->getClientOriginalName();
            $filename = 'uploaded-' . Carbon::now()->format('Ymd-His') . '-' . basename($originalName);

            if ($uploader->isEnabled()) {
                $tempDir = storage_path('app/temp');
                if (! file_exists($tempDir)) {
                    mkdir($tempDir, 0755, true);
                }
                $uploadedFile->move($tempDir, $filename);
                $fullPath = $tempDir . '/' . $filename;
                $tempDownloadedPath = $fullPath;
                $uploader->uploadLocalFile(
                    $fullPath,
                    $this->uploaderBackupFitur,
                    $this->resolveBackupSatker($request),
                    date('Y'),
                    $filename,
                    true
                );
            } else {
                $storage = Storage::disk($this->backupDisk);
                if (! $storage->exists($this->backupPath)) {
                    $storage->makeDirectory($this->backupPath);
                }
                $dirPath = $storage->path($this->backupPath);
                if (! file_exists($dirPath)) {
                    mkdir($dirPath, 0755, true);
                }
                $uploadedFile->move($dirPath, $filename);
                $fullPath = $dirPath . '/' . $filename;
            }
        } else {
            // 2. Jika memilih file yang sudah tersimpan di server / API Uploader
            $request->validate([
                'filename' => 'required|string',
            ], [
                'filename.required' => 'Nama file backup wajib disertakan.',
            ]);

            $filename = basename($request->filename); // Cegah path traversal
            $storage = Storage::disk($this->backupDisk);
            $fullPath = $storage->path($this->backupPath . '/' . $filename);
            if (! file_exists($fullPath) && file_exists(storage_path('app/' . $this->backupPath . '/' . $filename))) {
                $fullPath = storage_path('app/' . $this->backupPath . '/' . $filename);
            }

            if (! file_exists($fullPath) && $uploader->isEnabled()) {
                $remotePath = $this->findRemoteBackupPath($uploader, $filename);
                if ($remotePath) {
                    $tempDownloadedPath = $uploader->downloadToTempFile($remotePath);
                    if ($tempDownloadedPath) {
                        $fullPath = $tempDownloadedPath;
                    }
                }
            }
        }

        if (! file_exists($fullPath)) {
            return response()->json([
                'status'  => 'error',
                'message' => "File backup '{$filename}' tidak ditemukan di server.",
            ], 404);
        }

        $ext = strtolower(pathinfo($fullPath, PATHINFO_EXTENSION));

        // Penanganan file .ZIP (Format Standar Multi-JSON)
        if ($ext === 'zip') {
            if (! class_exists('ZipArchive')) {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'Ekstensi PHP ZipArchive tidak tersedia di server.',
                ], 500);
            }

            $zip = new ZipArchive();
            if ($zip->open($fullPath) !== true) {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'Gagal membuka file ZIP backup. File mungkin rusak atau tidak lengkap.',
                ], 400);
            }

            $jsonFiles = [];
            $storageEntries = [];
            $uploaderEntries = [];
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $stat = $zip->statIndex($i);
                $entryName = $stat['name'];
                if (str_ends_with(strtolower($entryName), '.json') && $entryName !== 'manifest.json' && $entryName !== 'metadata.json') {
                    $jsonFiles[] = $entryName;
                } elseif (str_starts_with($entryName, 'storage_public/') && strlen($entryName) > strlen('storage_public/')) {
                    if (! str_ends_with($entryName, '/')) {
                        $storageEntries[] = $entryName;
                    }
                } elseif (str_starts_with($entryName, 'uploader_storage/') && strlen($entryName) > strlen('uploader_storage/')) {
                    if (! str_ends_with($entryName, '/')) {
                        $uploaderEntries[] = $entryName;
                    }
                }
            }

            if (empty($jsonFiles) && empty($storageEntries) && empty($uploaderEntries)) {
                $zip->close();
                return response()->json([
                    'status'  => 'error',
                    'message' => 'File .ZIP tidak memuat file data tabel atau media storage yang valid.',
                ], 422);
            }

            // Mulai proses restore database
            $restoredTables = 0;
            $restoredRecords = 0;
            $restoredStorageFiles = 0;

            try {
                // Nonaktifkan pemeriksaan foreign key untuk mengizinkan restore tanpa kendala urutan relasi
                DB::statement('SET FOREIGN_KEY_CHECKS=0;');

                foreach ($jsonFiles as $entryName) {
                    $tableName = pathinfo($entryName, PATHINFO_FILENAME);

                    // Lewati jika tabel tidak ada dalam struktur database
                    if (! Schema::hasTable($tableName)) {
                        continue;
                    }

                    $rawJson = $zip->getFromName($entryName);
                    if ($rawJson === false) {
                        continue;
                    }

                    $rows = json_decode($rawJson, true);
                    if (! is_array($rows)) {
                        continue;
                    }

                    // Kosongkan data tabel saat ini
                    DB::table($tableName)->truncate();

                    if (count($rows) > 0) {
                        // Bersihkan tipe data kolom (misal array/object di-encode string agar valid untuk PDO)
                        $preparedRows = [];
                        foreach ($rows as $row) {
                            $cleanRow = [];
                            foreach ($row as $col => $val) {
                                if (is_array($val)) {
                                    $cleanRow[$col] = json_encode($val, JSON_UNESCAPED_UNICODE);
                                } else {
                                    $cleanRow[$col] = $val;
                                }
                            }
                            $preparedRows[] = $cleanRow;
                        }

                        // Insert dalam chunk untuk keamanan memori
                        foreach (array_chunk($preparedRows, 250) as $chunk) {
                            DB::table($tableName)->insert($chunk);
                        }

                        $restoredRecords += count($rows);
                    }

                    $restoredTables++;
                }

                // Pulihkan file-file media & dokumen ke storage/app/public
                if (! empty($storageEntries)) {
                    $publicDisk = Storage::disk('public');
                    foreach ($storageEntries as $entryName) {
                        $relPath = substr($entryName, strlen('storage_public/'));
                        $destPath = $publicDisk->path($relPath);
                        $destDir = dirname($destPath);
                        if (! file_exists($destDir)) {
                            mkdir($destDir, 0755, true);
                        }
                        $stream = $zip->getStream($entryName);
                        if ($stream) {
                            $fp = fopen($destPath, 'w');
                            if ($fp) {
                                stream_copy_to_stream($stream, $fp);
                                fclose($fp);
                                $restoredStorageFiles++;
                            }
                            fclose($stream);
                        }
                    }
                }

                // Pulihkan berkas uploader_storage/ ke microservice GAWI File Uploader (atau fallback lokal)
                if (! empty($uploaderEntries)) {
                    $uploader = app(\App\Services\UploaderStorageService::class);
                    if ($uploader->isEnabled()) {
                        $tempDir = storage_path('app/temp');
                        if (! is_dir($tempDir)) {
                            mkdir($tempDir, 0755, true);
                        }
                        $tmpRestoreZip = $tempDir.'/uploader-restore-'.uniqid().'.zip';
                        $subZip = new ZipArchive();
                        if ($subZip->open($tmpRestoreZip, ZipArchive::CREATE | ZipArchive::OVERWRITE) === true) {
                            foreach ($uploaderEntries as $entryName) {
                                $relPath = substr($entryName, strlen('uploader_storage/'));
                                $content = $zip->getFromName($entryName);
                                if ($content !== false) {
                                    $subZip->addFromString($relPath, $content);
                                }
                            }
                            $subZip->close();
                            $restoredStorageFiles += $uploader->uploadRestoreZip($tmpRestoreZip);
                        }
                        @unlink($tmpRestoreZip);
                    } else {
                        $publicDisk = Storage::disk('public');
                        foreach ($uploaderEntries as $entryName) {
                            $relPath = substr($entryName, strlen('uploader_storage/'));
                            $destPath = $publicDisk->path($relPath);
                            $destDir = dirname($destPath);
                            if (! file_exists($destDir)) {
                                mkdir($destDir, 0755, true);
                            }
                            $content = $zip->getFromName($entryName);
                            if ($content !== false && file_put_contents($destPath, $content) !== false) {
                                $restoredStorageFiles++;
                            }
                        }
                    }
                }

                $zip->close();

                $message = "Restore berhasil! {$restoredTables} tabel ({$restoredRecords} baris data)";
                if ($restoredStorageFiles > 0) {
                    $message .= " dan {$restoredStorageFiles} berkas storage/media";
                }
                $message .= " telah berhasil dipulihkan dari file {$filename}.";

                return response()->json([
                    'status'  => 'success',
                    'message' => $message,
                    'data'    => [
                        'filename'                 => $filename,
                        'tables_restored'          => $restoredTables,
                        'records_restored'         => $restoredRecords,
                        'storage_files_restored'   => $restoredStorageFiles,
                    ],
                ]);
            } catch (\Exception $e) {
                if ($zip->filename) {
                    $zip->close();
                }

                return response()->json([
                    'status'  => 'error',
                    'message' => 'Gagal melakukan restore: ' . $e->getMessage(),
                ], 500);
            } finally {
                // Selalu aktifkan kembali foreign key checks & hapus temp file unduhan uploader
                DB::statement('SET FOREIGN_KEY_CHECKS=1;');
                if ($tempDownloadedPath && file_exists($tempDownloadedPath)) {
                    @unlink($tempDownloadedPath);
                }
            }
        }

        return response()->json([
            'status'  => 'error',
            'message' => 'Format file cadangan tidak didukung. Harap gunakan file berekstensi .zip',
        ], 422);
    }

    /**
     * Upload file .zip dari komputer pengguna ke server / API Uploader (maks 32 MB).
     */
    public function upload(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:zip|max:' . self::MAX_ZIP_SIZE_KB,
        ], [
            'file.required' => 'Pilih file backup .zip untuk diunggah.',
            'file.mimes'    => 'Berkas harus berupa file arsip .zip.',
            'file.max'      => 'Ukuran file backup maksimal 32 MB.',
        ]);

        $file = $request->file('file');
        $filename = 'uploaded-' . Carbon::now()->format('Ymd-His') . '-' . basename($file->getClientOriginalName());
        $size = (int) $file->getSize();
        $uploader = app(\App\Services\UploaderStorageService::class);

        if ($uploader->isEnabled()) {
            $remotePath = $uploader->upload(
                $file,
                $this->uploaderBackupFitur,
                $this->resolveBackupSatker($request),
                date('Y'),
                $filename,
                true
            );

            return response()->json([
                'status'  => 'success',
                'message' => "File backup {$filename} berhasil diunggah ke API Uploader.",
                'data'    => [
                    'filename'       => $filename,
                    'path'           => $remotePath,
                    'size'           => $size,
                    'storage_source' => 'uploader',
                ],
            ]);
        }

        $storage = Storage::disk($this->backupDisk);
        if (! $storage->exists($this->backupPath)) {
            $storage->makeDirectory($this->backupPath);
        }
        $dirPath = $storage->path($this->backupPath);
        if (! file_exists($dirPath)) {
            mkdir($dirPath, 0755, true);
        }

        $file->move($dirPath, $filename);

        $fullPath = $dirPath . '/' . $filename;
        $size = file_exists($fullPath) ? filesize($fullPath) : $size;

        return response()->json([
            'status'  => 'success',
            'message' => "File backup {$filename} berhasil diunggah ke server.",
            'data'    => [
                'filename'       => $filename,
                'size'           => $size,
                'storage_source' => 'local',
            ],
        ]);
    }

    /**
     * Unduh file backup dari server lokal atau API Uploader.
     */
    public function download(string $filename)
    {
        $filename = basename($filename);
        $relativePath = $this->backupPath . '/' . $filename;

        if (Storage::disk($this->backupDisk)->exists($relativePath)) {
            return Storage::disk($this->backupDisk)->download($relativePath);
        }

        $uploader = app(\App\Services\UploaderStorageService::class);
        $remotePath = $this->findRemoteBackupPath($uploader, $filename);
        if ($remotePath) {
            return $uploader->download($remotePath, $filename);
        }

        return response()->json([
            'status'  => 'error',
            'message' => 'File backup tidak ditemukan',
        ], 404);
    }

    /**
     * Hapus file backup dari server lokal dan/atau API Uploader.
     */
    public function destroy(string $filename)
    {
        $filename = basename($filename);
        $relativePath = $this->backupPath . '/' . $filename;
        $deleted = false;

        if (Storage::disk($this->backupDisk)->exists($relativePath)) {
            Storage::disk($this->backupDisk)->delete($relativePath);
            $deleted = true;
        }

        $uploader = app(\App\Services\UploaderStorageService::class);
        $remotePath = $this->findRemoteBackupPath($uploader, $filename);
        if ($remotePath && $uploader->delete($remotePath)) {
            $deleted = true;
        }

        if (! $deleted) {
            return response()->json([
                'status'  => 'error',
                'message' => 'File backup tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'status'  => 'success',
            'message' => 'File backup berhasil dihapus.',
        ]);
    }
}
