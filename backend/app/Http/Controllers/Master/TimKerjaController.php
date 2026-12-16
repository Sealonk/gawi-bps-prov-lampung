<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\SaveTimKerjaRequest;
use App\Models\TimKerja;
use App\Services\Master\TimKerjaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * Controller: TimKerjaController
 * 
 * Thin Controller untuk mengelola Tim Kerja BPS.
 * Seluruh business logic, transaksi DB, query, dan ekspor/impor didelegasikan ke TimKerjaService.
 * 
 * Standar baris kode: < 180 baris.
 */
class TimKerjaController extends Controller
{
    public function __construct(
        protected TimKerjaService $service
    ) {}

    /**
     * Tampilkan daftar Tim Kerja berpaginasi
     */
    public function index(Request $request): JsonResponse
    {
        $baseQuery = TimKerja::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $baseQuery->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('kode', 'like', "%{$search}%")
                    ->orWhere('akronim', 'like', "%{$search}%");
            });
        }

        if ($request->filled('satuan_kerja_kode')) {
            $baseQuery->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->filled('tahun')) {
            $baseQuery->where('tahun', $request->tahun);
        }

        // Hitung ringkasan status tim kerja sebelum filter status diterapkan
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

        $params = $request->all();
        if ($request->filled('status')) {
            $params['status'] = $request->boolean('status') ? 1 : 0;
        } else {
            unset($params['status']);
        }

        $data = $this->service->getPaginatedList($params);

        return response()->json([
            'status' => 'success',
            'data' => $data,
            'summary' => $summary,
        ]);
    }

    /**
     * Lookup Tim Kerja untuk dropdown form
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
     * Simpan Tim Kerja baru
     */
    public function store(SaveTimKerjaRequest $request): JsonResponse
    {
        try {
            $timKerja = $this->service->create($request->validated());

            return response()->json([
                'status' => 'success',
                'message' => 'Tim Kerja berhasil dibuat',
                'data' => $timKerja,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal membuat Tim Kerja: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tampilkan detail Tim Kerja
     */
    public function show(string $id): JsonResponse
    {
        $timKerja = $this->service->find($id);

        if (! $timKerja) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tim Kerja not found',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $timKerja,
        ]);
    }

    /**
     * Perbarui data Tim Kerja
     */
    public function update(SaveTimKerjaRequest $request, string $id): JsonResponse
    {
        $timKerja = $this->service->find($id);

        if (! $timKerja) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tim Kerja not found',
            ], 404);
        }

        try {
            $updated = $this->service->update($timKerja, $request->validated());

            return response()->json([
                'status' => 'success',
                'message' => 'Tim Kerja updated successfully',
                'data' => $updated,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update Tim Kerja: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Hapus data Tim Kerja
     */
    public function destroy(string $id): JsonResponse
    {
        $timKerja = $this->service->find($id);

        if (! $timKerja) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tim Kerja not found',
            ], 404);
        }

        try {
            $this->service->delete($timKerja);

            return response()->json([
                'status' => 'success',
                'message' => 'Tim Kerja deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete Tim Kerja: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Impor data Tim Kerja via Excel
     */
    public function import(Request $request): JsonResponse
    {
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
     * Ekspor data Tim Kerja ke Excel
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
