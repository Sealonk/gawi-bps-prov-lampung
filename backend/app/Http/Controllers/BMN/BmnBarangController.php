<?php

namespace App\Http\Controllers\BMN;

use App\Http\Controllers\Controller;
use App\Http\Requests\BMN\StoreBmnBarangRequest;
use App\Models\BmnBarang;
use App\Services\BMN\BmnBarangService;
use App\Services\BMN\BmnExcelService;
use App\Services\UploaderStorageService;
use App\Traits\HasSatkerScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class BmnBarangController extends Controller
{
    use HasSatkerScope;

    public function __construct(
        private readonly BmnBarangService $barangService,
        private readonly BmnExcelService $excelService
    ) {}

    /**
     * Tampilkan daftar data BMN (Peralatan dan Mesin TIK / Non-TIK).
     */
    public function index(Request $request): JsonResponse
    {
        $scope = $this->resolveSatkerScope($request);
        $items = $this->barangService->paginateBarang($request->all(), $scope);

        return response()->json([
            'status' => 'success',
            'data'   => $items,
        ]);
    }

    /**
     * Ringkasan statistik dan metrik kesiapan operasional BMN.
     */
    public function summary(Request $request): JsonResponse
    {
        $scope = $this->resolveSatkerScope($request);
        $filters = $request->only(['satuan_kerja_kode', 'tahun', 'kategori', 'kondisi']);

        return response()->json([
            'status' => 'success',
            'data'   => $this->barangService->getSummary($scope, $filters),
        ]);
    }

    /**
     * Simpan data aset BMN baru dan hasilkan QR Code unik.
     */
    public function store(StoreBmnBarangRequest $request): JsonResponse
    {
        $scope = $this->resolveSatkerScope($request);
        $validated = $request->validated();

        if (! $scope['can_filter'] && ! empty($scope['user_satker'])) {
            $validated['satuan_kerja_kode'] = $scope['user_satker'];
        }

        $barang = $this->barangService->createBarang(
            $validated,
            $scope,
            $request->file('bast_file'),
            $request->file('foto_barang'),
            $request->user()?->email
        );

        return response()->json([
            'status'  => 'success',
            'message' => 'Data BMN berhasil ditambahkan',
            'data'    => $barang,
        ], 201);
    }

    /**
     * Tampilkan detail satu aset BMN beserta riwayat kondisi dan pengajuannya.
     */
    public function show(Request $request, int|string $id): JsonResponse
    {
        $barang = BmnBarang::with([
            'satuanKerja',
            'pegawai',
            'riwayats' => fn ($q) => $q->orderByDesc('tanggal_pencatatan')->orderByDesc('id'),
            'pengajuans' => fn ($q) => $q->latest(),
        ])->find($id);

        if (! $barang) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data BMN tidak ditemukan',
            ], 404);
        }

        if ($denied = $this->denyIfOutOfSatkerScope($request, $barang)) {
            return $denied;
        }

        return response()->json([
            'status' => 'success',
            'data'   => $barang,
        ]);
    }

    /**
     * Perbarui data aset BMN.
     */
    public function update(StoreBmnBarangRequest $request, int|string $id): JsonResponse
    {
        $barang = BmnBarang::find($id);

        if (! $barang) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data BMN tidak ditemukan',
            ], 404);
        }

        $scope = $this->resolveSatkerScope($request);
        if (! $scope['can_filter'] && ! empty($scope['user_satker']) && $barang->satuan_kerja_kode !== $scope['user_satker']) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Anda tidak memiliki akses untuk memperbarui data BMN satuan kerja lain.',
            ], 403);
        }

        $validated = $request->validated();
        if (! $scope['can_filter'] && ! empty($scope['user_satker'])) {
            $validated['satuan_kerja_kode'] = $scope['user_satker'];
        }

        $updated = $this->barangService->updateBarang(
            $barang,
            $validated,
            $request->file('bast_file'),
            $request->file('foto_barang'),
            $request->user()?->email
        );

        return response()->json([
            'status'  => 'success',
            'message' => 'Data BMN berhasil diperbarui',
            'data'    => $updated,
        ]);
    }

    /**
     * Hapus data BMN beserta berkas terkait.
     */
    public function destroy(Request $request, int|string $id, UploaderStorageService $uploader): JsonResponse
    {
        $barang = BmnBarang::with('riwayats')->find($id);

        if (! $barang) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data BMN tidak ditemukan',
            ], 404);
        }

        if ($denied = $this->denyIfOutOfSatkerScope($request, $barang)) {
            return $denied;
        }

        $filesToDelete = array_values(array_unique(array_filter(array_merge(
            [$barang->bast_file, $barang->foto_barang],
            $barang->riwayats->pluck('foto_bukti')->all()
        ))));

        try {
            $barang->forceDelete();
        } catch (\Throwable $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal menghapus data BMN (kemungkinan masih terkait data lain): ' . $e->getMessage(),
            ], 409);
        }

        foreach ($filesToDelete as $path) {
            try {
                $uploader->delete($path);
            } catch (\Throwable) {
                // Abaikan error hapus berkas fisik agar penghapusan DB tetap sukses
            }
        }

        return response()->json([
            'status'  => 'success',
            'message' => 'Data BMN berhasil dihapus',
        ]);
    }

    /**
     * Cek tanggungan BMN pegawai untuk bebas tanggungan mutasi / pensiun.
     */
    public function clearance(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('nip', $request->query('search', '')));
        if ($search === '') {
            return response()->json([
                'status'  => 'error',
                'message' => 'Parameter NIP atau Nama pegawai wajib diisi.',
            ], 422);
        }

        return response()->json([
            'status' => 'success',
            'data'   => $this->barangService->checkClearance($search),
        ]);
    }

    /**
     * Unduh template Excel untuk import massal Master Data BMN.
     */
    public function downloadTemplate()
    {
        try {
            $tempFile = $this->excelService->buildMasterTemplateFile();

            return response()
                ->download($tempFile, 'Template_Import_Master_BMN.xlsx')
                ->deleteFileAfterSend(true);
        } catch (\Throwable $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal membuat template Excel Master BMN: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Import data Master BMN dari file Excel (.xlsx, .xls, .csv).
     */
    public function import(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|file|mimes:xlsx,xls,csv|max:10240',
        ], [
            'file.required' => 'File Excel Master BMN wajib diunggah.',
            'file.mimes'    => 'Format file harus berupa .xlsx, .xls, atau .csv.',
            'file.max'      => 'Ukuran file maksimal adalah 10 MB.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Validasi file import gagal',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $scope = $this->resolveSatkerScope($request);
        $forcedSatker = ! $scope['can_filter'] ? $scope['user_satker'] : null;

        try {
            $result = $this->excelService->importMasterBarang(
                $request->file('file'),
                $request->user()?->email,
                $forcedSatker
            );

            if (! $result['success']) {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'Gagal mengimpor master data BMN. Terdapat kesalahan validasi.',
                    'errors'  => $result['errors'],
                ], 422);
            }

            return response()->json([
                'status'  => 'success',
                'message' => "Import berhasil: {$result['inserted']} aset baru ditambahkan dan {$result['updated']} aset diperbarui.",
                'data'    => $result,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Terjadi kesalahan saat memproses file Excel: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Ekspor data BMN ke file Excel (.xlsx).
     */
    public function export(Request $request)
    {
        try {
            $scope = $this->resolveSatkerScope($request);
            $tempFile = $this->excelService->exportMasterToExcel($request->all(), $scope);

            return response()
                ->download($tempFile, 'Data_Inventaris_BMN_' . date('Ymd_His') . '.xlsx')
                ->deleteFileAfterSend(true);
        } catch (\Throwable $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal mengekspor data BMN ke Excel: ' . $e->getMessage(),
            ], 500);
        }
    }

    private function denyIfOutOfSatkerScope(Request $request, BmnBarang $barang): ?JsonResponse
    {
        $scope = $this->resolveSatkerScope($request);

        if (! $scope['can_filter'] && ! empty($scope['user_satker']) && $barang->satuan_kerja_kode !== $scope['user_satker']) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Anda tidak memiliki akses ke data BMN satuan kerja lain.',
            ], 403);
        }

        return null;
    }
}