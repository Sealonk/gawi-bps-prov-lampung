<?php

namespace App\Http\Controllers\Master;

use App\Exports\PegawaiExport;
use App\Http\Controllers\Controller;
use App\Imports\PegawaiImport;
use App\Models\Pegawai;
use App\Models\SatuanKerja;
use App\Models\TimKerja;
use App\Services\AktivitasService;
use App\Support\MasterDataAccess;
use App\Support\RoleGroups;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;

class PegawaiController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Pegawai::with(['satuanKerja', 'timKerja']);
        $user = $request->user();
        $isAdmin = MasterDataAccess::isAdmin($user);
        $isOpKeuangan = MasterDataAccess::isOperatorKeuangan($user);

        // Role non-admin hanya melihat pegawai dengan status aktif
        if (! $isAdmin) {
            $query->where('status', true);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('nip_baru', 'like', "%{$search}%")
                    ->orWhere('nip_lama', 'like', "%{$search}%")
                    ->orWhere('email_bps', 'like', "%{$search}%")
                    ->orWhere('email_personal', 'like', "%{$search}%");
            });
        }

        // Operator keuangan dikunci pada satuan kerjanya sendiri
        if ($isOpKeuangan) {
            $userSatker = MasterDataAccess::resolveUserSatkerKode($user);
            if ($userSatker) {
                $query->where('satuan_kerja_kode', $userSatker);
            }
        } elseif ($request->filled('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->filled('tim_kerja_kode')) {
            $query->where('tim_kerja_kode', $request->tim_kerja_kode);
        }

        if ($request->filled('tim_kerja_id')) {
            $timKerjaKode = TimKerja::whereKey($request->tim_kerja_id)->value('kode');
            if ($timKerjaKode) {
                $query->where('tim_kerja_kode', $timKerjaKode);
            } else {
                $query->whereNull('tim_kerja_kode');
            }
        }

        // Hitung ringkasan status pegawai sebelum filter status admin diterapkan
        $stats = (clone $query)->selectRaw('
            COUNT(*) as total,
            SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) as aktif,
            SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END) as nonaktif
        ')->first();

        $summary = [
            'total' => (int) ($stats->total ?? 0),
            'aktif' => (int) ($stats->aktif ?? 0),
            'nonaktif' => (int) ($stats->nonaktif ?? 0),
        ];

        if ($isAdmin && $request->filled('status')) {
            $query->where('status', $request->boolean('status'));
        }

        $perPage = (int) $request->query('per_page', $request->query('limit', 10));
        $sortBy = $request->query('sort_by');
        $sortOrder = strtolower($request->query('sort_order', 'asc')) === 'desc' ? 'desc' : 'asc';

        if ($sortBy && in_array($sortBy, ['nip_baru', 'nama', 'jabatan', 'email_bps', 'status', 'satuan_kerja_kode'])) {
            $query->orderBy($sortBy, $sortOrder);
        } else {
            $query->orderByRaw('satuan_kerja_kode IS NULL asc')
                ->orderBy('satuan_kerja_kode', 'asc')
                ->orderByRaw('nip_baru IS NULL asc')
                ->orderBy('nip_baru', 'asc');
        }

        $pegawais = $query->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $pegawais,
            'summary' => $summary,
        ]);
    }

    /**
     * Proxy foto profil pegawai berdasarkan nip_baru (menggunakan foto_url Wawai)
     * agar aman terhadap mixed-content HTTPS dan blokir CORP lintas domain.
     */
    public function foto(string $nipBaru)
    {
        $pegawai = Pegawai::select(['id', 'nip_baru', 'foto_url'])
            ->where('nip_baru', $nipBaru)
            ->first();

        if (! $pegawai) {
            abort(404);
        }

        $url = $pegawai->foto_url ?: (AktivitasService::getFotoMap()[$pegawai->nip_baru] ?? null);
        if (! $url) {
            abort(404);
        }

        $binary = AktivitasService::fetchFotoBinary($url);
        if (! $binary) {
            // Jika signed URL lama di DB kedaluwarsa, coba ambil URL terbaru dari peta Wawai
            $freshUrl = AktivitasService::getFotoMap()[$pegawai->nip_baru] ?? null;
            if ($freshUrl && $freshUrl !== $url) {
                $binary = AktivitasService::fetchFotoBinary($freshUrl);
                if ($binary) {
                    $pegawai->update(['foto_url' => $freshUrl]);
                }
            }
        }

        if (! $binary) {
            abort(404);
        }

        return response($binary['body'], 200, [
            'Content-Type' => $binary['content_type'],
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    public function lookup(Request $request)
    {
        $query = Pegawai::with(['satuanKerja', 'timKerja']);
        if ($request->filled('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }
        if ($request->filled('tim_kerja_kode')) {
            $query->where('tim_kerja_kode', $request->tim_kerja_kode);
        }
        if ($request->filled('tim_kerja_id')) {
            $timKerjaKode = TimKerja::whereKey($request->tim_kerja_id)->value('kode');
            if ($timKerjaKode) {
                $query->where('tim_kerja_kode', $timKerjaKode);
            } else {
                $query->whereNull('tim_kerja_kode');
            }
        }
        $activeOnly = $request->has('active_only')
            ? $request->boolean('active_only', false)
            : true;
        if ($activeOnly) {
            $query->where('status', true);
        }
        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('nama', 'like', "%{$s}%")
                    ->orWhere('nama_gelar', 'like', "%{$s}%")
                    ->orWhere('nip_baru', 'like', "%{$s}%")
                    ->orWhere('nip_lama', 'like', "%{$s}%")
                    ->orWhere('email_bps', 'like', "%{$s}%");
            });
        }
        $query->orderByRaw('satuan_kerja_kode IS NULL asc')
            ->orderBy('satuan_kerja_kode', 'asc')
            ->orderByRaw('nip_baru IS NULL asc')
            ->orderBy('nip_baru', 'asc');
        if ($request->filled('per_page')) {
            $data = $query->paginate((int) $request->per_page);
        } else {
            $data = $query->get();
        }

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }

    /**
     * Sync pegawai from Wawai API (supports server-to-server fetch and client payload).
     * - Jika tidak ada payload data: backend langsung fetch ke API Wawai (server-side, bebas CORS)
     * - Jika sudah ada (berdasarkan nip_baru): perbarui nama, satker, golongan, jabatan, nama_gelar
     * - Jika belum ada: buat record baru dan pastikan SatuanKerja terdaftar
     */
    public function sync(Request $request)
    {
        $allRows = $request->input('data');

        // Jika data tidak dikirim oleh client (atau kosong), backend langsung mengambil dari API Wawai
        if (! is_array($allRows) || empty($allRows)) {
            $apiUrl = config('services.wawai.url') ?: env('WAWAI_PEGAWAI_URL', 'https://wawai.statapps.dev/api/public/pegawai');
            $apiKey = config('services.wawai.api_key') ?: env('WAWAI_PEGAWAI_API_KEY', '');

            if (! $apiUrl || ! $apiKey) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Konfigurasi WAWAI_PEGAWAI_URL atau WAWAI_PEGAWAI_API_KEY di .env backend belum diset.',
                ], 500);
            }

            try {
                $response = Http::withoutVerifying()
                    ->withHeaders([
                        'Accept' => 'application/json',
                        'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    ])
                    ->timeout(45)
                    ->get($apiUrl, [
                        'api_key'  => $apiKey,
                        'per_page' => 1000,
                    ]);

                if (! $response->successful()) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Gagal mengambil data dari API Wawai (Status '.$response->status().').',
                    ], 502);
                }

                $json = $response->json();
                if (! is_array($json)) {
                    $ct = $response->header('Content-Type') ?: 'unknown';
                    $snippet = trim(preg_replace('/\s+/', ' ', strip_tags(substr($response->body(), 0, 300))));

                    return response()->json([
                        'status' => 'error',
                        'message' => "Respons API Wawai bukan JSON (Content-Type: {$ct}). Cuplikan: ".Str::limit($snippet, 160),
                    ], 502);
                }

                $allRows = $json['raw_data'] ?? ($json['data'] ?? []);
                if (isset($allRows['data']) && is_array($allRows['data'])) {
                    $allRows = $allRows['data'];
                }
            } catch (\Exception $e) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Gagal terhubung ke API Wawai: '.$e->getMessage(),
                ], 502);
            }
        }

        if (! is_array($allRows)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Data pegawai tidak valid atau gagal diambil.',
            ], 422);
        }

        @set_time_limit(600);
        ini_set('memory_limit', '512M');

        try {
            $totalSource = count($allRows);
            if ($totalSource === 0) {
                return response()->json([
                    'status' => 'success',
                    'message' => 'Tidak ada data pegawai dari API.',
                    'created' => 0,
                    'updated' => 0,
                    'skipped' => 0,
                    'total_source' => 0,
                ]);
            }

            DB::beginTransaction();

            $validSatkerKodes = DB::table('satuan_kerjas')->pluck('kode')->flip()->all();

            $created = 0;
            $updated = 0;
            $skipped = 0;
            $errors = [];

            foreach ($allRows as $idx => $row) {
                try {
                    if (! is_array($row) || empty($row)) {
                        $skipped++;
                        continue;
                    }

                    $nipBaru = trim((string) ($row['nip_baru'] ?? $row['nip'] ?? ''));
                    if ($nipBaru === '') {
                        $skipped++;
                        continue;
                    }

                    $namaTanpaGelar = trim((string) ($row['nama_tanpa_gelar'] ?? $row['nama'] ?? $row['nama_lengkap'] ?? ''));
                    $namaDenganGelar = trim((string) ($row['nama_gelar'] ?? $row['nama_dengan_gelar'] ?? $row['nama_lengkap_gelar'] ?? ''));
                    if ($namaDenganGelar === '' && ! empty($row['nama'])) {
                        $namaDenganGelar = trim((string) $row['nama']);
                    }
                    if ($namaTanpaGelar === '' && $namaDenganGelar !== '') {
                        $namaTanpaGelar = $namaDenganGelar;
                    }
                    if ($namaTanpaGelar === '') {
                        $skipped++;
                        $errors[] = 'Baris '.($idx + 1).': nama dan nip_baru kosong';
                        continue;
                    }

                    $satuanKerjaKode = trim((string) ($row['satuan_kerja_kode'] ?? $row['kode_satker'] ?? $row['kode_satuan_kerja'] ?? $row['kodesatker'] ?? $row['satker'] ?? ''));
                    if ($satuanKerjaKode !== '' && ! isset($validSatkerKodes[$satuanKerjaKode])) {
                        $satkerNama = trim((string) ($row['nama_satuan_kerja'] ?? $row['nama_satker'] ?? "BPS ({$satuanKerjaKode})"));
                        SatuanKerja::firstOrCreate(
                            ['kode' => $satuanKerjaKode],
                            ['nama' => $satkerNama, 'slug' => (string) Str::uuid()]
                        );
                        $validSatkerKodes[$satuanKerjaKode] = true;
                    }
                    if ($satuanKerjaKode === '' || ! isset($validSatkerKodes[$satuanKerjaKode])) {
                        $satuanKerjaKode = null;
                    }

                    $golongan = trim((string) ($row['golongan'] ?? $row['pangkat_golongan'] ?? ''));
                    if ($golongan === '') {
                        $golongan = null;
                    }

                    // Wawai mengirim "Penata / III/c" pada pangkat_tertinggi -> pisahkan nama pangkat murni
                    $rawPangkat = trim((string) ($row['pangkat'] ?? $row['pangkat_tertinggi'] ?? ''));
                    if ($rawPangkat !== '' && str_contains($rawPangkat, '/')) {
                        $parts = array_map('trim', explode('/', $rawPangkat, 2));
                        $pangkat = $parts[0] !== '' ? $parts[0] : null;
                        if ($golongan === null && ! empty($parts[1])) {
                            $golongan = $parts[1];
                        }
                    } else {
                        $pangkat = $rawPangkat !== '' ? $rawPangkat : null;
                    }

                    $jabatan = trim((string) ($row['jabatan_terkini'] ?? $row['nama_jabatan'] ?? $row['jabatan'] ?? $row['jabatan_nama'] ?? ''));
                    if ($jabatan === '') {
                        $jabatan = null;
                    }

                    $fotoUrl = trim((string) ($row['foto_url'] ?? ''));
                    $fotoUrl = $fotoUrl !== '' ? $fotoUrl : null;

                    $nipLama = trim((string) ($row['nip_lama'] ?? ''));
                    $jenisKelamin = strtoupper(trim((string) ($row['jenis_kelamin'] ?? $row['jk'] ?? 'L')));
                    if (! in_array($jenisKelamin, ['L', 'P'], true)) {
                        $jenisKelamin = 'L';
                    }

                    $existing = Pegawai::where('nip_baru', $nipBaru)->first();

                    if ($existing) {
                        $updatePayload = [
                            'nama' => $namaTanpaGelar,
                            'nama_gelar' => $namaDenganGelar !== '' ? $namaDenganGelar : null,
                            'satuan_kerja_kode' => $satuanKerjaKode,
                            'golongan' => $golongan,
                            'pangkat' => $pangkat,
                            'jabatan' => $jabatan,
                            'jenis_kelamin' => $jenisKelamin,
                            'foto_url' => $fotoUrl ?? $existing->foto_url,
                        ];
                        if ($nipLama !== '' && empty($existing->nip_lama)) {
                            $updatePayload['nip_lama'] = $nipLama;
                        }

                        $changed = false;
                        foreach ($updatePayload as $k => $v) {
                            if ($existing->$k !== $v) {
                                $changed = true;
                                break;
                            }
                        }

                        if ($changed) {
                            $existing->update($updatePayload);
                            $updated++;
                        } else {
                            $skipped++;
                        }
                    } else {
                        $emailBps = trim((string) ($row['email_bps'] ?? $row['email_kerja'] ?? $row['email'] ?? ''));
                        if ($emailBps === '') {
                            $emailBps = strtolower($nipBaru).'@pegawai.local';
                        }
                        $emailPersonal = trim((string) ($row['email_personal'] ?? ''));
                        if ($emailPersonal === '') {
                            $emailPersonal = null;
                        }
                        $nomorHp = trim((string) ($row['nomor_hp'] ?? $row['no_hp'] ?? $row['telepon'] ?? ''));
                        if ($nomorHp === '') {
                            $nomorHp = null;
                        }

                        // Hindari duplikasi email_bps jika terjadi conflict
                        $emailBps = $this->makeUniqueEmailBps($emailBps);

                        Pegawai::create([
                            'nip_baru' => $nipBaru,
                            'nip_lama' => $nipLama !== '' ? $nipLama : null,
                            'nama' => $namaTanpaGelar,
                            'nama_gelar' => $namaDenganGelar !== '' ? $namaDenganGelar : null,
                            'satuan_kerja_kode' => $satuanKerjaKode,
                            'jabatan' => $jabatan,
                            'golongan' => $golongan,
                            'pangkat' => $pangkat,
                            'jenis_kelamin' => $jenisKelamin,
                            'email_bps' => $emailBps,
                            'email_personal' => $emailPersonal,
                            'nomor_hp' => $nomorHp,
                            'foto_url' => $fotoUrl,
                            'status' => true,
                            'slug' => Str::uuid(),
                        ]);
                        $created++;
                    }
                } catch (\Throwable $e) {
                    $skipped++;
                    $errors[] = 'Baris '.($idx + 1).': '.$e->getMessage();
                }
            }

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Sinkronisasi selesai.',
                'created' => $created,
                'updated' => $updated,
                'skipped' => $skipped,
                'total_source' => $totalSource,
                'errors' => count($errors) ? array_slice($errors, 0, 50) : null,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Sinkronisasi gagal: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Generate a unique email_bps value to avoid unique constraint violation.
     */
    private function makeUniqueEmailBps(string $email): string
    {
        $base = $email;
        $i = 1;
        while (DB::table('pegawais')->where('email_bps', $base)->exists()) {
            if (str_contains($email, '@')) {
                [$name, $domain] = explode('@', $email, 2);
                $base = $name.'_'.$i.'@'.$domain;
            } else {
                $base = $email.'_'.$i;
            }
            $i++;
            if ($i > 1000) {
                break;
            }
        }
        return $base;
    }

    /**
     * Cari pegawai dari API eksternal BPS (Wawai / SIMPEG) via backend.
     * Menggunakan server-to-server request agar tidak terkendala CORS browser.
     */
    public function searchExternal(Request $request)
    {
        if (! MasterDataAccess::canManage($request->user())) {
            return MasterDataAccess::forbiddenManageResponse('pencarian API Pegawai BPS');
        }

        $query = trim((string) $request->query('query', $request->query('q', '')));
        $type = trim((string) $request->query('type', 'auto'));
        if ($query === '') {
            return response()->json([
                'status'  => 'error',
                'message' => 'Masukkan Username, Email BPS, NIP Baru, NIP Lama, atau Kode Unit untuk mencari.',
            ], 422);
        }

        // Pencarian murni menggunakan REST API Data Pegawai BPS (Keycloak Client Credentials)
        $keycloakService = app(\App\Services\Master\BpsKeycloakPegawaiService::class);
        $kc = $keycloakService->search($query, $type);
        $externalResults = $kc['results'];
        $apiError = $kc['error'];

        // Tandai apakah pegawai eksternal sudah ada di database lokal
        if (! empty($externalResults)) {
            $nips = array_filter(array_column($externalResults, 'nip_baru'));
            $existingMap = Pegawai::whereIn('nip_baru', $nips)->pluck('id', 'nip_baru')->all();
            foreach ($externalResults as &$ext) {
                $extNip = $ext['nip_baru'] ?? $ext['nip'] ?? '';
                $ext['is_existing_in_local'] = isset($existingMap[$extNip]);
            }
            unset($ext);
        }

        // Cek data di database lokal
        $localPegawais = Pegawai::with('satuanKerja')
            ->where(function ($q) use ($query) {
                $q->where('nip_baru', 'like', "%{$query}%")
                    ->orWhere('nip_lama', 'like', "%{$query}%")
                    ->orWhere('email_bps', 'like', "%{$query}%")
                    ->orWhere('nama', 'like', "%{$query}%");
            })
            ->limit(10)
            ->get();

        return response()->json([
            'status'        => 'success',
            'query'         => $query,
            'external_data' => $externalResults,
            'local_data'    => $localPegawais,
            'api_error'     => $apiError,
        ]);
    }

    /**
     * Tambah/simpan data pegawai dari hasil pencarian eksternal BPS.
     * Otomatis mendaftarkan SatuanKerja jika dari BPS luar Lampung.
     */
    public function storeFromExternal(Request $request)
    {
        if (! MasterDataAccess::canManage($request->user())) {
            return MasterDataAccess::forbiddenManageResponse('data pegawai');
        }
        $nipBaru = trim((string) ($request->input('nip_baru') ?? $request->input('nip') ?? ''));
        $nama = trim((string) ($request->input('nama') ?? $request->input('nama_tanpa_gelar') ?? ''));
        $satkerKode = trim((string) ($request->input('satuan_kerja_kode') ?? $request->input('kode_satker') ?? '1800'));
        $satkerNama = trim((string) ($request->input('nama_satuan_kerja') ?? $request->input('nama_satker') ?? ''));

        if ($nipBaru === '' || $nama === '') {
            return response()->json([
                'status'  => 'error',
                'message' => 'NIP Baru dan Nama Pegawai wajib diisi.',
            ], 422);
        }

        // Pastikan Satuan Kerja terdaftar di database agar foreign key aman
        if ($satkerKode !== '') {
            SatuanKerja::firstOrCreate(
                ['kode' => $satkerKode],
                [
                    'nama' => $satkerNama ?: "BPS ({$satkerKode})",
                    'slug' => (string) Str::uuid(),
                ]
            );
        }

        $pegawai = Pegawai::where('nip_baru', $nipBaru)->first();
        if ($pegawai) {
            $pegawai->update([
                'nama'              => $nama,
                'nama_gelar'        => $request->input('nama_gelar', $pegawai->nama_gelar),
                'satuan_kerja_kode' => $satkerKode ?: $pegawai->satuan_kerja_kode,
                'jabatan'           => $request->input('jabatan', $pegawai->jabatan),
                'golongan'          => $request->input('golongan', $pegawai->golongan),
                'pangkat'           => $request->input('pangkat', $pegawai->pangkat),
                'email_bps'         => $request->input('email_bps', $pegawai->email_bps),
                'nomor_hp'          => $request->input('nomor_hp', $pegawai->nomor_hp),
            ]);
            $isNew = false;
        } else {
            $pegawai = Pegawai::create([
                'slug'              => (string) Str::uuid(),
                'nama'              => $nama,
                'nama_gelar'        => $request->input('nama_gelar', $nama),
                'nip_baru'          => $nipBaru,
                'nip_lama'          => $request->input('nip_lama'),
                'jenis_kelamin'     => $request->input('jenis_kelamin', 'L'),
                'satuan_kerja_kode' => $satkerKode ?: '1800',
                'tim_kerja_kode'    => $request->input('tim_kerja_kode'),
                'jabatan'           => $request->input('jabatan'),
                'golongan'          => $request->input('golongan'),
                'pangkat'           => $request->input('pangkat'),
                'email_bps'         => $request->input('email_bps') ?: ($nipBaru . '@bps.go.id'),
                'email_personal'    => $request->input('email_personal'),
                'nomor_hp'          => $request->input('nomor_hp'),
                'status'            => true,
            ]);
            $isNew = true;
        }

        return response()->json([
            'status'  => 'success',
            'message' => $isNew ? "Pegawai {$nama} berhasil ditambahkan ke database lokal." : "Data pegawai {$nama} berhasil diperbarui.",
            'data'    => $pegawai->load('satuanKerja'),
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $user = $request->user();
        if (! MasterDataAccess::canManage($user)) {
            return MasterDataAccess::forbiddenManageResponse('data pegawai');
        }

        if (MasterDataAccess::isOperatorKeuangan($user)) {
            $userSatker = MasterDataAccess::resolveUserSatkerKode($user);
            if ($userSatker && (string) $request->input('satuan_kerja_kode') !== $userSatker) {
                return MasterDataAccess::forbiddenSatkerResponse('data pegawai');
            }
        }

        if ($request->filled('satuan_kerja_kode')) {
            $kodeSatker = $request->satuan_kerja_kode;
            if (! SatuanKerja::where('kode', $kodeSatker)->exists()) {
                SatuanKerja::create([
                    'kode' => $kodeSatker,
                    'nama' => $request->input('nama_satuan_kerja', "BPS ({$kodeSatker})"),
                    'slug' => (string) Str::uuid(),
                ]);
            }
        }
        $messages = [
            'satuan_kerja_kode.required' => 'Satuan Kerja wajib dipilih.',
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'tim_kerja_id.exists' => 'Tim Kerja tidak valid.',
            'nama.required' => 'Nama Pegawai wajib diisi.',
            'jenis_kelamin.required' => 'Jenis Kelamin wajib dipilih.',
            'nip_baru.unique' => 'NIP Baru sudah digunakan.',
            'email_bps.required' => 'Email BPS wajib diisi.',
            'email_bps.unique' => 'Email BPS sudah digunakan.',
            'email_bps.email' => 'Format Email BPS tidak valid.',
        ];

        $validator = Validator::make($request->all(), [
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'tim_kerja_id' => 'nullable|exists:tim_kerjas,id',
            'tim_kerja_kode' => 'nullable|exists:tim_kerjas,kode',
            'nama' => 'required|string|max:255',
            'nama_gelar' => 'nullable|string',
            'jenis_kelamin' => 'required|in:L,P',
            'nip_baru' => 'nullable|string|max:50|unique:pegawais,nip_baru',
            'nip_lama' => 'nullable|string|max:50',
            'email_bps' => 'required|email|max:255|unique:pegawais,email_bps',
            'email_personal' => 'nullable|email|max:255',
            'nomor_hp' => 'nullable|string|max:20',
            'jabatan' => 'nullable|string|max:255',
            'golongan' => 'nullable|string|max:50',
            'pangkat' => 'nullable|string|max:100',
            'status' => 'boolean',
        ], $messages);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            DB::beginTransaction();

            $timKerjaKode = null;
            if ($request->filled('tim_kerja_kode')) {
                $timKerjaKode = $request->tim_kerja_kode;
            } elseif ($request->filled('tim_kerja_id')) {
                $timKerjaKode = TimKerja::whereKey($request->tim_kerja_id)->value('kode');
            }

            $pegawai = Pegawai::create([
                'satuan_kerja_kode' => $request->satuan_kerja_kode,
                'tim_kerja_kode' => $timKerjaKode,
                'slug' => Str::uuid(),
                'nama' => $request->nama,
                'nama_gelar' => $request->nama_gelar,
                'jenis_kelamin' => $request->jenis_kelamin,
                'nip_baru' => $request->nip_baru,
                'nip_lama' => $request->nip_lama,
                'email_bps' => $request->email_bps,
                'email_personal' => $request->email_personal,
                'nomor_hp' => $request->nomor_hp,
                'jabatan' => $request->jabatan,
                'golongan' => $request->golongan,
                'pangkat' => $request->pangkat,
                'status' => $request->status ?? true,
            ]);

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Pegawai berhasil ditambahkan',
                'data' => $pegawai->load(['satuanKerja', 'timKerja']),
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menambahkan Pegawai: '.$e->getMessage(),
            ], 500);
        }
    }

    public function import(Request $request)
    {
        if (! MasterDataAccess::canManage($request->user())) {
            return MasterDataAccess::forbiddenManageResponse('impor data pegawai');
        }

        $validator = Validator::make($request->all(), [
            'file' => 'required|mimes:xlsx,csv,xls|max:2048',
        ], [
            'file.required' => 'File import wajib diunggah.',
            'file.mimes' => 'Format file harus xlsx, xls, atau csv.',
            'file.max' => 'Ukuran file maksimal 2MB.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            DB::beginTransaction();
            $import = new PegawaiImport;
            Excel::import($import, $request->file('file'));

            if (count($import->errors) > 0) {
                DB::rollBack();

                return response()->json([
                    'status' => 'error',
                    'message' => 'Gagal import data. Terdapat kesalahan validasi.',
                    'errors' => $import->errors,
                ], 422);
            }

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Import berhasil. '.$import->importedCount.' data diproses.',
            ]);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Gagal import data: '.$e->getMessage(),
            ], 500);
        }
    }

    public function export(Request $request)
    {
        if (! MasterDataAccess::canManage($request->user())) {
            return MasterDataAccess::forbiddenManageResponse('ekspor data pegawai');
        }

        try {
            // Default columns
            $defaultColumns = ['nama_satuan_kerja', 'nama_tim_kerja', 'nama', 'nama_gelar', 'jenis_kelamin', 'nip_baru', 'nip_lama', 'email_bps', 'email_personal', 'nomor_hp', 'jabatan', 'golongan', 'pangkat', 'status'];

            // Get dynamic columns (support both query param and body)
            $columns = $request->input('columns');

            if ($columns) {
                // If columns is sent as array (POST body), use it directly. If string (GET query), decode it.
                $decodedColumns = is_array($columns) ? $columns : json_decode($columns, true);

                if (json_last_error() === JSON_ERROR_NONE && is_array($decodedColumns)) {
                    // Whitelist valid columns
                    $allowedColumns = ['nama_satuan_kerja', 'nama_tim_kerja', 'nama', 'nama_gelar', 'jenis_kelamin', 'nip_baru', 'nip_lama', 'email_bps', 'email_personal', 'nomor_hp', 'jabatan', 'golongan', 'pangkat', 'status'];
                    $selectedColumns = array_intersect($decodedColumns, $allowedColumns);

                    if (! empty($selectedColumns)) {
                        $defaultColumns = $selectedColumns;
                    }
                }
            }

            return Excel::download(new PegawaiExport($defaultColumns, $request), 'pegawai_'.date('Y-m-d_H-i-s').'.xlsx');
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal export data: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $pegawai = Pegawai::with(['satuanKerja'])->where('slug', $id)->first();

        if (! $pegawai) {
            $pegawai = Pegawai::with(['satuanKerja'])->find($id);
        }

        if (! $pegawai) {
            return response()->json([
                'status' => 'error',
                'message' => 'Pegawai not found',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $pegawai,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $user = $request->user();
        if (! MasterDataAccess::canManage($user)) {
            return MasterDataAccess::forbiddenManageResponse('data pegawai');
        }

        $pegawai = Pegawai::where('slug', $id)->first();

        if (! $pegawai) {
            $pegawai = Pegawai::find($id);
        }

        if (! $pegawai) {
            return response()->json([
                'status' => 'error',
                'message' => 'Pegawai not found',
            ], 404);
        }

        if (MasterDataAccess::isOperatorKeuangan($user)) {
            $userSatker = MasterDataAccess::resolveUserSatkerKode($user);
            if ($userSatker && (string) $pegawai->satuan_kerja_kode !== $userSatker) {
                return MasterDataAccess::forbiddenSatkerResponse('data pegawai');
            }
        }

        $validator = Validator::make($request->all(), [
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'tim_kerja_id' => 'nullable|exists:tim_kerjas,id',
            'tim_kerja_kode' => 'nullable|exists:tim_kerjas,kode',
            'nama' => 'required|string|max:255',
            'nama_gelar' => 'nullable|string',
            'jenis_kelamin' => 'required|in:L,P',
            'nip_baru' => 'nullable|string|max:50|unique:pegawais,nip_baru,'.$pegawai->id,
            'nip_lama' => 'nullable|string|max:50',
            'email_bps' => 'required|email|max:255|unique:pegawais,email_bps,'.$pegawai->id,
            'email_personal' => 'nullable|email|max:255',
            'nomor_hp' => 'nullable|string|max:20',
            'jabatan' => 'nullable|string|max:255',
            'golongan' => 'nullable|string|max:50',
            'pangkat' => 'nullable|string|max:100',
            'status' => 'boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            DB::beginTransaction();

            $timKerjaKode = null;
            if ($request->filled('tim_kerja_kode')) {
                $timKerjaKode = $request->tim_kerja_kode;
            } elseif ($request->filled('tim_kerja_id')) {
                $timKerjaKode = TimKerja::whereKey($request->tim_kerja_id)->value('kode');
            }

            $pegawai->update([
                'satuan_kerja_kode' => $request->satuan_kerja_kode,
                'tim_kerja_kode' => $timKerjaKode,
                'nama' => $request->nama,
                'nama_gelar' => $request->nama_gelar,
                'jenis_kelamin' => $request->jenis_kelamin,
                'nip_baru' => $request->nip_baru,
                'nip_lama' => $request->nip_lama,
                'email_bps' => $request->email_bps,
                'email_personal' => $request->email_personal,
                'nomor_hp' => $request->nomor_hp,
                'jabatan' => $request->jabatan,
                'golongan' => $request->golongan,
                'pangkat' => $request->pangkat,
                'status' => $request->status ?? $pegawai->status,
            ]);

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Pegawai updated successfully',
                'data' => $pegawai->load(['satuanKerja', 'timKerja']),
            ]);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update pegawai: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, string $id)
    {
        $user = $request->user();
        if (! MasterDataAccess::canManage($user)) {
            return MasterDataAccess::forbiddenManageResponse('data pegawai');
        }

        $pegawai = Pegawai::where('slug', $id)->first();

        if (! $pegawai) {
            $pegawai = Pegawai::find($id);
        }

        if (! $pegawai) {
            return response()->json([
                'status' => 'error',
                'message' => 'Pegawai not found',
            ], 404);
        }

        if (MasterDataAccess::isOperatorKeuangan($user)) {
            $userSatker = MasterDataAccess::resolveUserSatkerKode($user);
            if ($userSatker && (string) $pegawai->satuan_kerja_kode !== $userSatker) {
                return MasterDataAccess::forbiddenSatkerResponse('data pegawai');
            }
        }

        try {
            $pegawai->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'Pegawai deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete pegawai: '.$e->getMessage(),
            ], 500);
        }
    }
}
