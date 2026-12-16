<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\SavePokRequest;
use App\Models\Pok;
use App\Services\Master\PokService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * Controller: PokController
 * 
 * Thin Controller untuk mengelola Petunjuk Operasional Kegiatan (POK) BPS.
 * Seluruh business logic, query, transaksi, dan ekspor/impor didelegasikan ke PokService.
 * 
 * Standar baris kode: < 180 baris.
 */
class PokController extends Controller
{
    public function __construct(
        protected PokService $service
    ) {}

    /**
     * Tampilkan daftar POK berpaginasi
     */
    public function index(Request $request): JsonResponse
    {
        $baseQuery = Pok::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $baseQuery->where(function ($q) use ($search) {
                $q->where('nama_kegiatan', 'like', "%{$search}%")
                    ->orWhere('kode_kegiatan', 'like', "%{$search}%")
                    ->orWhere('nama_program', 'like', "%{$search}%")
                    ->orWhere('nama_output', 'like', "%{$search}%")
                    ->orWhere('nama_komponen', 'like', "%{$search}%")
                    ->orWhere('full_code', 'like', "%{$search}%");
            });
        }

        foreach ([
            'satuan_kerja_kode',
            'kode_program',
            'kode_kegiatan',
            'kode_output',
            'kode_sub_output',
            'kode_komponen',
        ] as $field) {
            if ($request->filled($field)) {
                $baseQuery->where($field, $request->input($field));
            }
        }

        // Hitung ringkasan jumlah POK per tahun anggaran (sebelum filter tahun_anggaran)
        $byTahun = (clone $baseQuery)
            ->selectRaw('tahun_anggaran, COUNT(*) as total')
            ->whereNotNull('tahun_anggaran')
            ->groupBy('tahun_anggaran')
            ->pluck('total', 'tahun_anggaran')
            ->map(fn ($v) => (int) $v)
            ->all();

        $totalAllYears = array_sum($byTahun);

        if ($request->filled('tahun_anggaran')) {
            $baseQuery->where('tahun_anggaran', $request->input('tahun_anggaran'));
        }

        // Hitung ringkasan tingkat satker POK sebelum filter tingkat diterapkan
        $stats = (clone $baseQuery)->selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN satuan_kerja_kode LIKE '%00' THEN 1 ELSE 0 END) as provinsi,
            SUM(CASE WHEN satuan_kerja_kode IS NOT NULL AND satuan_kerja_kode NOT LIKE '%00' THEN 1 ELSE 0 END) as kabupaten_kota
        ")->first();

        $summary = [
            'total' => $totalAllYears > 0 ? $totalAllYears : (int) ($stats->total ?? 0),
            'provinsi' => (int) ($stats->provinsi ?? 0),
            'kabupaten_kota' => (int) ($stats->kabupaten_kota ?? 0),
            'by_tahun' => $byTahun,
        ];

        $query = (clone $baseQuery)->with('satuanKerja');
        $tingkat = $request->query('tingkat');
        if ($tingkat === 'provinsi') {
            $query->where('satuan_kerja_kode', 'like', '%00');
        } elseif ($tingkat === 'kabupaten_kota') {
            $query->whereNotNull('satuan_kerja_kode')
                ->where('satuan_kerja_kode', 'not like', '%00');
        }

        $perPage = (int) $request->query('per_page', $request->query('limit', 10));
        $data = $query->orderBy('tahun_anggaran')->orderBy('satuan_kerja_kode')->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $data,
            'summary' => $summary,
        ]);
    }

    /**
     * Lookup data POK untuk form dropdown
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
     * Simpan data POK baru
     */
    public function store(SavePokRequest $request): JsonResponse
    {
        try {
            $pok = $this->service->create($request->validated());

            return response()->json([
                'status' => 'success',
                'message' => 'Data POK berhasil ditambahkan',
                'data' => $pok,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menambahkan data POK: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Tampilkan detail POK
     */
    public function show(string $id): JsonResponse
    {
        $pok = $this->service->find($id);

        if (! $pok) {
            return response()->json([
                'status' => 'error',
                'message' => 'Data POK tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $pok,
        ]);
    }

    /**
     * Perbarui data POK
     */
    public function update(SavePokRequest $request, string $id): JsonResponse
    {
        $pok = $this->service->find($id);

        if (! $pok) {
            return response()->json([
                'status' => 'error',
                'message' => 'Data POK tidak ditemukan',
            ], 404);
        }

        try {
            $updated = $this->service->update($pok, $request->validated());

            return response()->json([
                'status' => 'success',
                'message' => 'Data POK berhasil diperbarui',
                'data' => $updated,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal memperbarui data POK: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Hapus data POK
     */
    public function destroy(string $id): JsonResponse
    {
        $pok = $this->service->find($id);

        if (! $pok) {
            return response()->json([
                'status' => 'error',
                'message' => 'Data POK tidak ditemukan',
            ], 404);
        }

        try {
            $this->service->delete($pok);

            return response()->json([
                'status' => 'success',
                'message' => 'Data POK berhasil dihapus',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menghapus data POK: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Impor data POK via file Excel
     */
    public function import(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|file|mimes:xlsx,xls,csv|max:10240',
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
                    'message' => 'Gagal import data. Terdapat kesalahan pada data.',
                    'errors' => $result['errors'],
                ], 422);
            }

            return response()->json([
                'status' => 'success',
                'message' => "Berhasil mengimport {$result['count']} data POK",
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Import failed: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Ekspor data POK ke file Excel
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
