<?php

namespace App\Http\Controllers\Dokumen;

use App\Http\Controllers\Controller;
use App\Models\Dokumen;
use App\Models\DokumenSuratKode;
use Illuminate\Http\Request;

class DokumenController extends Controller
{
    public function index(Request $request)
    {
        $query = Dokumen::with(['satuanKerja', 'kodeSurat', 'pembuat']);

        if ($request->has('jenis')) {
            $query->where('jenis', $request->jenis);
        }

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('nomor', 'like', "%{$search}%")
                    ->orWhere('judul', 'like', "%{$search}%")
                    ->orWhere('created_by', 'like', "%{$search}%");
            });
        }

        if ($request->has('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->has('tahun')) {
            $query->where('tahun', $request->tahun);
        }

        if ($request->has('bulan') && $request->bulan) {
            $query->whereMonth('tanggal', $request->bulan);
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        $perPage = $request->query('per_page', 10);
        $sortBy = $request->query('sort_by', 'created_at');
        $sortOrder = $request->query('sort_order', 'desc');

        $query->orderBy($sortBy, $sortOrder);

        $dokumens = $query->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $dokumens,
        ]);
    }

    public function show($id)
    {
        $dokumen = Dokumen::with(['satuanKerja', 'kodeSurat', 'pembuat', 'verifier'])
            ->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'data' => $dokumen,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'tanggal' => 'required|date',
            'judul' => 'required|string|max:255',
            'jenis' => 'required|in:surat-masuk,surat-keluar,sertifikat,penghargaan,laporan,nota-dinas,memo,sop,koperasi,dwp,fp-bos',
            'satuan_kerja_kode' => 'required|string|max:10',
            'tahun' => 'required|integer|min:2000|max:2100',
            'detail' => 'nullable|array',
            'kode_surat_id' => 'nullable|exists:dokumen_surat_kodes,id',
            'ettd' => 'nullable|boolean',
            'disposisi' => 'nullable|string|max:100',
        ]);

        $validated['created_by'] = $request->user()->email;
        $validated['status'] = 'draft';

        // Generate nomor_urut
        $maxUrut = Dokumen::where('jenis', $validated['jenis'])
            ->where('tahun', $validated['tahun'])
            ->where('satuan_kerja_kode', $validated['satuan_kerja_kode'])
            ->max('nomor_urut') ?? 0;
        $validated['nomor_urut'] = $maxUrut + 1;

        $dokumen = Dokumen::create($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Dokumen berhasil dibuat',
            'data' => $dokumen,
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $dokumen = Dokumen::findOrFail($id);

        $validated = $request->validate([
            'tanggal' => 'sometimes|date',
            'judul' => 'sometimes|string|max:255',
            'detail' => 'nullable|array',
            'kode_surat_id' => 'nullable|exists:dokumen_surat_kodes,id',
            'ettd' => 'nullable|boolean',
            'disposisi' => 'nullable|string|max:100',
        ]);

        $dokumen->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Dokumen berhasil diperbarui',
            'data' => $dokumen,
        ]);
    }

    public function destroy($id)
    {
        $dokumen = Dokumen::findOrFail($id);
        $dokumen->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Dokumen berhasil dihapus',
        ]);
    }

    public function kodes(Request $request)
    {
        $query = DokumenSuratKode::query();

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('kode_tk2', 'like', "%{$search}%")
                    ->orWhere('nama_tk2', 'like', "%{$search}%")
                    ->orWhere('kode_tk3', 'like', "%{$search}%")
                    ->orWhere('nama_tk3', 'like', "%{$search}%");
            });
        }

        if ($request->has('kode_tk1')) {
            $query->where('kode_tk1', $request->kode_tk1);
        }

        if ($request->has('kode_tk2')) {
            $query->where('kode_tk2', $request->kode_tk2);
        }

        $kodes = $query->orderBy('kode_tk1')
            ->orderBy('kode_tk2')
            ->orderBy('kode_tk3')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $kodes,
        ]);
    }

    public function monitoring(Request $request)
    {
        $tahun = $request->query('tahun', date('Y'));
        $bulan = $request->query('bulan', null);
        $satkerKode = $request->query('satuan_kerja_kode', null);

        $jenisList = [
            'surat-masuk', 'surat-keluar', 'sertifikat', 'penghargaan',
            'laporan', 'nota-dinas', 'memo', 'sop', 'koperasi', 'dwp', 'fp-bos'
        ];

        $statusList = ['draft', 'proses', 'approved', 'final', 'rejected'];

        $baseQuery = function ($query) use ($tahun, $bulan, $satkerKode) {
            $query->whereYear('tanggal', $tahun);
            if ($bulan) {
                $query->whereMonth('tanggal', $bulan);
            }
            if ($satkerKode) {
                $query->where('satuan_kerja_kode', $satkerKode);
            }
        };

        if ($bulan) {
            // Bar chart: count per category per status for specific month
            $chartData = [];
            foreach ($jenisList as $jenis) {
                foreach ($statusList as $status) {
                    $chartData[$jenis][$status] = Dokumen::where('jenis', $jenis)
                        ->where('status', $status)
                        ->tap($baseQuery)
                        ->count();
                }
            }
            $chartType = 'bar';
            $months = [];
        } else {
            // Line chart: count per category per month for the year
            $chartData = [];
            foreach ($jenisList as $jenis) {
                $monthly = [];
                for ($m = 1; $m <= 12; $m++) {
                    $monthly[] = Dokumen::where('jenis', $jenis)
                        ->whereYear('tanggal', $tahun)
                        ->whereMonth('tanggal', $m)
                        ->when($satkerKode, fn($q) => $q->where('satuan_kerja_kode', $satkerKode))
                        ->count();
                }
                $chartData[$jenis] = $monthly;
            }
            $chartType = 'line';
            $months = collect(range(1, 12))->map(function ($m) {
                return \Carbon\Carbon::create()->month($m)->locale('id')->isoFormat('MMM');
            })->toArray();
        }

        $allQuery = Dokumen::with(['satuanKerja', 'kodeSurat', 'pembuat'])
            ->whereYear('tanggal', $tahun);

        if ($bulan) {
            $allQuery->whereMonth('tanggal', $bulan);
        }
        if ($satkerKode) {
            $allQuery->where('satuan_kerja_kode', $satkerKode);
        }

        $allDokumens = $allQuery->orderBy('tanggal', 'desc')
            ->orderBy('jenis')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => [
                'chart_type' => $chartType,
                'chart' => $chartData,
                'categories' => $jenisList,
                'statuses' => $statusList,
                'months' => $months,
                'dokumens' => $allDokumens,
            ],
        ]);
    }
}
