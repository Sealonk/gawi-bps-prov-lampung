<?php

namespace App\Http\Controllers\BMN;

use App\Http\Controllers\Controller;
use App\Http\Requests\BMN\StoreBmnPengajuanRequest;
use App\Imports\BmnPengajuanImport;
use App\Models\BmnPengajuan;
use App\Services\BMN\BmnPengajuanService;
use App\Services\UploaderStorageService;
use App\Traits\HasSatkerScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Maatwebsite\Excel\Facades\Excel;

class BmnPengajuanController extends Controller
{
    use HasSatkerScope;

    public function __construct(
        private readonly BmnPengajuanService $pengajuanService
    ) {}

    /**
     * Daftar pengajuan BMN (Peminjaman, Penyerahan BAST, Pemeliharaan, Pengadaan Baru, Penghapusan Rusak Berat).
     */
    public function index(Request $request): JsonResponse
    {
        $query = BmnPengajuan::with(['barang', 'satuanKerja', 'pemohonPegawai']);
        $scope = $this->resolveSatkerScope($request);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('jenis_pengajuan')) {
            $query->where('jenis_pengajuan', $request->jenis_pengajuan);
        }
        if ($request->filled('kategori')) {
            $query->where('kategori', $request->kategori);
        }
        if ($scope['effective_satker']) {
            $query->where('satuan_kerja_kode', $scope['effective_satker']);
        }
        if ($request->filled('search')) {
            $search = trim((string) $request->search);
            $query->where(function ($q) use ($search) {
                $q->where('nomor_pengajuan', 'like', "%{$search}%")
                  ->orWhere('nama_barang', 'like', "%{$search}%")
                  ->orWhere('pemohon_nama', 'like', "%{$search}%")
                  ->orWhere('keperluan', 'like', "%{$search}%")
                  ->orWhere('nomor_sk_penghapusan', 'like', "%{$search}%");
            });
        }

        $perPage = max(1, min(100, (int) $request->query('per_page', 10)));
        $sortBy = in_array($request->query('sort_by', 'id'), ['id', 'nomor_pengajuan', 'jenis_pengajuan', 'status', 'created_at'], true)
            ? $request->query('sort_by', 'id')
            : 'id';
        $sortOrder = strtolower((string) $request->query('sort_order', 'desc')) === 'asc' ? 'asc' : 'desc';

        return response()->json([
            'status' => 'success',
            'data'   => $query->orderBy($sortBy, $sortOrder)->paginate($perPage),
        ]);
    }

    /**
     * Ringkasan metrik status pengajuan BMN.
     */
    public function summary(Request $request): JsonResponse
    {
        $base = BmnPengajuan::query();
        $scope = $this->resolveSatkerScope($request);

        if ($scope['effective_satker']) {
            $base->where('satuan_kerja_kode', $scope['effective_satker']);
        }

        return response()->json([
            'status' => 'success',
            'data'   => [
                'total'                => (clone $base)->count(),
                'draf'                 => (clone $base)->where('status', 'draf')->count(),
                'menunggu_persetujuan' => (clone $base)->where('status', 'menunggu_persetujuan')->count(),
                'disetujui'            => (clone $base)->where('status', 'disetujui')->count(),
                'ditolak'              => (clone $base)->where('status', 'ditolak')->count(),
                'selesai'              => (clone $base)->where('status', 'selesai')->count(),
                'total_penghapusan'    => (clone $base)->where('jenis_pengajuan', 'penghapusan')->count(),
                'meta'                 => [
                    'user_satker'       => $scope['user_satker'],
                    'is_provinsi'       => $scope['is_provinsi'],
                    'can_filter_satker' => $scope['can_filter'],
                ],
            ],
        ]);
    }

    /**
     * Buat permohonan / pengajuan BMN baru (termasuk pengajuan penghapusan barang rusak berat).
     */
    public function store(StoreBmnPengajuanRequest $request): JsonResponse
    {
        $scope = $this->resolveSatkerScope($request);
        $pengajuan = $this->pengajuanService->createPengajuan(
            $request->validated(),
            $scope,
            $request->file('file_lampiran'),
            $request->user()?->email
        );

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengajuan BMN berhasil diajukan',
            'data'    => $pengajuan,
        ], 201);
    }

    /**
     * Detail pengajuan BMN.
     */
    public function show(int|string $id): JsonResponse
    {
        $pengajuan = BmnPengajuan::with(['barang', 'satuanKerja', 'pemohonPegawai'])->find($id);

        if (! $pengajuan) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data pengajuan BMN tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data'   => $pengajuan,
        ]);
    }

    /**
     * Perbarui pengajuan BMN (saat status masih draf atau menunggu persetujuan).
     */
    public function update(StoreBmnPengajuanRequest $request, int|string $id, UploaderStorageService $uploader): JsonResponse
    {
        $pengajuan = BmnPengajuan::find($id);

        if (! $pengajuan) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data pengajuan BMN tidak ditemukan',
            ], 404);
        }

        $data = $request->validated();

        if ($request->hasFile('file_lampiran')) {
            if ($pengajuan->file_lampiran) {
                $uploader->delete($pengajuan->file_lampiran);
            }
            $file = $request->file('file_lampiran');
            $satkerKode = $data['satuan_kerja_kode'] ?? $pengajuan->satuan_kerja_kode ?? '0000';
            $data['file_lampiran'] = $uploader->upload(
                $file, 'bmn/pengajuan', $satkerKode, date('Y'), 'pengajuan-' . time() . '-' . $file->getClientOriginalName()
            );
        }

        $data['updated_by'] = $request->user()?->email;
        $pengajuan->update($data);

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengajuan BMN berhasil diperbarui',
            'data'    => $pengajuan->fresh()->load(['barang', 'satuanKerja', 'pemohonPegawai']),
        ]);
    }

    /**
     * Setujui pengajuan BMN oleh Administrator.
     */
    public function approve(Request $request, int|string $id): JsonResponse
    {
        $pengajuan = BmnPengajuan::find($id);

        if (! $pengajuan) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data pengajuan BMN tidak ditemukan',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'catatan_admin'        => 'nullable|string',
            'bast_nomor'           => 'nullable|string|max:150',
            'nomor_sk_penghapusan' => 'nullable|string|max:150',
            'tanggal_penghapusan'  => 'nullable|date',
            'bast_file'            => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Validasi persetujuan pengajuan gagal',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $approved = $this->pengajuanService->approvePengajuan(
            $pengajuan,
            $validator->validated(),
            $request->file('bast_file'),
            $request->user()?->email
        );

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengajuan BMN berhasil disetujui',
            'data'    => $approved,
        ]);
    }

    /**
     * Tolak pengajuan BMN oleh Administrator.
     */
    public function reject(Request $request, int|string $id): JsonResponse
    {
        $pengajuan = BmnPengajuan::find($id);

        if (! $pengajuan) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data pengajuan BMN tidak ditemukan',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'catatan_admin' => 'required|string',
        ], [
            'catatan_admin.required' => 'Alasan penolakan (catatan admin) wajib diisi.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Validasi penolakan gagal',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $pengajuan->update([
            'status'         => 'ditolak',
            'catatan_admin'  => $request->catatan_admin,
            'disetujui_oleh' => $request->user()?->email ?: 'admin',
            'disetujui_pada' => now('Asia/Jakarta'),
            'updated_by'     => $request->user()?->email,
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengajuan BMN ditolak',
            'data'    => $pengajuan->fresh()->load(['barang', 'satuanKerja', 'pemohonPegawai']),
        ]);
    }

    /**
     * Selesaikan pengajuan BMN (pengembalian pinjaman atau pemeliharaan selesai).
     */
    public function complete(Request $request, int|string $id): JsonResponse
    {
        $pengajuan = BmnPengajuan::find($id);

        if (! $pengajuan) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data pengajuan BMN tidak ditemukan',
            ], 404);
        }

        $completed = $this->pengajuanService->completePengajuan($pengajuan, $request->user()?->email);

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengajuan BMN telah diselesaikan',
            'data'    => $completed,
        ]);
    }

    /**
     * Import pengajuan BMN dari file Excel.
     */
    public function import(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|file|mimes:xlsx,xls,csv|max:10240',
        ], [
            'file.required' => 'File Excel wajib diunggah.',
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

        try {
            DB::beginTransaction();
            $import = new BmnPengajuanImport($request->user()?->email);
            Excel::import($import, $request->file('file'));

            if (count($import->errors) > 0) {
                DB::rollBack();

                return response()->json([
                    'status'  => 'error',
                    'message' => 'Gagal mengimpor data pengajuan BMN.',
                    'errors'  => $import->errors,
                ], 422);
            }

            DB::commit();

            return response()->json([
                'status'  => 'success',
                'message' => "Import berhasil. {$import->importedCount} data pengajuan BMN telah diproses.",
                'count'   => $import->importedCount,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'status'  => 'error',
                'message' => 'Terjadi kesalahan saat memproses file import: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Hapus pengajuan BMN.
     */
    public function destroy(int|string $id, UploaderStorageService $uploader): JsonResponse
    {
        $pengajuan = BmnPengajuan::find($id);

        if (! $pengajuan) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data pengajuan BMN tidak ditemukan',
            ], 404);
        }

        if ($pengajuan->file_lampiran) {
            $uploader->delete($pengajuan->file_lampiran);
        }
        if ($pengajuan->bast_file) {
            $uploader->delete($pengajuan->bast_file);
        }

        $pengajuan->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengajuan BMN berhasil dihapus',
        ]);
    }
}