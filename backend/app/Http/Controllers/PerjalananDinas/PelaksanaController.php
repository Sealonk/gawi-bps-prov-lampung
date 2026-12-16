<?php

namespace App\Http\Controllers\PerjalananDinas;

use App\Http\Controllers\Controller;
use App\Models\PerjadinPelaksana;
use App\Services\PerjalananDinas\PelaksanaService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * Controller Pelaksana Perjalanan Dinas
 * Menangani request HTTP pelaksana tugas dinas dan mendelegasikan transaksi ke PelaksanaService
 */
class PelaksanaController extends Controller
{
    protected PelaksanaService $pelaksanaService;

    public function __construct(PelaksanaService $pelaksanaService)
    {
        $this->pelaksanaService = $pelaksanaService;
    }

    /**
     * Menampilkan daftar pelaksana dari surat tugas tertentu
     */
    public function index(Request $request, $suratTugasId)
    {
        $perPage = (int) $request->query('per_page', 10);
        $data = PerjadinPelaksana::with(['suratTugas', 'pegawai', 'mitra', 'stakeholder'])
            ->where('surat_tugas_id', $suratTugasId)
            ->latest()
            ->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }

    /**
     * Sinkronisasi daftar pelaksana pegawai dan mitra
     */
    public function store(Request $request, $suratTugasId)
    {
        $rawData = $request->input('data') ?? $request->input('pelaksana') ?? $request->all();

        if (!is_array($rawData)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Format payload pelaksana tidak valid',
            ], 422);
        }

        $validator = Validator::make($rawData, [
            'pegawai' => 'array',
            'pegawai.*.pegawai_id' => 'required|exists:pegawais,id',
            'pegawai.*.status_kehadiran' => 'boolean',
            'pegawai.*.is_ketua_tim' => 'boolean',
            'mitra' => 'array',
            'mitra.*.mitra_id' => 'required|exists:mitras,id',
            'mitra.*.status_kehadiran' => 'boolean',
            'mitra.*.is_ketua_tim' => 'boolean',
            'stakeholder' => 'array',
            'stakeholder.*.stakeholder_id' => 'required|exists:stakeholders,id',
            'stakeholder.*.status_kehadiran' => 'boolean',
            'stakeholder.*.is_ketua_tim' => 'boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validasi data pelaksana gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $saved = $this->pelaksanaService->syncPelaksana(
                $suratTugasId,
                $rawData['pegawai'] ?? [],
                $rawData['mitra'] ?? [],
                $rawData['stakeholder'] ?? []
            );

            return response()->json([
                'status' => 'success',
                'message' => 'Pelaksana berhasil disimpan',
                'count' => count($saved),
                'data' => $saved,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menyimpan pelaksana: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Menampilkan detail data pelaksana
     */
    public function show(string $id)
    {
        $pelaksana = PerjadinPelaksana::with(['suratTugas', 'pegawai', 'mitra', 'stakeholder'])->find($id);

        if (!$pelaksana) {
            return response()->json([
                'status' => 'error',
                'message' => 'Pelaksana tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $pelaksana,
        ]);
    }

    /**
     * Memperbarui status kehadiran atau alasan pelaksana
     */
    public function update(Request $request, string $id)
    {
        $pelaksana = PerjadinPelaksana::find($id);

        if (!$pelaksana) {
            return response()->json([
                'status' => 'error',
                'message' => 'Pelaksana tidak ditemukan',
            ], 404);
        }

        if (!$this->pelaksanaService->canUpdateAttendance($request->user(), $pelaksana)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akses ditolak untuk memperbarui data kehadiran pelaksana.',
            ], 403);
        }

        $validated = $request->validate([
            'status_kehadiran' => 'boolean',
            'is_ketua_tim' => 'boolean',
            'alasan' => 'nullable|string',
            'keterangan' => 'nullable',
        ]);

        $pelaksana = $this->pelaksanaService->updatePelaksana($pelaksana, $validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Pelaksana berhasil diperbarui',
            'data' => $pelaksana,
        ]);
    }

    /**
     * Menghapus pelaksana
     */
    public function destroy(string $id)
    {
        $pelaksana = PerjadinPelaksana::find($id);

        if (!$pelaksana) {
            return response()->json([
                'status' => 'error',
                'message' => 'Pelaksana tidak ditemukan',
            ], 404);
        }

        $pelaksana->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Pelaksana berhasil dihapus',
        ]);
    }

    /**
     * Menyimpan data SPD pelaksana
     */
    public function updateSpd(Request $request, string $id)
    {
        $pelaksana = PerjadinPelaksana::find($id);

        if (!$pelaksana) {
            return response()->json([
                'status' => 'error',
                'message' => 'Pelaksana tidak ditemukan',
            ], 404);
        }

        if (!$this->pelaksanaService->canManageSpd($request->user())) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akses ditolak. Pengelolaan SPD hanya untuk operator keuangan atau admin.',
            ], 403);
        }

        $validated = $request->validate([
            'no' => 'required|string|max:255',
            'tgl' => 'required|date',
        ]);

        $pelaksana = $this->pelaksanaService->saveSpd($pelaksana, $validated['no'], $validated['tgl']);

        return response()->json([
            'status' => 'success',
            'message' => 'SPD berhasil disimpan',
            'data' => [
                'id' => $pelaksana->id,
                'spd' => $pelaksana->getSpdPayload(),
            ],
        ]);
    }
}
