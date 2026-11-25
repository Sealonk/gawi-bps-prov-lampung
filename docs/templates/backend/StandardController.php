<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\StandardStoreRequest;
use App\Services\Master\StandardEntityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Exception;

/**
 * Class StandardController
 * 
 * Controller tipis (Thin Controller) yang bertindak sebagai gerbang HTTP API.
 * Tanggung jawab:
 * 1. Menerima HTTP Request & otorisasi.
 * 2. Menggunakan FormRequest untuk validasi terpisah.
 * 3. Mendelegasikan logika bisnis ke Service Layer.
 * 4. Mengembalikan format JsonResponse standar GAWI.
 * 
 * Standar baris kode file ini: 80 - 150 baris.
 */
class StandardController extends Controller
{
    protected StandardEntityService $service;

    public function __construct(StandardEntityService $service)
    {
        $this->service = $service;
    }

    /**
     * Menampilkan daftar entitas terpaginasi dengan filter.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $filters = $request->only(['search', 'satuan_kerja_kode', 'status']);
            $perPage = (int) $request->query('per_page', 10);

            $data = $this->service->getPaginatedList($filters, $perPage);

            return response()->json([
                'status' => 'success',
                'data' => $data,
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal memuat data: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Menyimpan data entitas baru.
     * [PENTING] Validasi input dipisah ke StandardStoreRequest.
     */
    public function store(StandardStoreRequest $request): JsonResponse
    {
        try {
            $item = $this->service->create($request->validated());

            return response()->json([
                'status' => 'success',
                'message' => 'Data berhasil ditambahkan.',
                'data' => $item,
            ], 201);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menyimpan data: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Menampilkan rincian satu entitas.
     */
    public function show(int $id): JsonResponse
    {
        try {
            $item = $this->service->find($id);

            return response()->json([
                'status' => 'success',
                'data' => $item,
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Data tidak ditemukan.',
            ], 404);
        }
    }

    /**
     * Memperbarui data entitas.
     */
    public function update(StandardStoreRequest $request, int $id): JsonResponse
    {
        try {
            $item = $this->service->update($id, $request->validated());

            return response()->json([
                'status' => 'success',
                'message' => 'Data berhasil diperbarui.',
                'data' => $item,
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal memperbarui data: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Menghapus entitas.
     */
    public function destroy(int $id): JsonResponse
    {
        try {
            $this->service->delete($id);

            return response()->json([
                'status' => 'success',
                'message' => 'Data berhasil dihapus.',
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menghapus data: ' . $e->getMessage(),
            ], 500);
        }
    }
}
