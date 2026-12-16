<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\SaveBankAccountRequest;
use App\Models\BankAccount;
use App\Services\Master\BankAccountService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * Controller untuk mengelola Master Rekening / Akun Bank.
 * Bertindak sebagai Thin Controller mendelegasikan logika ke BankAccountService.
 */
class BankAccountController extends Controller
{
    protected BankAccountService $service;

    public function __construct(BankAccountService $service)
    {
        $this->service = $service;
    }

    /**
     * Menampilkan daftar akun bank.
     */
    public function index(Request $request): JsonResponse
    {
        $baseQuery = BankAccount::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $baseQuery->where(function ($q) use ($search) {
                $q->where('nip_baru', 'like', "%{$search}%")
                    ->orWhere('nik_nip', 'like', "%{$search}%")
                    ->orWhere('no_rekening', 'like', "%{$search}%")
                    ->orWhere('nama_rekening', 'like', "%{$search}%")
                    ->orWhere('nama_bank', 'like', "%{$search}%")
                    ->orWhereHas('stakeholder', function ($sq) use ($search) {
                        $sq->where('nama', 'like', "%{$search}%")
                            ->orWhere('nip', 'like', "%{$search}%");
                    });
            });
        }

        if ($request->filled('satuan_kerja_kode')) {
            $baseQuery->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        // Hitung ringkasan status dan tipe pemilik sebelum filter status/tipe diterapkan
        $stats = (clone $baseQuery)->selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) as aktif,
            SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END) as nonaktif,
            SUM(CASE WHEN tipe_pemilik = 'Pegawai' THEN 1 ELSE 0 END) as pegawai,
            SUM(CASE WHEN tipe_pemilik = 'Mitra' THEN 1 ELSE 0 END) as mitra,
            SUM(CASE WHEN tipe_pemilik = 'Stakeholder' THEN 1 ELSE 0 END) as stakeholder
        ")->first();

        $summary = [
            'total' => (int) ($stats->total ?? 0),
            'aktif' => (int) ($stats->aktif ?? 0),
            'nonaktif' => (int) ($stats->nonaktif ?? 0),
            'pegawai' => (int) ($stats->pegawai ?? 0),
            'mitra' => (int) ($stats->mitra ?? 0),
            'stakeholder' => (int) ($stats->stakeholder ?? 0),
        ];

        $query = (clone $baseQuery)->with('satuanKerja', 'pegawai', 'mitra', 'stakeholder');

        if ($request->filled('status')) {
            $query->where('status', $request->boolean('status'));
        }

        if ($request->filled('tipe_pemilik')) {
            $query->where('tipe_pemilik', $request->tipe_pemilik);
        }

        $perPage = (int) $request->query('per_page', 10);
        $items = $query->latest()->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $items,
            'summary' => $summary,
        ]);
    }

    /**
     * Menyimpan data akun bank baru.
     */
    public function store(SaveBankAccountRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $check = $this->service->validateOwnerAndUniqueness(
            $validated['tipe_pemilik'],
            $validated['nik_nip'] ?? null,
            null,
            isset($validated['stakeholder_id']) ? (int) $validated['stakeholder_id'] : null
        );
        if (! $check['valid']) {
            return response()->json([
                'status' => 'error',
                'message' => $check['message'],
            ], 422);
        }

        $item = $this->service->create($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Bank account created successfully',
            'data' => $item,
        ], 201);
    }

    /**
     * Menampilkan detail akun bank.
     */
    public function show(string $id): JsonResponse
    {
        $item = $this->service->findByIdOrSlug($id);
        if (! $item) {
            return response()->json([
                'status' => 'error',
                'message' => 'Bank account not found',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $item,
        ]);
    }

    /**
     * Memperbarui data akun bank.
     */
    public function update(SaveBankAccountRequest $request, string $id): JsonResponse
    {
        $item = $this->service->findByIdOrSlug($id);
        if (! $item) {
            return response()->json([
                'status' => 'error',
                'message' => 'Bank account not found',
            ], 404);
        }

        $validated = $request->validated();
        $check = $this->service->validateOwnerAndUniqueness(
            $validated['tipe_pemilik'],
            $validated['nik_nip'] ?? null,
            $item->id,
            isset($validated['stakeholder_id']) ? (int) $validated['stakeholder_id'] : null
        );
        if (! $check['valid']) {
            return response()->json([
                'status' => 'error',
                'message' => $check['message'],
            ], 422);
        }

        $updated = $this->service->update($item, $validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Bank account updated successfully',
            'data' => $updated,
        ]);
    }

    /**
     * Menghapus akun bank.
     */
    public function destroy(string $id): JsonResponse
    {
        $item = $this->service->findByIdOrSlug($id);
        if (! $item) {
            return response()->json([
                'status' => 'error',
                'message' => 'Bank account not found',
            ], 404);
        }

        $this->service->delete($item);

        return response()->json([
            'status' => 'success',
            'message' => 'Bank account deleted successfully',
        ]);
    }

    /**
     * Mengimpor data akun bank.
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

        $result = $this->service->import($request->file('file'));
        $statusCode = ($result['success'] ?? false) ? 200 : (isset($result['errors']) ? 422 : 500);

        return response()->json([
            'status' => ($result['success'] ?? false) ? 'success' : 'error',
            'message' => $result['message'],
            'errors' => $result['errors'] ?? null,
        ], $statusCode);
    }

    /**
     * Mengekspor data akun bank ke Excel.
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
