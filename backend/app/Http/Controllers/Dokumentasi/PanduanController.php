<?php

namespace App\Http\Controllers\Dokumentasi;

use App\Http\Controllers\Controller;
use App\Http\Requests\Dokumentasi\SavePanduanRequest;
use App\Models\Panduan;
use App\Services\Dokumentasi\PanduanService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

/**
 * Controller Dokumentasi Panduan Sistem
 * Menangani request HTTP dokumen petunjuk teknis dan delegasi ke PanduanService
 */
class PanduanController extends Controller
{
    protected PanduanService $panduanService;

    public function __construct(PanduanService $panduanService)
    {
        $this->panduanService = $panduanService;
    }

    /**
     * Menampilkan daftar materi panduan
     */
    public function index(Request $request)
    {
        $baseQuery = Panduan::query();

        if ($request->filled('kategori')) {
            $baseQuery->where('kategori', $request->kategori);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $baseQuery->where(function ($q) use ($search) {
                $q->where('judul', 'like', "%{$search}%")
                    ->orWhere('konten', 'like', "%{$search}%");
            });
        }

        // Hitung ringkasan status aktif/nonaktif panduan sebelum filter is_active diterapkan
        $stats = (clone $baseQuery)->selectRaw('
            COUNT(*) as total,
            SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as aktif,
            SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as nonaktif
        ')->first();

        $summary = [
            'total' => (int) ($stats->total ?? 0),
            'aktif' => (int) ($stats->aktif ?? 0),
            'nonaktif' => (int) ($stats->nonaktif ?? 0),
        ];

        $query = (clone $baseQuery)->with(['user:id,email,username', 'user.pegawai:id,email_bps,nama']);

        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $perPage = (int) $request->query('per_page', 10);
        $panduans = $query->latest()->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $panduans,
            'summary' => $summary,
        ]);
    }

    /**
     * Menyimpan dokumen panduan baru
     */
    public function store(SavePanduanRequest $request)
    {
        try {
            $userEmail = $request->user() ? $request->user()->email : 'system@bps.go.id';
            $panduan = $this->panduanService->createGuide(
                $request->validated(),
                $request->file('file'),
                $userEmail
            );

            return response()->json([
                'status' => 'success',
                'message' => 'Panduan berhasil ditambahkan',
                'data' => $panduan,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal membuat panduan: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Menampilkan detail dokumen panduan dan increment view
     */
    public function show(string $id)
    {
        $panduan = $this->panduanService->findByIdOrSlug($id);

        if (!$panduan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Panduan tidak ditemukan',
            ], 404);
        }

        $panduan->increment('view_count');

        return response()->json([
            'status' => 'success',
            'data' => $panduan,
        ]);
    }

    /**
     * Memperbarui dokumen panduan
     */
    public function update(SavePanduanRequest $request, string $id)
    {
        $panduan = $this->panduanService->findByIdOrSlug($id);

        if (!$panduan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Panduan tidak ditemukan',
            ], 404);
        }

        try {
            $panduan = $this->panduanService->updateGuide(
                $panduan,
                $request->validated(),
                $request->file('file')
            );

            return response()->json([
                'status' => 'success',
                'message' => 'Panduan berhasil diperbarui',
                'data' => $panduan,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal memperbarui panduan: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Menghapus panduan beserta berkas lampiran
     */
    public function destroy(string $id)
    {
        $panduan = $this->panduanService->findByIdOrSlug($id);

        if (!$panduan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Panduan tidak ditemukan',
            ], 404);
        }

        try {
            $this->panduanService->deleteGuide($panduan);

            return response()->json([
                'status' => 'success',
                'message' => 'Panduan berhasil dihapus',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menghapus panduan: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Download berkas fisik panduan
     */
    public function download(string $id)
    {
        $panduan = $this->panduanService->findByIdOrSlug($id);

        if (!$panduan || !$panduan->file_path) {
            return response()->json([
                'status' => 'error',
                'message' => 'File tidak ditemukan',
            ], 404);
        }

        if (! app(\App\Services\UploaderStorageService::class)->exists($panduan->file_path)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Berkas fisik tidak ditemukan di server',
            ], 404);
        }

        return $this->panduanService->downloadFile($panduan);
    }

    /**
     * Preview inline berkas panduan
     */
    public function view(string $id)
    {
        $panduan = $this->panduanService->findByIdOrSlug($id);

        if (!$panduan || !$panduan->file_path) {
            return response()->json([
                'status' => 'error',
                'message' => 'File tidak ditemukan',
            ], 404);
        }

        if (! app(\App\Services\UploaderStorageService::class)->exists($panduan->file_path)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Berkas fisik tidak ditemukan di server',
            ], 404);
        }

        return $this->panduanService->viewFileInline($panduan);
    }
}
