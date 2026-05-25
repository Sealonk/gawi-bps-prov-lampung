<?php

$repoRoot = dirname(__DIR__, 2);
$defaultInputDir = $repoRoot . DIRECTORY_SEPARATOR . 'docs' . DIRECTORY_SEPARATOR . 'input';
$defaultOutputDir = $repoRoot . DIRECTORY_SEPARATOR . 'docs' . DIRECTORY_SEPARATOR . 'output';

$args = $argv;
array_shift($args);

$options = [
    'input' => null,
    'output' => null,
];

for ($i = 0; $i < count($args); $i++) {
    $arg = $args[$i];

    if ($arg === '--input' && isset($args[$i + 1])) {
        $options['input'] = $args[++$i];
        continue;
    }
    if (str_starts_with($arg, '--input=')) {
        $options['input'] = substr($arg, 8);
        continue;
    }

    if ($arg === '--output' && isset($args[$i + 1])) {
        $options['output'] = $args[++$i];
        continue;
    }
    if (str_starts_with($arg, '--output=')) {
        $options['output'] = substr($arg, 9);
        continue;
    }
}

$jsonFile = $options['input'];
if (!$jsonFile) {
    $candidates = glob($defaultInputDir . DIRECTORY_SEPARATOR . '*.json') ?: [];
    if (count($candidates) === 1) {
        $jsonFile = $candidates[0];
    }
}

$outputDir = $options['output'] ?: $defaultOutputDir;

if (!$jsonFile || !file_exists($jsonFile)) {
    fwrite(STDERR, "JSON file not found. Provide --input <path> or place a single .json file in: {$defaultInputDir}\n");
    exit(1);
}

if (!is_dir($outputDir)) {
    mkdir($outputDir, 0755, true);
}

echo "Input:  {$jsonFile}\n";
echo "Output: {$outputDir}\n";
echo "Loading JSON data...\n";

$parsed = json_decode(file_get_contents($jsonFile), true);
if ($parsed === null) {
    fwrite(STDERR, "Failed to parse JSON: " . json_last_error_msg() . "\n");
    exit(1);
}

$allTables = [];
foreach ($parsed as $entry) {
    if (is_array($entry) && isset($entry['type']) && $entry['type'] === 'table') {
        $allTables[$entry['name']] = $entry['data'];
    }
}

$employees = $allTables['employees'] ?? [];
$users = $allTables['users'] ?? [];
$requests = $allTables['assignment_requests'] ?? [];
$requestEmployees = $allTables['assignment_request_employees'] ?? [];
$letters = $allTables['assignment_letters'] ?? [];
$letterEmployees = $allTables['assignment_employees'] ?? [];

echo "  employees: " . count($employees) . "\n";
echo "  users: " . count($users) . "\n";
echo "  assignment_requests: " . count($requests) . "\n";
echo "  assignment_request_employees: " . count($requestEmployees) . "\n";
echo "  assignment_letters: " . count($letters) . "\n";
echo "  assignment_employees: " . count($letterEmployees) . "\n";

$empById = [];
foreach ($employees as $emp) {
    $empById[$emp['id']] = $emp;
}

$userById = [];
foreach ($users as $user) {
    $userById[$user['id']] = $user;
}

$empByRequest = [];
foreach ($requestEmployees as $re) {
    $reqId = $re['assignment_request_id'];
    if (!isset($empByRequest[$reqId])) {
        $empByRequest[$reqId] = [];
    }
    $emp = $empById[$re['executor_id']] ?? null;
    if ($emp) {
        $empByRequest[$reqId][] = $emp;
    }
}

$empByLetter = [];
foreach ($letterEmployees as $le) {
    $letterId = $le['assignment_letter_id'];
    if (!isset($empByLetter[$letterId])) {
        $empByLetter[$letterId] = [];
    }
    $emp = $empById[$le['employee_id']] ?? null;
    if ($emp) {
        $empByLetter[$letterId][] = $emp;
    }
}

$outputByRequest = [];
foreach ($requests as $ar) {
    $outputByRequest[$ar['id']] = standardizeOutputKegiatan($ar['tanggungjawab_kinerja'] ?? null);
}

$requestById = [];
foreach ($requests as $ar) {
    $requestById[$ar['id']] = $ar;
}

$additionByRequest = [];
$additionUpdatedAtByRequest = [];
foreach ($letters as $al) {
    $assignmentRequestId = trim($al['assignment_request_id'] ?? '');
    if ($assignmentRequestId === '' || !isValidUuid($assignmentRequestId)) {
        continue;
    }

    $menimbang = $al['menimbang'] ?? null;
    $mengingat = $al['mengingat'] ?? null;

    $menimbang = is_string($menimbang) ? trim($menimbang) : $menimbang;
    $mengingat = is_string($mengingat) ? trim($mengingat) : $mengingat;

    if ($menimbang === '') {
        $menimbang = null;
    }
    if ($mengingat === '' || $mengingat === '-') {
        $mengingat = null;
    }

    if ($menimbang === null && $mengingat === null) {
        continue;
    }

    $updatedAt = $al['updated_at'] ?? null;
    if (!isset($additionByRequest[$assignmentRequestId])) {
        $additionByRequest[$assignmentRequestId] = [
            'menimbang' => $menimbang,
            'mengingat' => $mengingat,
        ];
        $additionUpdatedAtByRequest[$assignmentRequestId] = $updatedAt;
        continue;
    }

    $currentUpdatedAt = $additionUpdatedAtByRequest[$assignmentRequestId] ?? null;
    if ($updatedAt !== null && ($currentUpdatedAt === null || $updatedAt > $currentUpdatedAt)) {
        $additionByRequest[$assignmentRequestId] = [
            'menimbang' => $menimbang,
            'mengingat' => $mengingat,
        ];
        $additionUpdatedAtByRequest[$assignmentRequestId] = $updatedAt;
    }
}

$ketuaNipByRequest = [];
foreach ($empByRequest as $reqId => $emps) {
    $nips = [];
    foreach ($emps as $emp) {
        $nip = cleanNip($emp['nip_baru'] ?? null);
        if ($nip) {
            $nips[] = $nip;
        }
    }
    $nips = array_values(array_unique($nips));
    sort($nips, SORT_STRING);
    if (count($nips) === 1) {
        $ketuaNipByRequest[$reqId] = $nips[0];
    } elseif (count($nips) > 1) {
        $ketuaNipByRequest[$reqId] = $nips[0];
    }
}

$ketuaNipByLetter = [];
foreach ($empByLetter as $letterId => $emps) {
    $nips = [];
    foreach ($emps as $emp) {
        $nip = cleanNip($emp['nip_baru'] ?? null);
        if ($nip) {
            $nips[] = $nip;
        }
    }
    $nips = array_values(array_unique($nips));
    sort($nips, SORT_STRING);
    if (count($nips) === 1) {
        $ketuaNipByLetter[$letterId] = $nips[0];
    } elseif (count($nips) > 1) {
        $ketuaNipByLetter[$letterId] = $nips[0];
    }
}

$ketuaFromLetterByRequest = [];
$ketuaFromLetterCreatedAtByRequest = [];
foreach ($letters as $al) {
    $reqId = $al['assignment_request_id'] ?? null;
    $letterId = $al['id'] ?? null;
    if (!$reqId || !$letterId) {
        continue;
    }
    $ketuaNip = $ketuaNipByLetter[$letterId] ?? null;
    if (!$ketuaNip) {
        continue;
    }
    $createdAt = $al['created_at'] ?? null;
    if (!isset($ketuaFromLetterByRequest[$reqId])) {
        $ketuaFromLetterByRequest[$reqId] = $ketuaNip;
        $ketuaFromLetterCreatedAtByRequest[$reqId] = $createdAt;
        continue;
    }
    if ($createdAt !== null && ($ketuaFromLetterCreatedAtByRequest[$reqId] === null || $createdAt < $ketuaFromLetterCreatedAtByRequest[$reqId])) {
        $ketuaFromLetterByRequest[$reqId] = $ketuaNip;
        $ketuaFromLetterCreatedAtByRequest[$reqId] = $createdAt;
    }
}
foreach ($ketuaFromLetterByRequest as $reqId => $ketuaNip) {
    $ketuaNipByRequest[$reqId] = $ketuaNip;
}

$NURJANAH_NIP = '197412041997122001';
$ATAS_PARLINDUNGAN_LUBIS_NIP = '196412141988021001';
$AGUNG_ERIANTO_JULIANDONO_NIP = '198007292002121002';
$AHMADRISWAN_NASUTION_NIP = '197301251994121001';

function determineApprovedByNip($approvedAt) {
    global $ATAS_PARLINDUNGAN_LUBIS_NIP, $AGUNG_ERIANTO_JULIANDONO_NIP, $AHMADRISWAN_NASUTION_NIP;

    if (!$approvedAt || !is_string($approvedAt) || strlen($approvedAt) < 10) {
        return null;
    }

    $date = substr($approvedAt, 0, 10);
    if (!preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/', $date)) {
        return null;
    }

    if ($date <= '2024-12-31') {
        return $ATAS_PARLINDUNGAN_LUBIS_NIP;
    }
    if ($date <= '2025-03-31') {
        return $AGUNG_ERIANTO_JULIANDONO_NIP;
    }
    return $AHMADRISWAN_NASUTION_NIP;
}

function normalizeMenimbang($menimbang) {
    if ($menimbang === null) {
        return null;
    }
    if (!is_string($menimbang)) {
        return $menimbang;
    }

    $value = trim($menimbang);
    if ($value === '') {
        return null;
    }

    if (preg_match('/^bahwa\b/i', $value)) {
        return $value;
    }
    if (preg_match('/^untuk\b/i', $value)) {
        return 'Bahwa ' . $value;
    }

    return $value;
}

function normalizeMengingat($mengingat) {
    if ($mengingat === null) {
        return null;
    }

    if (is_array($mengingat)) {
        $items = array_values(array_filter(array_map(function ($v) {
            if (!is_string($v)) {
                return null;
            }
            $t = trim($v);
            if ($t === '' || $t === '-') {
                return null;
            }
            return $t;
        }, $mengingat), function ($v) {
            return $v !== null;
        }));

        if (count($items) === 0) {
            return null;
        }

        return json_encode($items, JSON_UNESCAPED_UNICODE);
    }

    if (!is_string($mengingat)) {
        return null;
    }

    $value = trim($mengingat);
    if ($value === '' || $value === '-') {
        return null;
    }

    $decoded = json_decode($value, true);
    if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
        return normalizeMengingat($decoded);
    }

    return json_encode([$value], JSON_UNESCAPED_UNICODE);
}

function determineJabatan($emp) {
    $fungsional = trim($emp['jabatan_fungsional'] ?? '');
    $struktural = trim($emp['jabatan_struktural'] ?? '');
    $satkerKode = trim($emp['kode_satker'] ?? '');

    $isInvalid = function($val) {
        return empty($val) || strcasecmp($val, 'Tidak Ada') === 0;
    };

    if (strlen($satkerKode) === 5 && substr($satkerKode, -1) === '0') {
        $satkerKode = substr($satkerKode, 0, -1);
    }

    $suffix = ($satkerKode === '1800') ? 'BPS Provinsi' : 'BPS Kabupaten/Kota';

    $normalizeJabatan = function ($jabatan) use ($suffix) {
        if (!$jabatan) {
            return $jabatan;
        }

        if (stripos($jabatan, $suffix) !== false) {
            return $jabatan;
        }

        if (preg_match('/\bBPS\b/i', $jabatan)) {
            return trim(preg_replace('/\bBPS\b.*$/i', $suffix, $jabatan));
        }

        return trim($jabatan . ' ' . $suffix);
    };

    if (!$isInvalid($struktural)) {
        return $normalizeJabatan($struktural);
    }

    if (!$isInvalid($fungsional)) {
        return $normalizeJabatan($fungsional);
    }

    $fallback = trim($emp['jabatan'] ?? '');
    if ($isInvalid($fallback)) {
        return null;
    }
    return $normalizeJabatan($fallback);
}

function getPembuatNip($employeesList) {
    global $NURJANAH_NIP;
    if (empty($employeesList)) return null;

    foreach ($employeesList as $emp) {
        if (stripos($emp['jabatan_struktural'] ?? '', 'Kepala') !== false) {
            return $NURJANAH_NIP;
        }
    }
    return cleanNip($employeesList[0]['nip_baru'] ?? null);
}

function getSatkerKode($employeesList, $fallbackKode) {
    $normalize = function ($kode) {
        if (!$kode) return null;
        if (substr($kode, -1) === '0') {
            return substr($kode, 0, -1);
        }
        return $kode;
    };

    if (!empty($employeesList)) {
        $kode = $employeesList[0]['kode_satker'] ?? null;
        if ($kode) return $normalize($kode);
    }
    if ($fallbackKode) return $normalize($fallbackKode);
    return null;
}

function extractPembebanan($isPembebanan, $pembebanan) {
    if ($isPembebanan != 1 || empty($pembebanan)) return null;
    if ($pembebanan === '["-"]' || $pembebanan === '["Tidak"]' || $pembebanan === '') return null;
    $pembebanan = trim($pembebanan);
    $decoded = json_decode($pembebanan, true);
    if (is_array($decoded) && !empty($decoded[0])) return $decoded[0];
    return $pembebanan ?: null;
}

function splitAnggaran($pembebanan) {
    if (!$pembebanan) {
        return [null, null];
    }
    $pembebanan = trim($pembebanan);
    if (preg_match('/^\[(.*)\]$/', $pembebanan, $matches)) {
        $pembebanan = $matches[1];
    }
    $pembebanan = trim($pembebanan, '"\'');
    $parts = explode(' ', $pembebanan);
    if (count($parts) >= 2) {
        $sumber = $parts[0];
        $kode = implode(' ', array_slice($parts, 1));
        return [$sumber, $kode];
    }
    return [$pembebanan, $pembebanan];
}

function mapStatus($status) {
    $map = [6 => 'draft', 7 => 'submit', 8 => 'approve', 9 => 'created'];
    return $map[$status] ?? 'draft';
}

function mapSumberAnggaran($source) {
    if (!$source) {
        return 'BPS Provinsi';
    }
    if ($source === 'GG' || preg_match('/^GG\\./', $source)) {
        return 'BPS Provinsi';
    }
    if (preg_match('/^\\d/', $source)) {
        return 'BPS Kabupaten/Kota';
    }
    return 'Lainnya';
}

function cleanDate($date) {
    if (!$date) return null;
    if (strpos($date, ' ') !== false) return explode(' ', $date)[0];
    return $date;
}

function standardizeOutputKegiatan($value) {
    if (!$value) return 'Lainnya';
    $lower = strtolower(trim($value));
    if (stripos($lower, 'laporan') !== false) return 'Laporan';
    if (stripos($lower, 'sertifikat') !== false) return 'Sertifikat';
    if (stripos($lower, 'bahan') !== false && stripos($lower, 'materi') !== false) return 'Bahan Materi';
    return 'Lainnya';
}

function truncateString($value, $max) {
    if ($value === null) return null;
    if (strlen($value) > $max) return substr($value, 0, $max);
    return $value;
}

function normalizeDate($value) {
    if (!$value) return null;
    if (preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}( [0-9]{2}:[0-9]{2}:[0-9]{2})?$/', $value)) {
        return $value;
    }
    return null;
}

function isValidUuid($value) {
    return $value !== null && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $value);
}

function makeSlugFromId($id) {
    if (preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $id)) {
        return $id;
    }
    return generateUuidV7();
}

function generateUuidV7() {
    $data = random_bytes(16);
    $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
    $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
    $hex = bin2hex($data);

    return substr($hex, 0, 8) . '-' .
        substr($hex, 8, 4) . '-' .
        substr($hex, 12, 4) . '-' .
        substr($hex, 16, 4) . '-' .
        substr($hex, 20, 12);
}

function cleanNip($nip) {
    if (!$nip) return null;
    return trim($nip, " \t\n\r\0\x0B");
}

echo "\nGenerating Template_Permohonan.csv...\n";

$fp = fopen($outputDir . '/Template_Permohonan.csv', 'w');
fputcsv($fp, [
    'id',
    'satuan_kerja_kode',
    'slug',
    'judul',
    'tujuan_kegiatan',
    'output_kegiatan',
    'sumber_anggaran',
    'kode_anggaran',
    'pembuat_nip_baru',
    'status',
    'submitted_by_nip_baru',
    'submitted_at',
    'approved_by_nip_baru',
    'approved_at',
    'generated_by_nip_baru',
    'generated_at',
    'menimbang',
    'mengingat',
    'created_at',
    'updated_at',
]);

$count = 0;
foreach ($requests as $ar) {
    $reqId = $ar['id'];
    $list = $empByRequest[$reqId] ?? [];
    $user = $userById[$ar['user_created']] ?? null;
    $satkerKode = getSatkerKode($list, $user['kode_satker'] ?? null);
    $pembuat = cleanNip(getPembuatNip($list));
    if (!$pembuat) continue;

    $statusNum = (int) ($ar['status'] ?? 6);
    $status = mapStatus($statusNum);
    $isNonDraft = ($status !== 'draft');
    $submittedBy = $isNonDraft ? $pembuat : null;
    $submittedAt = $isNonDraft ? ($ar['created_at'] ?? null) : null;
    $approvedBy = $isNonDraft ? determineApprovedByNip($ar['updated_at'] ?? null) : null;
    $approvedAt = $isNonDraft ? ($ar['updated_at'] ?? null) : null;
    $generatedBy = $isNonDraft ? $submittedBy : null;
    $generatedAt = $isNonDraft ? ($ar['updated_at'] ?? null) : null;

    $menimbang = $ar['menimbang'] ?? null;
    $mengingat = $ar['mengingat'] ?? null;
    $menimbang = is_string($menimbang) ? trim($menimbang) : $menimbang;
    $mengingat = is_string($mengingat) ? trim($mengingat) : $mengingat;
    if ($menimbang === '') {
        $menimbang = null;
    }
    if ($mengingat === '' || $mengingat === '-') {
        $mengingat = null;
    }
    if (($menimbang === null && $mengingat === null) && isset($additionByRequest[$reqId])) {
        $menimbang = $additionByRequest[$reqId]['menimbang'] ?? null;
        $mengingat = $additionByRequest[$reqId]['mengingat'] ?? null;
    }

    $anggaran = extractPembebanan($ar['is_pembebanan'], $ar['pembebanan']);
    $outputKegiatan = standardizeOutputKegiatan($ar['tanggungjawab_kinerja'] ?? null);

    fputcsv($fp, [
        $ar['id'],
        $satkerKode,
        makeSlugFromId($ar['id']),
        $ar['judul'],
        $ar['tujuan_penugasan'],
        $outputKegiatan,
        mapSumberAnggaran($anggaran),
        $anggaran,
        $pembuat,
        $status,
        $submittedBy,
        $submittedAt,
        $approvedBy,
        $approvedAt,
        $generatedBy,
        $generatedAt,
        normalizeMenimbang($menimbang),
        normalizeMengingat($mengingat),
        $ar['created_at'],
        $ar['updated_at'],
    ]);
    $count++;
}
fclose($fp);
echo "  → $count records\n";

echo "Generating Template_Permohonan_Pelaksana.csv...\n";

$fp = fopen($outputDir . '/Template_Permohonan_Pelaksana.csv', 'w');
fputcsv($fp, ['permohonan_id', 'nip_nik', 'tipe_pelaksana', 'jabatan', 'pangkat_golongan', 'satuan_kerja_kode', 'is_ketua_tim', 'tgl_berangkat', 'tgl_pulang', 'lokasi_tujuan']);

$count = 0;
foreach ($requestEmployees as $re) {
    $emp = $empById[$re['executor_id']] ?? null;
    $nip = cleanNip($emp['nip_baru'] ?? null);
    if (!$emp || !$nip) continue;

    $pangkat = $emp['pangkat'] ?? '';
    $golongan = $emp['golongan'] ?? '';
    $pangkatGolongan = trim($pangkat . ($golongan ? " ($golongan)" : ""));

    $permohonanId = $re['assignment_request_id'];
    $ketuaNip = $ketuaNipByRequest[$permohonanId] ?? null;

     fputcsv($fp, [
         $permohonanId,
         $nip,
         'Organik',
         determineJabatan($emp),
         $pangkatGolongan ?: null,
         getSatkerKode([$emp], null),
         ($ketuaNip && $nip === $ketuaNip) ? 1 : 0,
         cleanDate($re['tgl_berangkat']) ?: '1970-01-01',
         cleanDate($re['tgl_kembali']) ?: '1970-01-01',
         $re['lokasi_tugas'] ?: '-',
     ]);
    $count++;
}
fclose($fp);
echo "  → $count records\n";

echo "Generating Template_Surat_Tugas.csv...\n";

$fp = fopen($outputDir . '/Template_Surat_Tugas.csv', 'w');
fputcsv($fp, ['id', 'satuan_kerja_kode', 'permohonan_id', 'slug', 'no_surat', 'tgl_surat', 'judul', 'tujuan_kegiatan', 'output_kegiatan', 'deskripsi', 'lokasi_tujuan', 'tgl_berangkat', 'tgl_pulang', 'sumber_anggaran', 'kode_anggaran', 'file_path', 'pembuat_nip_baru', 'status', 'created_at', 'updated_at']);

$count = 0;
foreach ($letters as $al) {
    $letterId = $al['id'];
    $list = $empByLetter[$letterId] ?? [];
    $user = $userById[$al['user_created']] ?? null;
    $satkerKode = getSatkerKode($list, $user['kode_satker'] ?? null);
    $pembuat = cleanNip(getPembuatNip($list));
    if (!$pembuat) continue;

    $anggaranValue = extractPembebanan($al['is_pembebanan'], $al['pembebanan']);
    $anggaran = is_string($anggaranValue) ? splitAnggaran($anggaranValue) : [null, null];
    $reqId = $al['assignment_request_id'] ?? null;
    $outputKegiatan = $reqId ? ($outputByRequest[$reqId] ?? 'Lainnya') : 'Lainnya';

    $filePath = null;
    if ($al['is_ettd'] == 1 && !empty($al['ettd_id'])) {
        $safeNoSurat = str_replace(['/', '\\'], '-', $al['no_surat_full']);
        $filePath = "perjadin/surat-tugas/Surat Tugas_{$safeNoSurat}.pdf";
    }

      fputcsv($fp, [
          $letterId,
          $satkerKode,
          isValidUuid($al['assignment_request_id']) ? $al['assignment_request_id'] : '',
          makeSlugFromId($letterId),
          truncateString($al['no_surat_full'], 100),
          normalizeDate($al['tgl_surat']) ?: '1970-01-01',
          truncateString($al['judul'], 255),
          truncateString($al['tujuan_tugas'], 2000),
          $outputKegiatan,
          '',
          truncateString($al['lokasi_tugas'], 255),
          normalizeDate($al['tgl_berangkat']) ?: '1970-01-01',
          normalizeDate($al['tgl_kembali']) ?: '1970-01-01',
    mapSumberAnggaran($anggaran[0]),
    $anggaran[1] ?? '',
          $filePath,
          $pembuat,
          1,
          normalizeDate($al['created_at']) ?: date('Y-m-d H:i:s'),
          normalizeDate($al['updated_at']) ?: date('Y-m-d H:i:s'),
      ]);
    $count++;
}
fclose($fp);
echo "  → $count records\n";

echo "Generating Template_Surat_Tugas_Additions.csv...\n";

$fp = fopen($outputDir . '/Template_Surat_Tugas_Additions.csv', 'w');
fputcsv($fp, ['surat_tugas_id', 'menimbang', 'mengingat', 'created_at', 'updated_at']);

$count = 0;
foreach ($letters as $al) {
    $assignmentRequestId = trim($al['assignment_request_id'] ?? '');
    if ($assignmentRequestId !== '' && isValidUuid($assignmentRequestId)) {
        continue;
    }

    $menimbang = $al['menimbang'] ?? null;
    $mengingat = $al['mengingat'] ?? null;

    $menimbang = normalizeMenimbang($menimbang);
    $mengingat = normalizeMengingat($mengingat);

    if ($menimbang === '' || $menimbang === null) {
        $menimbang = null;
    }
    if ($mengingat === '' || $mengingat === null) {
        $mengingat = null;
    }

    if ($menimbang === null && $mengingat === null) {
        continue;
    }

    fputcsv($fp, [
        $al['id'],
        $menimbang,
        $mengingat,
        $al['created_at'] ?: date('Y-m-d H:i:s'),
        $al['updated_at'] ?: date('Y-m-d H:i:s'),
    ]);
    $count++;
}
fclose($fp);
echo "  → $count records\n";

echo "Generating Template_Surat_Tugas_Pelaksana.csv...\n";

$fp = fopen($outputDir . '/Template_Surat_Tugas_Pelaksana.csv', 'w');
fputcsv($fp, ['surat_tugas_id', 'nip_nik', 'tipe_pelaksana', 'jabatan', 'pangkat_golongan', 'satuan_kerja_kode', 'is_ketua_tim', 'status_kehadiran', 'created_at', 'updated_at']);

$count = 0;
foreach ($letterEmployees as $le) {
    $emp = $empById[$le['employee_id']] ?? null;
    $nip = cleanNip($emp['nip_baru'] ?? null);
    if (!$emp || !$nip) continue;

    $pangkat = $emp['pangkat'] ?? '';
    $golongan = $emp['golongan'] ?? '';
    $pangkatGolongan = trim($pangkat . ($golongan ? " ($golongan)" : ""));
    $suratTugasId = $le['assignment_letter_id'];
    $ketuaNip = $ketuaNipByLetter[$suratTugasId] ?? null;

    fputcsv($fp, [
        $suratTugasId,
        $nip,
        'Organik',
        determineJabatan($emp),
        $pangkatGolongan ?: null,
        getSatkerKode([$emp], null),
        ($ketuaNip && $nip === $ketuaNip) ? 1 : 0,
        1,
        $le['created_at'] ?: date('Y-m-d H:i:s'),
        $le['updated_at'] ?: date('Y-m-d H:i:s'),
    ]);
    $count++;
}
fclose($fp);
echo "  → $count records\n";

echo "Generating Template_Laporan.csv...\n";

$fp = fopen($outputDir . '/Template_Laporan.csv', 'w');
fputcsv($fp, [
    'id',
    'surat_tugas_id',
    'slug',
    'pembuat_laporan_nip_baru',
    'ketua_tim_nip_baru',
    'agenda',
    'daftar_pejabat',
    'status_laporan',
    'approval_by_nip_baru',
    'approval_at',
    'file_path',
    'kwitansi_path',
    'created_at',
    'updated_at',
]);

$count = 0;
foreach ($letters as $al) {
    $anggaran = extractPembebanan($al['is_pembebanan'], $al['pembebanan']);
    if (empty($anggaran)) {
        continue;
    }

    $laporanId = generateUuidV7();
    $slug = generateUuidV7();

    fputcsv($fp, [
        $laporanId,
        $al['id'],
        $slug,
        '',
        '',
        '',
        '',
        'draft',
        '',
        '',
        '',
        '',
        $al['created_at'] ?: date('Y-m-d H:i:s'),
        $al['updated_at'] ?: date('Y-m-d H:i:s'),
    ]);
    $count++;
}

fclose($fp);
echo "  → $count records\n";

echo "\n✅ All CSV files generated successfully in: $outputDir\n";
