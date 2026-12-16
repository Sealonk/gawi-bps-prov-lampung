<?php

namespace App\Http\Controllers\PerjalananDinas;

use App\Http\Controllers\Controller;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinRincianBiaya;
use App\Services\PerjalananDinas\RincianBiayaPdfService;
use App\Services\PerjalananDinas\RincianBiayaService;
use App\Support\RoleGroups;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;

/**
 * Controller Rincian Biaya Perjalanan Dinas (Thin Controller).
 *
 * Mengelola HTTP endpoint dan mendelegasikan logika ke RincianBiayaService & RincianBiayaPdfService.
 */
class RincianBiayaController extends Controller
{
    protected RincianBiayaService $rincianBiayaService;
    protected RincianBiayaPdfService $rincianBiayaPdfService;

    public function __construct(
        RincianBiayaService $rincianBiayaService,
        RincianBiayaPdfService $rincianBiayaPdfService
    ) {
        $this->rincianBiayaService = $rincianBiayaService;
        $this->rincianBiayaPdfService = $rincianBiayaPdfService;
    }

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = (int) $request->query('per_page', $request->query('limit', 10));
        $filters = $request->all();
        $paginator = $this->rincianBiayaService->getPaginatedLaporanBiaya($filters, $perPage);
        $summary = $this->rincianBiayaService->getLaporanBiayaSummary($filters);

        return response()->json([
            'status' => 'success',
            'data' => $paginator,
            'summary' => $summary,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'laporan_id' => 'required',
            'pelaksana_id' => 'required|exists:perjadin_surat_tugas_pelaksanas,id',
            'jenis_biaya' => 'nullable|string|max:100',
            'jumlah' => 'required|integer|min:1',
            'satuan' => 'required|numeric|min:0',
            'biaya' => 'nullable|numeric',
            'keterangan' => 'nullable|string',
            'status' => 'boolean',
            'is_dpr' => 'nullable|boolean',
            'bukti_file' => 'nullable|file|max:5120',
        ]);

        $laporan = $this->rincianBiayaService->findLaporan($request->input('laporan_id'));
        if (! $laporan) {
            return response()->json(['status' => 'error', 'message' => 'Laporan not found'], 404);
        }

        if ($this->isUangRepresentatif($request->input('jenis_biaya')) && ! $this->canManageUangRepresentatif($request->user())) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya role perjadin-operator-keuangan yang diizinkan menambahkan Uang Representatif.',
            ], 403);
        }

        $rincianBiaya = $this->rincianBiayaService->createRincianBiaya(
            $laporan,
            $request->all(),
            $request->file('bukti_file')
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Rincian Biaya created successfully',
            'data' => $rincianBiaya,
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id): JsonResponse
    {
        $laporan = $this->rincianBiayaService->findLaporan($id);
        if (! $laporan) {
            return response()->json(['status' => 'error', 'message' => 'Laporan not found'], 404);
        }

        $surat = $laporan->suratTugas;
        $pelaksanas = $surat?->pelaksanas ? $surat->pelaksanas->map(fn ($p) => [
            'id' => $p->id,
            'nama' => $p->pegawai?->nama ?: ($p->mitra?->nama ?: '-'),
            'is_ketua_tim' => $p->is_ketua_tim,
        ]) : [];

        return response()->json([
            'status' => 'success',
            'data' => [
                'laporan_id' => $laporan->id,
                'slug' => $laporan->slug,
                'surat_tugas' => [
                    'id' => $surat?->id,
                    'no_surat' => $surat?->no_surat,
                    'tujuan' => $surat?->tujuan_kegiatan,
                    'lokasi' => $surat?->lokasi_tujuan,
                ],
                'pelaksanas' => $pelaksanas,
                'rincian_biayas' => $laporan->rincianBiayas,
            ],
        ]);
    }

    /**
     * View/stream file bukti.
     */
    public function viewBukti(Request $request, string $id, int $index)
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized. Please login.'], 401);
        }

        $rincian = PerjadinRincianBiaya::with(['laporan.suratTugas.pelaksanas'])->find($id);
        if (! $rincian || ! $rincian->laporan) {
            return response()->json(['status' => 'error', 'message' => 'Rincian Biaya or Laporan not found'], 404);
        }

        if (! $this->rincianBiayaService->checkUserCanViewBukti($user, $rincian->laporan)) {
            return response()->json(['status' => 'error', 'message' => 'You do not have access to this bukti'], 403);
        }

        $absolutePath = $this->rincianBiayaService->getBuktiPhysicalPath($rincian, $index);
        if (! $absolutePath) {
            return response()->json(['status' => 'error', 'message' => 'File not found'], 404);
        }

        return response()->file($absolutePath, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="'.basename($absolutePath).'"',
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $rincianBiaya = PerjadinRincianBiaya::find($id);
        if (! $rincianBiaya) {
            return response()->json(['status' => 'error', 'message' => 'Rincian Biaya not found'], 404);
        }

        $user = $request->user();
        $canBypassFinish = RoleGroups::hasGroup($user, 'rincian_biaya_bypass');

        if (! $canBypassFinish && $rincianBiaya->laporan?->status_laporan === 'finish') {
            return response()->json(['status' => 'error', 'message' => 'Rincian Biaya cannot be edited because Laporan is finished'], 422);
        }

        $isRepresentatifTarget = $this->isUangRepresentatif($rincianBiaya->jenis_biaya)
            || $this->isUangRepresentatif($request->input('jenis_biaya'));
        if ($isRepresentatifTarget && ! $this->canManageUangRepresentatif($user)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya role perjadin-operator-keuangan yang diizinkan mengelola Uang Representatif.',
            ], 403);
        }

        $request->validate([
            'jenis_biaya' => 'nullable|string|max:100',
            'jumlah' => 'nullable|integer|min:1',
            'satuan' => 'nullable|numeric|min:0',
            'biaya' => 'nullable|numeric',
            'keterangan' => 'nullable|string',
            'status' => 'boolean',
            'is_dpr' => 'nullable|boolean',
            'bukti_file' => 'nullable|file|max:5120',
        ]);

        $this->rincianBiayaService->updateRincianBiaya($rincianBiaya, $request->all(), $request->file('bukti_file'));

        return response()->json([
            'status' => 'success',
            'message' => 'Rincian Biaya updated successfully',
            'data' => $rincianBiaya,
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id, Request $request): JsonResponse
    {
        $rincianBiaya = PerjadinRincianBiaya::find($id);
        if (! $rincianBiaya) {
            return response()->json(['status' => 'error', 'message' => 'Rincian Biaya not found'], 404);
        }

        $user = $request->user();
        $canBypassFinish = RoleGroups::hasGroup($user, 'rincian_biaya_bypass');

        if (! $canBypassFinish && $rincianBiaya->laporan?->status_laporan === 'finish') {
            return response()->json(['status' => 'error', 'message' => 'Rincian Biaya cannot be deleted because Laporan is finished'], 422);
        }

        if ($this->isUangRepresentatif($rincianBiaya->jenis_biaya) && ! $this->canManageUangRepresentatif($user)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya role perjadin-operator-keuangan yang diizinkan menghapus Uang Representatif.',
            ], 403);
        }

        $this->rincianBiayaService->deleteRincianBiaya($rincianBiaya);

        return response()->json([
            'status' => 'success',
            'message' => 'Rincian Biaya deleted successfully',
        ]);
    }

    /**
     * Generate PDF Rincian Biaya.
     */
    public function generatePdf(Request $request, string $slug): Response
    {
        $laporan = $this->rincianBiayaService->findLaporan($slug);
        if (! $laporan) {
            return response()->json(['status' => 'error', 'message' => 'Laporan not found'], 404);
        }

        if (! $request->filled('pelaksana_id')) {
            return response()->json(['status' => 'error', 'message' => 'Pelaksana harus dipilih terlebih dahulu'], 422);
        }

        $pelaksana = $laporan->suratTugas?->pelaksanas?->firstWhere('id', (int) $request->input('pelaksana_id'));
        if (! $pelaksana) {
            return response()->json(['status' => 'error', 'message' => 'Pelaksana not found'], 404);
        }

        if ((int) $pelaksana->status_kehadiran !== 1) {
            return response()->json(['status' => 'error', 'message' => 'SPD tidak dapat digenerate karena pelaksana tidak berangkat perjalanan dinas'], 422);
        }

        $storedSpd = $pelaksana->getSpdPayload();
        $resolvedSpdNo = trim((string) $request->input('spd_no')) ?: ($storedSpd['no'] ?? '');
        $resolvedSpdTanggal = trim((string) $request->input('spd_tanggal')) ?: ($storedSpd['tgl'] ?? '');

        if ($resolvedSpdNo === '' || $resolvedSpdTanggal === '') {
            return response()->json(['status' => 'error', 'message' => 'Nomor SPD dan tanggal SPD harus disimpan terlebih dahulu untuk pelaksana yang dipilih'], 422);
        }

        $pdfResult = $this->rincianBiayaPdfService->renderSinglePelaksanaPdf($laporan, $pelaksana, [
            'spd_no' => $resolvedSpdNo,
            'spd_tanggal' => $resolvedSpdTanggal,
        ]);

        return response($pdfResult['content'], 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="'.$pdfResult['filename'].'"',
        ]);
    }

    /**
     * Memeriksa apakah jenis biaya termasuk kategori Uang Representatif.
     */
    private function isUangRepresentatif(?string $jenisBiaya): bool
    {
        return str_contains(mb_strtolower(trim((string) $jenisBiaya)), 'representatif');
    }

    /**
     * Hanya role perjadin-operator-keuangan yang berhak mengelola Uang Representatif.
     */
    private function canManageUangRepresentatif($user): bool
    {
        return RoleGroups::hasGroup($user, 'perjadin_operator_keuangan');
    }
}
