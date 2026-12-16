<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\SaveConfigRequest;
use App\Models\Config;
use App\Services\Master\ConfigService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * Controller untuk mengelola Master Konfigurasi Sistem.
 * Bertindak sebagai Thin Controller mendelegasikan logika ke ConfigService.
 */
class ConfigController extends Controller
{
    public const AVAILABLE_KEYS = [
        'FILTER_TAHUN' => [
            'label' => 'Filter Tahun',
            'description' => 'Daftar tahun yang tersedia pada filter (mis. [2023,2024,2025,2026])',
            'type' => 'array',
        ],
        'SURTUG_MENGINGAT' => [
            'label' => 'Surat Tugas Mengingat',
            'description' => 'Dasar hukum yang digunakan secara default pada surat tugas',
            'type' => 'array',
        ],
        'CHANGE_LOGS' => [
            'label' => 'Log Perubahan',
            'description' => 'Daftar changelog aplikasi dalam format JSON array. Setiap item: { version, date, changes: [{ type, description }] }',
            'type' => 'json',
        ],
        'APP_THEME' => [
            'label' => 'Tema Aplikasi Global',
            'description' => 'Konfigurasi tema bawaan aplikasi global (color_theme, mode, sidebar_style) untuk semua pengguna',
            'type' => 'json',
        ],
    ];

    protected ConfigService $service;

    public function __construct(ConfigService $service)
    {
        $this->service = $service;
    }

    /**
     * Menampilkan daftar konfigurasi.
     */
    public function index(Request $request): JsonResponse
    {
        $baseQuery = Config::query();

        if ($request->filled('satuan_kerja_kode')) {
            $baseQuery->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->filled('key')) {
            $baseQuery->whereRaw('UPPER(`key`) = ?', [strtoupper($request->key)]);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $baseQuery->where(function ($q) use ($search) {
                $q->where('key', 'like', "%{$search}%")
                    ->orWhereHas('satuanKerja', function ($sq) use ($search) {
                        $sq->where('nama', 'like', "%{$search}%");
                    });
            });
        }

        // Hitung ringkasan konfigurasi terisi vs kosong berdasarkan nilai kolom value
        $nonEmptyCondition = "value IS NOT NULL AND TRIM(CAST(value AS CHAR)) NOT IN ('', 'null', '[]', '{}', '\"\"')";
        $stats = (clone $baseQuery)->selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN {$nonEmptyCondition} THEN 1 ELSE 0 END) as terisi,
            SUM(CASE WHEN NOT ({$nonEmptyCondition}) THEN 1 ELSE 0 END) as kosong
        ")->first();

        $summary = [
            'total' => (int) ($stats->total ?? 0),
            'terisi' => (int) ($stats->terisi ?? 0),
            'kosong' => (int) ($stats->kosong ?? 0),
        ];

        $query = (clone $baseQuery)->with('satuanKerja');
        $statusIsi = $request->query('status_isi');
        if ($statusIsi === 'terisi') {
            $query->whereRaw($nonEmptyCondition);
        } elseif ($statusIsi === 'kosong') {
            $query->whereRaw("NOT ({$nonEmptyCondition})");
        }

        $perPage = (int) $request->query('per_page', 15);
        $data = $query->latest()->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $data,
            'summary' => $summary,
            'available_keys' => self::AVAILABLE_KEYS,
        ]);
    }

    /**
     * Menyimpan konfigurasi baru atau update jika key & satker sudah ada.
     */
    public function store(SaveConfigRequest $request): JsonResponse
    {
        $config = $this->service->saveConfig($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Config saved successfully',
            'data' => $config->load('satuanKerja'),
        ], 201);
    }

    /**
     * Menampilkan detail konfigurasi.
     */
    public function show(int $id): JsonResponse
    {
        $config = $this->service->findById($id);
        if (! $config) {
            return response()->json([
                'status' => 'error',
                'message' => 'Config not found',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $config,
        ]);
    }

    /**
     * Memperbarui konfigurasi berdasarkan ID.
     */
    public function update(SaveConfigRequest $request, int $id): JsonResponse
    {
        $config = $this->service->findById($id);
        if (! $config) {
            return response()->json([
                'status' => 'error',
                'message' => 'Config not found',
            ], 404);
        }

        $updated = $this->service->updateById($config, $request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Config updated successfully',
            'data' => $updated->load('satuanKerja'),
        ]);
    }

    /**
     * Menghapus konfigurasi.
     */
    public function destroy(int $id): JsonResponse
    {
        $config = $this->service->findById($id);
        if (! $config) {
            return response()->json([
                'status' => 'error',
                'message' => 'Config not found',
            ], 404);
        }

        $this->service->delete($config);

        return response()->json([
            'status' => 'success',
            'message' => 'Config deleted successfully',
        ]);
    }

    /**
     * Daftar key konfigurasi yang tersedia.
     */
    public function lookup(): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => self::AVAILABLE_KEYS,
        ]);
    }

    /**
     * Mengambil nilai konfigurasi berdasarkan key dan opsional satuan_kerja_kode.
     */
    public function getByKey(Request $request, string $key): JsonResponse
    {
        $normalizedKey = strtoupper($key);
        $satuanKerjaKode = $request->query('satuan_kerja_kode');
        $value = Config::getValue($normalizedKey, $satuanKerjaKode);

        return response()->json([
            'status' => 'success',
            'data' => [
                'key' => $normalizedKey,
                'value' => $value,
            ],
        ]);
    }
}
