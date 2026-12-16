<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\SaveZoomAccountRequest;
use App\Models\ZoomAccount;
use App\Services\Master\ZoomAccountService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * Controller untuk mengelola Master Akun Zoom.
 * Bertindak sebagai Thin Controller mendelegasikan logika ke ZoomAccountService.
 */
class ZoomAccountController extends Controller
{
    protected ZoomAccountService $service;

    public function __construct(ZoomAccountService $service)
    {
        $this->service = $service;
    }

    /**
     * Menampilkan daftar Akun Zoom untuk dropdown/lookup.
     */
    public function lookup(Request $request): JsonResponse
    {
        $data = $this->service->lookup($request);

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }

    /**
     * Menampilkan daftar Akun Zoom dengan paginasi.
     */
    public function index(Request $request): JsonResponse
    {
        $baseQuery = ZoomAccount::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $baseQuery->where(function ($q) use ($search) {
                $q->where('nama_akun', 'like', "%{$search}%")
                    ->orWhere('email_akun', 'like', "%{$search}%");
            });
        }

        if ($request->filled('satuan_kerja_kode')) {
            $satkerKode = $this->service->resolveSatuanKerjaKode($request->satuan_kerja_kode);
            if ($satkerKode) {
                $baseQuery->where('satuan_kerja_kode', $satkerKode);
            } else {
                $baseQuery->whereRaw('1=0');
            }
        }

        // Hitung ringkasan status akun Zoom sebelum filter status diterapkan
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

        $zoomAccounts = $this->service->getList($request);

        return response()->json([
            'status' => 'success',
            'data' => $zoomAccounts,
            'summary' => $summary,
        ]);
    }

    /**
     * Menyimpan data Akun Zoom baru.
     */
    public function store(SaveZoomAccountRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $satkerKode = $this->service->resolveSatuanKerjaKode($validated['satuan_kerja_kode']);
        if (! $satkerKode) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => ['satuan_kerja_kode' => ['Satuan Kerja not found.']],
            ], 422);
        }

        try {
            $zoomAccount = $this->service->create($validated, $satkerKode);

            return response()->json([
                'status' => 'success',
                'message' => 'Zoom Account created successfully',
                'data' => $zoomAccount,
            ], 201);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to create zoom account: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Menampilkan detail Akun Zoom.
     */
    public function show(string $id): JsonResponse
    {
        $zoomAccount = $this->service->findByIdOrSlug($id);
        if (! $zoomAccount) {
            return response()->json([
                'status' => 'error',
                'message' => 'Zoom Account not found',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $zoomAccount,
        ]);
    }

    /**
     * Memperbarui data Akun Zoom.
     */
    public function update(SaveZoomAccountRequest $request, string $id): JsonResponse
    {
        $zoomAccount = $this->service->findByIdOrSlug($id);
        if (! $zoomAccount) {
            return response()->json([
                'status' => 'error',
                'message' => 'Zoom Account not found',
            ], 404);
        }

        $validated = $request->validated();
        $satkerKode = $this->service->resolveSatuanKerjaKode($validated['satuan_kerja_kode']);
        if (! $satkerKode) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => ['satuan_kerja_kode' => ['Satuan Kerja not found.']],
            ], 422);
        }

        try {
            $updated = $this->service->update($zoomAccount, $validated, $satkerKode);

            return response()->json([
                'status' => 'success',
                'message' => 'Zoom Account updated successfully',
                'data' => $updated,
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update zoom account: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Menghapus Akun Zoom.
     */
    public function destroy(string $id): JsonResponse
    {
        $zoomAccount = $this->service->findByIdOrSlug($id);
        if (! $zoomAccount) {
            return response()->json([
                'status' => 'error',
                'message' => 'Zoom Account not found',
            ], 404);
        }

        try {
            $this->service->delete($zoomAccount);

            return response()->json([
                'status' => 'success',
                'message' => 'Zoom Account deleted successfully',
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete zoom account: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Mengimpor data Akun Zoom.
     */
    public function import(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|file|mimes:xlsx,xls,csv|max:2048',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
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

    /**
     * Mengekspor data Akun Zoom ke Excel.
     */
    public function export(Request $request)
    {
        try {
            return $this->service->export($request);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal export data: '.$e->getMessage(),
            ], 500);
        }
    }
}
