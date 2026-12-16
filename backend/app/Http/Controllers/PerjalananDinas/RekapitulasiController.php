<?php

namespace App\Http\Controllers\PerjalananDinas;

use App\Exports\RekapByAkunExport;
use App\Exports\RekapByPegawaiExport;
use App\Http\Controllers\Controller;
use App\Services\PerjalananDinas\RekapitulasiService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Controller untuk fitur Rekapitulasi Perjalanan Dinas (Thin Controller).
 *
 * Mengelola HTTP Request dan mendelegasikan logika ke RekapitulasiService.
 */
class RekapitulasiController extends Controller
{
    protected RekapitulasiService $rekapitulasiService;

    public function __construct(RekapitulasiService $rekapitulasiService)
    {
        $this->rekapitulasiService = $rekapitulasiService;
    }

    /**
     * Rekapitulasi biaya per akun anggaran dengan pagination.
     */
    public function byAkun(Request $request): JsonResponse
    {
        $userPegawaiId = $request->user()?->pegawai_id;
        $page = $this->resolvePage($request, 1);
        $perPage = $this->resolvePerPage($request, 10);

        $result = $this->rekapitulasiService->getRekapByAkun($userPegawaiId, $request->all(), $page, $perPage);

        return response()->json([
            'status' => 'success',
            'data' => [
                'items' => $result['items'],
                'pagination' => $result['pagination'],
                'summary' => $result['summary'],
            ],
        ]);
    }

    /**
     * Export Rekapitulasi By Akun ke file Excel.
     */
    public function byAkunExport(Request $request): BinaryFileResponse
    {
        $userPegawaiId = $request->user()?->pegawai_id;
        $result = $this->rekapitulasiService->getRekapByAkun($userPegawaiId, $request->all(), 1, 999999);

        $rows = array_map(fn ($item) => [
            'satker_nama' => $item['satker_nama'] ?? null,
            'kode_akun' => $item['kode_akun'] ?? null,
            'status_surat_tugas' => (bool) ($item['surat_tugas_lengkap'] ?? false),
            'status_laporan' => ($item['biaya_lengkap'] ?? false) ? 'finish' : ($item['status_laporan'] ?? null),
            'status_kwitansi' => ($item['kwitansi_lengkap'] ?? false) ? 'Ada' : 'Tidak Ada',
            'total_biaya' => (float) ($item['total_biaya'] ?? 0),
            'jumlah_jenis_biaya' => (int) ($item['jumlah_jenis_biaya'] ?? 0),
            'total_bukti' => (int) ($item['total_bukti'] ?? 0),
        ], $result['all_items']);

        $fileName = 'rekap_by_akun_'.date('Y-m-d_H-i-s').'.xlsx';

        return Excel::download(new RekapByAkunExport($rows, (float) $result['summary']['total_biaya']), $fileName);
    }

    /**
     * Rekapitulasi biaya per pegawai per bulan dengan pagination.
     */
    public function byPegawai(Request $request): JsonResponse
    {
        $userPegawaiId = $request->user()?->pegawai_id;
        $page = $this->resolvePage($request, 1);
        $perPage = $this->resolvePerPage($request, 10);

        $result = $this->rekapitulasiService->getRekapByPegawai($userPegawaiId, $request->all(), $page, $perPage);

        return response()->json([
            'status' => 'success',
            'data' => [
                'items' => $result['items'],
                'pagination' => $result['pagination'],
                'summary' => $result['summary'],
            ],
        ]);
    }

    /**
     * Export Rekapitulasi By Pegawai ke file Excel.
     */
    public function byPegawaiExport(Request $request): BinaryFileResponse
    {
        $userPegawaiId = $request->user()?->pegawai_id;
        $result = $this->rekapitulasiService->getRekapByPegawai($userPegawaiId, $request->all(), 1, 999999);

        $fileName = 'rekap_by_pegawai_'.date('Y-m-d_H-i-s').'.xlsx';

        return Excel::download(
            new RekapByPegawaiExport($result['all_items'], (float) $result['summary']['total_biaya'], $result['summary']['total_per_bulan']),
            $fileName
        );
    }

    /**
     * Detail rekap biaya per pegawai (per akun) untuk satu bulan.
     */
    public function byPegawaiDetail(Request $request): JsonResponse
    {
        $request->validate([
            'pegawai_id' => 'required|integer|exists:pegawais,id',
            'bulan' => 'required|integer|min:1|max:12',
            'tahun' => 'nullable|integer',
        ]);

        $userPegawaiId = $request->user()?->pegawai_id;
        $result = $this->rekapitulasiService->getDetailByPegawai(
            $userPegawaiId,
            (int) $request->input('pegawai_id'),
            (int) $request->input('bulan'),
            $request->filled('tahun') ? (int) $request->input('tahun') : null,
            $request->input('satuan_kerja_kode'),
            $request->input('search')
        );

        return response()->json([
            'status' => 'success',
            'data' => $result,
        ]);
    }

    /**
     * Download ZIP berisi semua dokumen sesuai filter rekap by akun.
     */
    public function byAkunDownloadZip(Request $request)
    {
        $request->validate([
            'kode_akun' => 'nullable|string',
            'tahun' => 'nullable|integer',
            'satuan_kerja_kode' => 'nullable|string',
        ]);

        $userPegawaiId = $request->user()?->pegawai_id;
        $zipPath = $this->rekapitulasiService->generateZipByAkun($userPegawaiId, $request->all());

        if (! $zipPath) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tidak ada file yang dapat diunduh untuk kriteria ini',
            ], 404);
        }

        $zipFileName = 'rekap-'.($request->input('kode_akun') ?: 'akun').'-'.($request->input('tahun') ?: date('Y')).'.zip';

        return response()->download($zipPath, $zipFileName)->deleteFileAfterSend(true);
    }

    protected function resolvePerPage(Request $request, int $default = 10): int
    {
        foreach (['per_page', 'perPage', 'limit', 'pageSize'] as $k) {
            if ($request->filled($k) && (int) $request->input($k) > 0) {
                return (int) $request->input($k);
            }
        }
        return $default;
    }

    protected function resolvePage(Request $request, int $default = 1): int
    {
        foreach (['page', 'current_page', 'current', 'pageNumber'] as $k) {
            if ($request->filled($k) && (int) $request->input($k) > 0) {
                return (int) $request->input($k);
            }
        }
        return $default;
    }
}
