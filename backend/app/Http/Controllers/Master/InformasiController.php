<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\SaveInformasiRequest;
use App\Models\Informasi;
use App\Services\Master\InformasiService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * Controller: InformasiController (Thin Controller)
 * 
 * Pengelolaan pengumuman dan berita internal.
 * Alur approval workflow dan otorisasi didelegasikan ke InformasiService.
 * 
 * Standar baris kode: < 180 baris.
 */
class InformasiController extends Controller
{
    protected InformasiService $service;

    public function __construct(InformasiService $service)
    {
        $this->service = $service;
    }

    public function index(Request $request): JsonResponse
    {
        if (!$this->service->hasInformasiAccess($request->user())) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 403);
        }

        $baseQuery = Informasi::query();

        // Operator hanya melihat informasi buatannya sendiri
        if (!$this->service->isInformasiAdmin($request->user())) {
            $baseQuery->where('created_by', $request->user()->id);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $baseQuery->where(function ($q) use ($search) {
                $q->where('judul', 'like', "%{$search}%")
                    ->orWhere('kategori', 'like', "%{$search}%")
                    ->orWhere('pembuat_berita', 'like', "%{$search}%")
                    ->orWhere('isi_berita', 'like', "%{$search}%");
            });
        }

        if ($request->filled('kategori')) {
            $baseQuery->where('kategori', $request->kategori);
        }

        if ($request->filled('is_tampil')) {
            $baseQuery->where('is_tampil', filter_var($request->input('is_tampil'), FILTER_VALIDATE_BOOLEAN));
        }

        // Hitung ringkasan status informasi sebelum filter status diterapkan
        $stats = (clone $baseQuery)->selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
            SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved,
            SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published,
            SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected,
            SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) as archived
        ")->first();

        $summary = [
            'total' => (int) ($stats->total ?? 0),
            'draft' => (int) ($stats->draft ?? 0),
            'pending' => (int) ($stats->pending ?? 0),
            'approved' => (int) ($stats->approved ?? 0),
            'published' => (int) ($stats->published ?? 0),
            'rejected' => (int) ($stats->rejected ?? 0),
            'archived' => (int) ($stats->archived ?? 0),
        ];

        $filters = $request->only(['search', 'kategori', 'status', 'is_tampil']);
        if (! $request->filled('is_tampil')) {
            unset($filters['is_tampil']);
        }
        $perPage = (int) $request->query('per_page', 15);
        $data = $this->service->getPaginatedList($request->user(), $filters, $perPage);

        return response()->json([
            'status' => 'success',
            'data' => $data,
            'summary' => $summary,
        ]);
    }

    public function store(SaveInformasiRequest $request): JsonResponse
    {
        if (!$this->service->hasInformasiAccess($request->user())) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 403);
        }

        $informasi = $this->service->create($request->user(), $request->validated());
        return response()->json(['status' => 'success', 'message' => 'Informasi berhasil ditambahkan', 'data' => $informasi], 201);
    }

    public function show(string $id, Request $request): JsonResponse
    {
        if (!$this->service->hasInformasiAccess($request->user())) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 403);
        }

        $informasi = Informasi::with(['creator', 'approver'])->find($id);
        if (!$informasi) return response()->json(['status' => 'error', 'message' => 'Informasi not found'], 404);

        if (!$this->service->isInformasiAdmin($request->user()) && $informasi->created_by !== $request->user()->id) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 403);
        }

        return response()->json(['status' => 'success', 'data' => $informasi]);
    }

    public function update(SaveInformasiRequest $request, string $id): JsonResponse
    {
        if (!$this->service->hasInformasiAccess($request->user())) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 403);
        }

        $informasi = Informasi::find($id);
        if (!$informasi) return response()->json(['status' => 'error', 'message' => 'Informasi not found'], 404);

        if (!$this->service->isInformasiAdmin($request->user())) {
            if ($informasi->created_by !== $request->user()->id) {
                return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 403);
            }
            if (!in_array($informasi->status, ['draft', 'rejected'])) {
                return response()->json(['status' => 'error', 'message' => 'Informasi hanya bisa diedit saat status draft atau rejected'], 422);
            }
        }

        $updated = $this->service->update($request->user(), $informasi, $request->validated());
        return response()->json(['status' => 'success', 'message' => 'Informasi berhasil diperbarui', 'data' => $updated]);
    }

    public function destroy(string $id, Request $request): JsonResponse
    {
        if (!$this->service->isInformasiAdmin($request->user())) {
            return response()->json(['status' => 'error', 'message' => 'Hanya admin/superadmin yang dapat menghapus'], 403);
        }

        $informasi = Informasi::find($id);
        if (!$informasi) return response()->json(['status' => 'error', 'message' => 'Informasi not found'], 404);

        $informasi->delete();
        return response()->json(['status' => 'success', 'message' => 'Informasi berhasil dihapus']);
    }

    public function submit(string $id, Request $request): JsonResponse
    {
        $informasi = Informasi::find($id);
        if (!$informasi) return response()->json(['status' => 'error', 'message' => 'Informasi not found'], 404);

        if (!$this->service->isInformasiAdmin($request->user()) && $informasi->created_by !== $request->user()->id) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 403);
        }
        if (!in_array($informasi->status, ['draft', 'rejected'])) {
            return response()->json(['status' => 'error', 'message' => 'Hanya informasi berstatus draft atau rejected yang bisa diajukan'], 422);
        }

        $submitted = $this->service->submit($informasi);
        return response()->json(['status' => 'success', 'message' => 'Informasi berhasil diajukan untuk persetujuan', 'data' => $submitted]);
    }

    public function approve(string $id, Request $request): JsonResponse
    {
        if (!$this->service->isInformasiAdmin($request->user())) {
            return response()->json(['status' => 'error', 'message' => 'Hanya admin/superadmin yang dapat menyetujui'], 403);
        }
        $informasi = Informasi::find($id);
        if (!$informasi) return response()->json(['status' => 'error', 'message' => 'Informasi not found'], 404);
        if ($informasi->status !== 'pending') return response()->json(['status' => 'error', 'message' => 'Hanya status pending yang bisa disetujui'], 422);

        $publishDirectly = filter_var($request->input('publish', false), FILTER_VALIDATE_BOOLEAN);
        $approved = $this->service->approve($informasi, $request->user(), $publishDirectly);

        return response()->json(['status' => 'success', 'message' => 'Informasi berhasil disetujui', 'data' => $approved]);
    }

    public function reject(string $id, Request $request): JsonResponse
    {
        if (!$this->service->isInformasiAdmin($request->user())) {
            return response()->json(['status' => 'error', 'message' => 'Hanya admin/superadmin yang dapat menolak'], 403);
        }
        $informasi = Informasi::find($id);
        if (!$informasi) return response()->json(['status' => 'error', 'message' => 'Informasi not found'], 404);
        if ($informasi->status !== 'pending') return response()->json(['status' => 'error', 'message' => 'Hanya status pending yang bisa ditolak'], 422);

        $validator = Validator::make($request->all(), ['rejected_reason' => 'required|string|max:1000']);
        if ($validator->fails()) return response()->json(['status' => 'error', 'errors' => $validator->errors()], 422);

        $rejected = $this->service->reject($informasi, $request->user(), $request->input('rejected_reason'));
        return response()->json(['status' => 'success', 'message' => 'Informasi ditolak', 'data' => $rejected]);
    }

    public function toggleTampil(string $id, Request $request): JsonResponse
    {
        if (!$this->service->isInformasiAdmin($request->user())) {
            return response()->json(['status' => 'error', 'message' => 'Hanya admin/superadmin yang dapat mengubah visibilitas'], 403);
        }
        $informasi = Informasi::find($id);
        if (!$informasi) return response()->json(['status' => 'error', 'message' => 'Informasi not found'], 404);

        $toggled = $this->service->toggleTampil($informasi);
        return response()->json(['status' => 'success', 'message' => 'Status tampilan berhasil diubah', 'data' => $toggled]);
    }

    /**
     * Mempublikasikan informasi yang sudah disetujui atau diarsipkan.
     */
    public function publish(string $id, Request $request): JsonResponse
    {
        if (! $this->service->isInformasiAdmin($request->user())) {
            return response()->json(['status' => 'error', 'message' => 'Hanya admin/superadmin yang dapat mempublikasikan'], 403);
        }

        $informasi = Informasi::find($id);
        if (! $informasi) {
            return response()->json(['status' => 'error', 'message' => 'Informasi tidak ditemukan'], 404);
        }

        if (! in_array($informasi->status, ['approved', 'archived'], true)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya informasi berstatus approved atau archived yang bisa dipublikasikan',
            ], 422);
        }

        $informasi->update([
            'status' => 'published',
            'is_tampil' => true,
        ]);
        $informasi->load(['creator', 'approver']);

        return response()->json([
            'status' => 'success',
            'message' => 'Informasi berhasil dipublikasikan',
            'data' => $informasi,
        ]);
    }

    /**
     * Mengambil daftar informasi aktif untuk popup dashboard.
     */
    public function aktif(): JsonResponse
    {
        $data = Informasi::aktif()
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }

    /**
     * Lookup daftar kategori informasi yang tersedia.
     */
    public function lookup(): JsonResponse
    {
        $categories = Informasi::select('kategori')
            ->whereNotNull('kategori')
            ->distinct()
            ->orderBy('kategori')
            ->pluck('kategori');

        return response()->json([
            'status' => 'success',
            'data' => [
                'categories' => $categories,
            ],
        ]);
    }
}
