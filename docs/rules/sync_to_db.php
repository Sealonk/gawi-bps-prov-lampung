<?php

function readEnvFile(string $path): array
{
    if (!file_exists($path)) {
        return [];
    }

    $data = [];
    $lines = file($path, FILE_IGNORE_NEW_LINES);
    if (!is_array($lines)) {
        return [];
    }

    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#')) {
            continue;
        }

        $pos = strpos($line, '=');
        if ($pos === false) {
            continue;
        }

        $key = trim(substr($line, 0, $pos));
        $value = trim(substr($line, $pos + 1));

        if ($value !== '' && ($value[0] === '"' || $value[0] === "'")) {
            $quote = $value[0];
            if (substr($value, -1) === $quote) {
                $value = substr($value, 1, -1);
            }
        }

        $data[$key] = $value;
    }

    return $data;
}

function csvRows(string $path): Generator
{
    $handle = fopen($path, 'rb');
    if ($handle === false) {
        throw new RuntimeException("Unable to open CSV: {$path}");
    }

    $header = fgetcsv($handle);
    if (!is_array($header)) {
        fclose($handle);
        return;
    }

    $header = array_map(static fn ($h) => trim((string) $h), $header);

    while (($row = fgetcsv($handle)) !== false) {
        if (!is_array($row)) {
            continue;
        }
        if (count($row) === 1 && trim((string) $row[0]) === '') {
            continue;
        }

        $assoc = [];
        foreach ($header as $i => $col) {
            $value = $row[$i] ?? null;
            if (is_string($value)) {
                $value = trim($value);
                if ($value === '') {
                    $value = null;
                }
            }
            $assoc[$col] = $value;
        }

        yield $assoc;
    }

    fclose($handle);
}

function normalizeDate(?string $value, string $default = '1970-01-01'): string
{
    if ($value === null || $value === '' || $value === '0000-00-00' || $value === '0000-00-00 00:00:00' || !preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}( [0-9]{2}:[0-9]{2}:[0-9]{2})?$/', $value)) {
        return $default;
    }
    return $value;
}

function normalizeNullableDate(?string $value): ?string
{
    if ($value === null || $value === '' || $value === '0000-00-00' || $value === '0000-00-00 00:00:00' || !preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}( [0-9]{2}:[0-9]{2}:[0-9]{2})?$/', $value)) {
        return null;
    }
    return $value;
}

function truncate(?string $value, int $max): ?string
{
    if ($value === null) {
        return null;
    }
    if (strlen($value) > $max) {
        return substr($value, 0, $max);
    }
    return $value;
}

$repoRoot = dirname(__DIR__, 2);
$defaultDir = $repoRoot . DIRECTORY_SEPARATOR . 'docs' . DIRECTORY_SEPARATOR . 'output';
$defaultEnv = $repoRoot . DIRECTORY_SEPARATOR . 'backend' . DIRECTORY_SEPARATOR . '.env';

$args = $argv;
array_shift($args);

$options = [
    'dir' => $defaultDir,
    'env' => $defaultEnv,
    'disableFk' => false,
];

for ($i = 0; $i < count($args); $i++) {
    $arg = $args[$i];

    if ($arg === '--dir' && isset($args[$i + 1])) {
        $options['dir'] = $args[++$i];
        continue;
    }
    if (str_starts_with($arg, '--dir=')) {
        $options['dir'] = substr($arg, 6);
        continue;
    }

    if ($arg === '--env' && isset($args[$i + 1])) {
        $options['env'] = $args[++$i];
        continue;
    }
    if (str_starts_with($arg, '--env=')) {
        $options['env'] = substr($arg, 6);
        continue;
    }

    if ($arg === '--disable-fk') {
        $options['disableFk'] = true;
        continue;
    }
}

$dir = $options['dir'];
$envPath = $options['env'];

if (!is_dir($dir)) {
    fwrite(STDERR, "Output directory not found: {$dir}\n");
    exit(1);
}

$env = readEnvFile($envPath);

$dbHost = $env['DB_HOST'] ?? '127.0.0.1';
$dbPort = $env['DB_PORT'] ?? '3306';
$dbName = $env['DB_DATABASE'] ?? '';
$dbUser = $env['DB_USERNAME'] ?? '';
$dbPass = $env['DB_PASSWORD'] ?? '';

if ($dbName === '' || $dbUser === '') {
    fwrite(STDERR, "Missing DB config. Ensure {$envPath} contains DB_DATABASE and DB_USERNAME.\n");
    exit(1);
}

$dsn = "mysql:host={$dbHost};port={$dbPort};dbname={$dbName};charset=utf8mb4";

echo "DB:      {$dbUser}@{$dbHost}:{$dbPort}/{$dbName}\n";
echo "Dir:     {$dir}\n";
echo "FK:      " . ($options['disableFk'] ? 'OFF (disabled for import)' : 'ON') . "\n";

try {
    $pdo = new PDO($dsn, $dbUser, $dbPass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4",
    ]);
} catch (Throwable $e) {
    fwrite(STDERR, "DB connection failed: {$e->getMessage()}\n");
    exit(1);
}

$files = [
    [
        'name' => 'Template_Permohonan.csv',
        'path' => $dir . DIRECTORY_SEPARATOR . 'Template_Permohonan.csv',
        'fn' => function () use ($pdo, $dir) {
            $path = $dir . DIRECTORY_SEPARATOR . 'Template_Permohonan.csv';
            if (!file_exists($path)) {
                echo "Skip: Template_Permohonan.csv not found\n";
                return;
            }

            $sql = <<<'SQL'
INSERT INTO perjadin_permohonans (
  id, satuan_kerja_kode, slug, judul, tujuan_kegiatan, output_kegiatan,
  sumber_anggaran, kode_anggaran, pembuat_nip_baru, status,
  submitted_by_nip_baru, submitted_at,
  approved_by_nip_baru, approved_at,
  generated_by_nip_baru, generated_at,
  menimbang, mengingat,
  created_at, updated_at
) VALUES (
  :id, :satuan_kerja_kode, :slug, :judul, :tujuan_kegiatan, :output_kegiatan,
  :sumber_anggaran, :kode_anggaran, :pembuat_nip_baru, :status,
  :submitted_by_nip_baru, :submitted_at,
  :approved_by_nip_baru, :approved_at,
  :generated_by_nip_baru, :generated_at,
  :menimbang, :mengingat,
  :created_at, :updated_at
) ON DUPLICATE KEY UPDATE
  satuan_kerja_kode = VALUES(satuan_kerja_kode),
  slug = VALUES(slug),
  judul = VALUES(judul),
  tujuan_kegiatan = VALUES(tujuan_kegiatan),
  output_kegiatan = VALUES(output_kegiatan),
  sumber_anggaran = VALUES(sumber_anggaran),
  kode_anggaran = VALUES(kode_anggaran),
  pembuat_nip_baru = VALUES(pembuat_nip_baru),
  status = VALUES(status),
  submitted_by_nip_baru = VALUES(submitted_by_nip_baru),
  submitted_at = VALUES(submitted_at),
  approved_by_nip_baru = VALUES(approved_by_nip_baru),
  approved_at = VALUES(approved_at),
  generated_by_nip_baru = VALUES(generated_by_nip_baru),
  generated_at = VALUES(generated_at),
  menimbang = VALUES(menimbang),
  mengingat = VALUES(mengingat),
  created_at = VALUES(created_at),
  updated_at = VALUES(updated_at)
SQL;

            $stmt = $pdo->prepare($sql);
            $pdo->beginTransaction();
            $count = 0;
            foreach (csvRows($path) as $row) {
                $stmt->execute([
                    ':id' => $row['id'],
                    ':satuan_kerja_kode' => truncate($row['satuan_kerja_kode'], 50),
                    ':slug' => truncate($row['slug'], 36),
                    ':judul' => truncate($row['judul'], 255),
                    ':tujuan_kegiatan' => $row['tujuan_kegiatan'],
                    ':output_kegiatan' => $row['output_kegiatan'],
                    ':sumber_anggaran' => truncate($row['sumber_anggaran'], 100),
                    ':kode_anggaran' => truncate($row['kode_anggaran'], 100),
                    ':pembuat_nip_baru' => truncate($row['pembuat_nip_baru'], 50),
                    ':status' => $row['status'] ?? 'draft',
                    ':submitted_by_nip_baru' => truncate($row['submitted_by_nip_baru'] ?? null, 50),
                    ':submitted_at' => normalizeNullableDate($row['submitted_at'] ?? null),
                    ':approved_by_nip_baru' => truncate($row['approved_by_nip_baru'] ?? null, 50),
                    ':approved_at' => normalizeNullableDate($row['approved_at'] ?? null),
                    ':generated_by_nip_baru' => truncate($row['generated_by_nip_baru'] ?? null, 50),
                    ':generated_at' => normalizeNullableDate($row['generated_at'] ?? null),
                    ':menimbang' => $row['menimbang'] ?? null,
                    ':mengingat' => $row['mengingat'] ?? null,
                    ':created_at' => normalizeDate($row['created_at'] ?? null, date('Y-m-d H:i:s')),
                    ':updated_at' => normalizeDate($row['updated_at'] ?? null, date('Y-m-d H:i:s')),
                ]);
                $count++;
                if ($count % 1000 === 0) {
                    $pdo->commit();
                    $pdo->beginTransaction();
                }
            }
            $pdo->commit();
            echo "Imported perjadin_permohonans: {$count}\n";
        },
    ],
    [
        'name' => 'Template_Permohonan_Pelaksana.csv',
        'path' => $dir . DIRECTORY_SEPARATOR . 'Template_Permohonan_Pelaksana.csv',
        'fn' => function () use ($pdo, $dir) {
            $path = $dir . DIRECTORY_SEPARATOR . 'Template_Permohonan_Pelaksana.csv';
            if (!file_exists($path)) {
                echo "Skip: Template_Permohonan_Pelaksana.csv not found\n";
                return;
            }

            $delete = $pdo->prepare('DELETE FROM perjadin_permohonan_pelaksanas WHERE permohonan_id = ?');
            $insert = $pdo->prepare(
                'INSERT INTO perjadin_permohonan_pelaksanas (permohonan_id, nip_nik, tipe_pelaksana, jabatan, pangkat_golongan, satuan_kerja_kode, is_ketua_tim, tgl_berangkat, tgl_pulang, lokasi_tujuan, created_at, updated_at)
                 VALUES (:permohonan_id, :nip_nik, :tipe_pelaksana, :jabatan, :pangkat_golongan, :satuan_kerja_kode, :is_ketua_tim, :tgl_berangkat, :tgl_pulang, :lokasi_tujuan, :created_at, :updated_at)'
            );

            $pdo->beginTransaction();
            $buffer = [];
            $currentId = null;
            $count = 0;

            $flush = function () use (&$buffer, &$currentId, $delete, $insert, &$count) {
                if ($currentId === null) {
                    return;
                }
                $delete->execute([$currentId]);
                $now = date('Y-m-d H:i:s');
                foreach ($buffer as $row) {
                    $insert->execute([
                        ':permohonan_id' => $row['permohonan_id'],
                        ':nip_nik' => truncate($row['nip_nik'] ?? $row['pegawai_nip_baru'] ?? null, 50),
                        ':tipe_pelaksana' => $row['tipe_pelaksana'] ?? 'Organik',
                        ':jabatan' => $row['jabatan'] ?? null,
                        ':pangkat_golongan' => $row['pangkat_golongan'] ?? null,
                        ':satuan_kerja_kode' => $row['satuan_kerja_kode'] ?? null,
                        ':is_ketua_tim' => (int) ($row['is_ketua_tim'] ?? 0),
                        ':tgl_berangkat' => normalizeDate($row['tgl_berangkat']),
                        ':tgl_pulang' => normalizeDate($row['tgl_pulang']),
                        ':lokasi_tujuan' => truncate($row['lokasi_tujuan'] ?? '-', 255),
                        ':created_at' => $now,
                        ':updated_at' => $now,
                    ]);
                    $count++;
                }
                $buffer = [];
            };

            foreach (csvRows($path) as $row) {
                $permohonanId = $row['permohonan_id'];
                if ($permohonanId === null) {
                    continue;
                }
                if ($currentId === null) {
                    $currentId = $permohonanId;
                }
                if ($permohonanId !== $currentId) {
                    $flush();
                    $currentId = $permohonanId;
                }
                $buffer[] = $row;
            }
            $flush();
            $pdo->commit();

            echo "Imported perjadin_permohonan_pelaksanas: {$count}\n";
        },
    ],
    [
        'name' => 'Template_Surat_Tugas.csv',
        'path' => $dir . DIRECTORY_SEPARATOR . 'Template_Surat_Tugas.csv',
        'fn' => function () use ($pdo, $dir) {
            $path = $dir . DIRECTORY_SEPARATOR . 'Template_Surat_Tugas.csv';
            if (!file_exists($path)) {
                echo "Skip: Template_Surat_Tugas.csv not found\n";
                return;
            }

            $sql = <<<'SQL'
INSERT INTO perjadin_surat_tugas (
  id, satuan_kerja_kode, permohonan_id, slug, no_surat, tgl_surat, judul,
  tujuan_kegiatan, output_kegiatan, deskripsi, lokasi_tujuan, tgl_berangkat, tgl_pulang,
  sumber_anggaran, kode_anggaran, file_path, pembuat_nip_baru, status, created_at, updated_at
) VALUES (
  :id, :satuan_kerja_kode, :permohonan_id, :slug, :no_surat, :tgl_surat, :judul,
  :tujuan_kegiatan, :output_kegiatan, :deskripsi, :lokasi_tujuan, :tgl_berangkat, :tgl_pulang,
  :sumber_anggaran, :kode_anggaran, :file_path, :pembuat_nip_baru, :status, :created_at, :updated_at
) ON DUPLICATE KEY UPDATE
  satuan_kerja_kode = VALUES(satuan_kerja_kode),
  permohonan_id = VALUES(permohonan_id),
  slug = VALUES(slug),
  no_surat = VALUES(no_surat),
  tgl_surat = VALUES(tgl_surat),
  judul = VALUES(judul),
  tujuan_kegiatan = VALUES(tujuan_kegiatan),
  output_kegiatan = VALUES(output_kegiatan),
  deskripsi = VALUES(deskripsi),
  lokasi_tujuan = VALUES(lokasi_tujuan),
  tgl_berangkat = VALUES(tgl_berangkat),
  tgl_pulang = VALUES(tgl_pulang),
  sumber_anggaran = VALUES(sumber_anggaran),
  kode_anggaran = VALUES(kode_anggaran),
  file_path = VALUES(file_path),
  pembuat_nip_baru = VALUES(pembuat_nip_baru),
  status = VALUES(status),
  created_at = VALUES(created_at),
  updated_at = VALUES(updated_at)
SQL;

            $stmt = $pdo->prepare($sql);
            $pdo->beginTransaction();
            $count = 0;
            $skipped = 0;
            foreach (csvRows($path) as $row) {
                $permohonanId = $row['permohonan_id'] ?? null;
                if ($permohonanId !== null && strlen($permohonanId) > 36) {
                    $skipped++;
                    continue;
                }
                $stmt->execute([
                    ':id' => $row['id'],
                    ':satuan_kerja_kode' => truncate($row['satuan_kerja_kode'], 50),
                    ':permohonan_id' => $permohonanId,
                    ':slug' => truncate($row['slug'], 36),
                    ':no_surat' => truncate($row['no_surat'], 100),
                    ':tgl_surat' => normalizeDate($row['tgl_surat']),
                    ':judul' => truncate($row['judul'], 255),
                    ':tujuan_kegiatan' => $row['tujuan_kegiatan'] ?? '',
                    ':output_kegiatan' => $row['output_kegiatan'] ?? 'Lainnya',
                    ':deskripsi' => $row['deskripsi'],
                    ':lokasi_tujuan' => $row['lokasi_tujuan'] ?? '-',
                    ':tgl_berangkat' => normalizeDate($row['tgl_berangkat']),
                    ':tgl_pulang' => normalizeDate($row['tgl_pulang']),
                    ':sumber_anggaran' => truncate($row['sumber_anggaran'] ?? null, 100),
                    ':kode_anggaran' => truncate($row['kode_anggaran'] ?? null, 100),
                    ':file_path' => truncate($row['file_path'], 255),
                    ':pembuat_nip_baru' => truncate($row['pembuat_nip_baru'], 50),
                    ':status' => isset($row['status']) ? (int) $row['status'] : 1,
                    ':created_at' => normalizeDate($row['created_at'] ?? null, date('Y-m-d H:i:s')),
                    ':updated_at' => normalizeDate($row['updated_at'] ?? null, date('Y-m-d H:i:s')),
                ]);
                $count++;
                if ($count % 1000 === 0) {
                    $pdo->commit();
                    $pdo->beginTransaction();
                }
            }
            $pdo->commit();
            $msg = "Imported perjadin_surat_tugas: {$count}";
            if ($skipped > 0) {
                $msg .= " (skipped {$skipped} invalid rows)";
            }
            echo "{$msg}\n";
        },
    ],
    [
        'name' => 'Template_Surat_Tugas_Additions.csv',
        'path' => $dir . DIRECTORY_SEPARATOR . 'Template_Surat_Tugas_Additions.csv',
        'fn' => function () use ($pdo, $dir) {
            $path = $dir . DIRECTORY_SEPARATOR . 'Template_Surat_Tugas_Additions.csv';
            if (!file_exists($path)) {
                echo "Skip: Template_Surat_Tugas_Additions.csv not found\n";
                return;
            }

            $delete = $pdo->prepare('DELETE FROM perjadin_surat_tugas_additions WHERE surat_tugas_id = ?');
            $insert = $pdo->prepare(
                'INSERT INTO perjadin_surat_tugas_additions (surat_tugas_id, menimbang, mengingat, created_at, updated_at)
                 VALUES (:surat_tugas_id, :menimbang, :mengingat, :created_at, :updated_at)'
            );

            $pdo->beginTransaction();
            $count = 0;
            foreach (csvRows($path) as $row) {
                $suratTugasId = $row['surat_tugas_id'] ?? null;
                if ($suratTugasId === null) {
                    continue;
                }

                $delete->execute([$suratTugasId]);
                $insert->execute([
                    ':surat_tugas_id' => $suratTugasId,
                    ':menimbang' => $row['menimbang'] ?? null,
                    ':mengingat' => $row['mengingat'] ?? null,
                    ':created_at' => normalizeDate($row['created_at'] ?? null, date('Y-m-d H:i:s')),
                    ':updated_at' => normalizeDate($row['updated_at'] ?? null, date('Y-m-d H:i:s')),
                ]);
                $count++;
                if ($count % 1000 === 0) {
                    $pdo->commit();
                    $pdo->beginTransaction();
                }
            }
            $pdo->commit();

            echo "Imported perjadin_surat_tugas_additions: {$count}\n";
        },
    ],
    [
        'name' => 'Template_Surat_Tugas_Pelaksana.csv',
        'path' => $dir . DIRECTORY_SEPARATOR . 'Template_Surat_Tugas_Pelaksana.csv',
        'fn' => function () use ($pdo, $dir) {
            $path = $dir . DIRECTORY_SEPARATOR . 'Template_Surat_Tugas_Pelaksana.csv';
            if (!file_exists($path)) {
                echo "Skip: Template_Surat_Tugas_Pelaksana.csv not found\n";
                return;
            }

            $delete = $pdo->prepare('DELETE FROM perjadin_surat_tugas_pelaksanas WHERE surat_tugas_id = ?');
            $insert = $pdo->prepare(
                'INSERT INTO perjadin_surat_tugas_pelaksanas (surat_tugas_id, nip_nik, tipe_pelaksana, jabatan, pangkat_golongan, satuan_kerja_kode, is_ketua_tim, status_kehadiran, created_at, updated_at)
                 VALUES (:surat_tugas_id, :nip_nik, :tipe_pelaksana, :jabatan, :pangkat_golongan, :satuan_kerja_kode, :is_ketua_tim, :status_kehadiran, :created_at, :updated_at)'
            );

            $pdo->beginTransaction();
            $buffer = [];
            $currentId = null;
            $count = 0;

            $flush = function () use (&$buffer, &$currentId, $delete, $insert, &$count) {
                if ($currentId === null) {
                    return;
                }
                $delete->execute([$currentId]);
                foreach ($buffer as $row) {
                    $insert->execute([
                        ':surat_tugas_id' => $row['surat_tugas_id'],
                        ':nip_nik' => truncate($row['nip_nik'] ?? $row['pegawai_nip_baru'] ?? null, 50),
                        ':tipe_pelaksana' => $row['tipe_pelaksana'] ?? 'Organik',
                        ':jabatan' => $row['jabatan'] ?? null,
                        ':pangkat_golongan' => $row['pangkat_golongan'] ?? null,
                        ':satuan_kerja_kode' => $row['satuan_kerja_kode'] ?? null,
                        ':is_ketua_tim' => (int) ($row['is_ketua_tim'] ?? 0),
                        ':status_kehadiran' => isset($row['status_kehadiran']) ? (int) $row['status_kehadiran'] : 1,
                        ':created_at' => $row['created_at'] ?? date('Y-m-d H:i:s'),
                        ':updated_at' => $row['updated_at'] ?? date('Y-m-d H:i:s'),
                    ]);
                    $count++;
                }
                $buffer = [];
            };

            foreach (csvRows($path) as $row) {
                $suratId = $row['surat_tugas_id'];
                if ($suratId === null) {
                    continue;
                }
                if ($currentId === null) {
                    $currentId = $suratId;
                }
                if ($suratId !== $currentId) {
                    $flush();
                    $currentId = $suratId;
                }
                $buffer[] = $row;
            }
            $flush();
            $pdo->commit();

            echo "Imported perjadin_surat_tugas_pelaksanas: {$count}\n";
        },
    ],
    [
        'name' => 'Template_Laporan.csv',
        'path' => $dir . DIRECTORY_SEPARATOR . 'Template_Laporan.csv',
        'fn' => function () use ($pdo, $dir) {
            $path = $dir . DIRECTORY_SEPARATOR . 'Template_Laporan.csv';
            if (!file_exists($path)) {
                echo "Skip: Template_Laporan.csv not found\n";
                return;
            }

            $sql = <<<'SQL'
INSERT INTO perjadin_laporans (
  id, surat_tugas_id, slug,
  pembuat_laporan_nip_baru, ketua_tim_nip_baru,
  agenda, daftar_pejabat, status_laporan,
  approval_by_nip_baru, approval_at, file_path, kwitansi_path,
  created_at, updated_at
) VALUES (
  :id, :surat_tugas_id, :slug,
  :pembuat_laporan_nip_baru, :ketua_tim_nip_baru,
  :agenda, :daftar_pejabat, :status_laporan,
  :approval_by_nip_baru, :approval_at, :file_path, :kwitansi_path,
  :created_at, :updated_at
) ON DUPLICATE KEY UPDATE
  slug = VALUES(slug),
  pembuat_laporan_nip_baru = VALUES(pembuat_laporan_nip_baru),
  ketua_tim_nip_baru = VALUES(ketua_tim_nip_baru),
  agenda = VALUES(agenda),
  daftar_pejabat = VALUES(daftar_pejabat),
  status_laporan = VALUES(status_laporan),
  approval_by_nip_baru = VALUES(approval_by_nip_baru),
  approval_at = VALUES(approval_at),
  file_path = VALUES(file_path),
  kwitansi_path = VALUES(kwitansi_path),
  created_at = VALUES(created_at),
  updated_at = VALUES(updated_at)
SQL;

            $stmt = $pdo->prepare($sql);
            $pdo->beginTransaction();
            $count = 0;
            foreach (csvRows($path) as $row) {
                $stmt->execute([
                    ':id' => $row['id'],
                    ':surat_tugas_id' => truncate($row['surat_tugas_id'], 36),
                    ':slug' => truncate($row['slug'], 36),
                    ':pembuat_laporan_nip_baru' => truncate($row['pembuat_laporan_nip_baru'], 50),
                    ':ketua_tim_nip_baru' => truncate($row['ketua_tim_nip_baru'], 50),
                    ':agenda' => $row['agenda'],
                    ':daftar_pejabat' => $row['daftar_pejabat'],
                    ':status_laporan' => $row['status_laporan'] ?? 'draft',
                    ':approval_by_nip_baru' => truncate($row['approval_by_nip_baru'], 50),
                    ':approval_at' => normalizeDate($row['approval_at'] ?? null, date('Y-m-d H:i:s')),
                    ':file_path' => truncate($row['file_path'], 255),
                    ':kwitansi_path' => truncate($row['kwitansi_path'], 255),
                    ':created_at' => normalizeDate($row['created_at'] ?? null, date('Y-m-d H:i:s')),
                    ':updated_at' => normalizeDate($row['updated_at'] ?? null, date('Y-m-d H:i:s')),
                ]);
                $count++;
                if ($count % 1000 === 0) {
                    $pdo->commit();
                    $pdo->beginTransaction();
                }
            }
            $pdo->commit();
            echo "Imported perjadin_laporans: {$count}\n";
        },
    ],
];

try {
    if ($options['disableFk']) {
        $pdo->exec('SET FOREIGN_KEY_CHECKS=0');
    }

    foreach ($files as $file) {
        $file['fn']();
    }

    if ($options['disableFk']) {
        $pdo->exec('SET FOREIGN_KEY_CHECKS=1');
    }
} catch (PDOException $e) {
    fwrite(STDERR, "Import failed: {$e->getMessage()}\n");
    if (!$options['disableFk']) {
        fwrite(STDERR, "Hint: re-run with --disable-fk to bypass foreign key checks during import.\n");
    }
    exit(1);
} catch (Throwable $e) {
    fwrite(STDERR, "Import failed: {$e->getMessage()}\n");
    exit(1);
}

echo "Done.\n";
