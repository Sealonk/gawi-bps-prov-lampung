<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\SavePerjadinJabatanRequest;
use App\Models\PerjadinJabatan;
use App\Services\Master\PerjadinJabatanService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * Controller untuk mengelola Master Jabatan Perjadin.
 * Bertindak sebagai Thin Controller mendelegasikan logika ke PerjadinJabatanService.
 */
class PerjadinJabatanController extends Controller
{
    protected PerjadinJabatanService $service;

    public function __construct(PerjadinJabatanService $service)
    {
        $this->service = $service;
    }

    /**
     * Menampilkan daftar jabatan perjadin.
     */
    public function index(Request $request): JsonResponse
    {
        $baseQuery = PerjadinJabatan::query();

        if ($request->filled('satuan_kerja_kode')) {
            $baseQuery->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->filled('tahun')) {
            $baseQuery->where('tahun', $request->tahun);
        }

        // Hitung ringkasan status jabatan perjadin sebelum filter status diterapkan
        $stats = (clone $baseQuery)->selectRaw('
            COUNT(*) as total,
            SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) as aktif,
            SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END) as nonaktif
        ')->first();

        $summary = [
            'total' => (int) ($stats->total ?? 0),
            'aktif' => (int) ($stats->aktif ?? 0),
            'nonaktif' => (int) ($stats->nonaktif ?? 0),
        ];

        $query = (clone $baseQuery)->with(['satuanKerja', 'kpa', 'ppkPpis', 'ppkDukman', 'bendahara']);

        if ($request->filled('status')) {
            $query->where('status', $request->boolean('status'));
        }

        $perPage = (int) $request->query('per_page', 10);
        $data = $query->latest()->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $data,
            'summary' => $summary,
        ]);
    }

    /**
     * Menyimpan data jabatan perjadin baru.
     */
    public function store(SavePerjadinJabatanRequest $request): JsonResponse
    {
        $jabatan = $this->service->create($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Berhasil menambah data jabatan perjadin',
            'data' => $jabatan,
        ]);
    }

    /**
     * Menampilkan detail jabatan perjadin.
     */
    public function show(string $id): JsonResponse
    {
        $jabatan = $this->service->findById($id);
        if (! $jabatan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Data tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $jabatan,
        ]);
    }

    /**
     * Memperbarui data jabatan perjadin.
     */
    public function update(SavePerjadinJabatanRequest $request, string $id): JsonResponse
    {
        $jabatan = $this->service->findById($id);
        if (! $jabatan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Data tidak ditemukan',
            ], 404);
        }

        $updated = $this->service->update($jabatan, $request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Berhasil memperbarui data jabatan perjadin',
            'data' => $updated,
        ]);
    }

    /**
     * Menghapus jabatan perjadin.
     */
    public function destroy(string $id): JsonResponse
    {
        $jabatan = $this->service->findById($id);
        if (! $jabatan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Data tidak ditemukan',
            ], 404);
        }

        $this->service->delete($jabatan);

        return response()->json([
            'status' => 'success',
            'message' => 'Berhasil menghapus data jabatan perjadin',
        ]);
    }

    /**
     * Ekspor data ke format CSV stream.
     */
    public function export()
    {
        return $this->service->exportCsv();
    }

    /**
     * Unduh template file Excel untuk import.
     */
    public function downloadTemplate()
    {
        return $this->service->generateTemplateDownload();
    }

    /**
     * Mengimpor data jabatan dari file Excel.
     */
    public function import(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|file|mimes:xlsx,xls,csv',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validasi file gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $result = $this->service->import($request->file('file'));
        $statusCode = ($result['success'] ?? false) ? 200 : (isset($result['errors']) ? 422 : 500);

        return response()->json([
            'status' => ($result['success'] ?? false) ? 'success' : 'error',
            'message' => $result['message'],
            'errors' => $result['errors'] ?? null,
        ], $statusCode);
    }
}
