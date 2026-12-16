<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\SaveSatuanKerjaRequest;
use App\Models\SatuanKerja;
use App\Services\Master\SatuanKerjaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * Controller: SatuanKerjaController
 * 
 * Thin Controller untuk mengelola Satuan Kerja BPS.
 * Seluruh business logic, query, transaksi, dan ekspor/impor didelegasikan ke SatuanKerjaService.
 * 
 * Standar baris kode: < 180 baris.
 */
class SatuanKerjaController extends Controller
{
    public function __construct(
        protected SatuanKerjaService $service
    ) {}

    /**
     * Tampilkan daftar Satuan Kerja berpaginasi
     */
    public function index(Request $request): JsonResponse
    {
        $baseQuery = SatuanKerja::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $baseQuery->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('kode', 'like', "%{$search}%")
                    ->orWhere('ibukota', 'like', "%{$search}%");
            });
        }

        // Hitung ringkasan tingkat satker sebelum filter tingkat diterapkan
        $stats = (clone $baseQuery)->selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN kode LIKE '%00' THEN 1 ELSE 0 END) as provinsi,
            SUM(CASE WHEN kode NOT LIKE '%00' THEN 1 ELSE 0 END) as kabupaten_kota
        ")->first();

        $summary = [
            'total' => (int) ($stats->total ?? 0),
            'provinsi' => (int) ($stats->provinsi ?? 0),
            'kabupaten_kota' => (int) ($stats->kabupaten_kota ?? 0),
        ];

        $query = (clone $baseQuery)->with(['kepalaPegawai']);
        $tingkat = $request->query('tingkat');
        if ($tingkat === 'provinsi') {
            $query->where('kode', 'like', '%00');
        } elseif ($tingkat === 'kabupaten_kota') {
            $query->where('kode', 'not like', '%00');
        }

        $perPage = (int) $request->query('per_page', $request->query('limit', 10));
        $data = $query->orderBy('kode', 'asc')->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $data,
            'summary' => $summary,
        ]);
    }

    /**
     * Lookup Satuan Kerja untuk dropdown
     */
    public function lookup(Request $request): JsonResponse
    {
        $data = $this->service->lookup($request->all());

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }

    /**
     * Simpan Satuan Kerja baru
     */
    public function store(SaveSatuanKerjaRequest $request): JsonResponse
    {
        try {
            $satuanKerja = $this->service->create($request->validated());

            return response()->json([
                'status' => 'success',
                'message' => 'Satuan Kerja berhasil ditambahkan',
                'data' => $satuanKerja,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menambahkan Satuan Kerja: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tampilkan detail Satuan Kerja berdasarkan Kode
     */
    public function showByKode(string $kode): JsonResponse
    {
        $satuanKerja = $this->service->find($kode);
        if (! $satuanKerja) {
            return response()->json(['status' => 'error', 'message' => 'Satuan Kerja tidak ditemukan'], 404);
        }

        return response()->json(['status' => 'success', 'data' => $satuanKerja]);
    }

    /**
     * Tampilkan detail Satuan Kerja berdasarkan ID / Slug
     */
    public function show(string $id): JsonResponse
    {
        $satuanKerja = $this->service->find($id);
        if (! $satuanKerja) {
            return response()->json(['status' => 'error', 'message' => 'Satuan Kerja tidak ditemukan'], 404);
        }

        return response()->json(['status' => 'success', 'data' => $satuanKerja]);
    }

    /**
     * Perbarui data Satuan Kerja
     */
    public function update(SaveSatuanKerjaRequest $request, string $id): JsonResponse
    {
        $satuanKerja = $this->service->find($id);
        if (! $satuanKerja) {
            return response()->json(['status' => 'error', 'message' => 'Satuan Kerja tidak ditemukan'], 404);
        }

        try {
            $updated = $this->service->update($satuanKerja, $request->validated());

            return response()->json([
                'status' => 'success',
                'message' => 'Satuan Kerja berhasil diperbarui',
                'data' => $updated,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal memperbarui Satuan Kerja: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Hapus Satuan Kerja
     */
    public function destroy(string $id): JsonResponse
    {
        $satuanKerja = $this->service->find($id);
        if (! $satuanKerja) {
            return response()->json(['status' => 'error', 'message' => 'Satuan Kerja tidak ditemukan'], 404);
        }

        try {
            $this->service->delete($satuanKerja);
            return response()->json(['status' => 'success', 'message' => 'Satuan Kerja berhasil dihapus']);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menghapus Satuan Kerja: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Impor data Satuan Kerja dari file Excel
     */
    public function import(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|mimes:xlsx,csv,xls|max:2048',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $result = $this->service->import($request->file('file'));
            if (! $result['success']) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Gagal import data. Terdapat kesalahan validasi.',
                    'errors' => $result['errors'],
                ], 422);
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Import berhasil. '.$result['count'].' data diproses.',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal import data: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Ekspor data Satuan Kerja ke file Excel
     */
    public function export(Request $request)
    {
        try {
            return $this->service->export($request->input('columns'), $request);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal export data: '.$e->getMessage(),
            ], 500);
        }
    }
}
