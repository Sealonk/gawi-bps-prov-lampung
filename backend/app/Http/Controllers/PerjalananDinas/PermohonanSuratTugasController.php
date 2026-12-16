<?php

namespace App\Http\Controllers\PerjalananDinas;

use App\Helpers\PayloadHelper;
use App\Http\Controllers\Controller;
use App\Imports\PermohonanImport;
use App\Models\Pegawai;
use App\Models\PerjadinPermohonan;
use App\Models\PerjadinSuratTugas;
use App\Services\PerjalananDinas\PermohonanSuratTugasService;
use App\Support\RoleGroups;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Maatwebsite\Excel\Facades\Excel;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Controller Permohonan Surat Tugas (Thin Controller).
 *
 * Mengelola HTTP endpoint permohonan surat tugas dan mendelegasikan
 * alur kerja bisnis ke PermohonanSuratTugasService.
 */
class PermohonanSuratTugasController extends Controller
{
    public function __construct(
        protected PermohonanSuratTugasService $permohonanService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_admin');
        $satkerKode = (! $isAdmin && $user?->pegawai_id)
            ? Pegawai::whereKey($user->pegawai_id)->value('satuan_kerja_kode')
            : null;

        $result = $this->permohonanService->getPaginatedPermohonan($satkerKode, $request->all(), (int) $request->query('per_page', 10));

        return response()->json(['status' => 'success', 'data' => $result['data'], 'summary' => $result['summary']]);
    }

    public function store(Request $request): JsonResponse
    {
        $request->replace(PayloadHelper::decode($request));

        $validator = Validator::make($request->all(), [
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'judul' => 'required|string',
            'tujuan_kegiatan' => 'required|string',
            'output_kegiatan' => 'nullable|string',
            'sumber_anggaran' => 'nullable|string|max:100',
            'kode_anggaran' => 'nullable|string|max:100',
            'menimbang' => 'nullable|string',
            'mengingat' => 'nullable',
        ]);

        if ($validator->fails()) {
            return response()->json(['status' => 'error', 'message' => 'Validation error', 'errors' => $validator->errors()], 422);
        }

        $parsedPelaksana = $this->permohonanService->parsePelaksanaInput($request->input('pelaksana'));
        $permohonan = $this->permohonanService->createPermohonan(
            $this->extractPermohonanData($request, false),
            $parsedPelaksana,
            $this->getExecutorNipBaru($request)
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Permohonan created successfully',
            'data' => $this->formatPermohonanWithBlocks($permohonan),
        ], 201);
    }

    public function show(string $id): JsonResponse
    {
        $permohonan = $this->permohonanService->findPermohonan($id);
        if (! $permohonan) {
            return response()->json(['status' => 'error', 'message' => 'Permohonan not found'], 404);
        }

        $permohonan->setAttribute('pelaksana', $this->permohonanService->groupPelaksanasToBlocks($permohonan->pelaksanas));

        return response()->json(['status' => 'success', 'data' => $permohonan]);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $request->replace(PayloadHelper::decode($request));
        $permohonan = $this->permohonanService->findPermohonan($id);
        if (! $permohonan) {
            return response()->json(['status' => 'error', 'message' => 'Permohonan not found'], 404);
        }

        if ($guardError = $this->authorizeOwnerDraftOrReject($request, $permohonan, 'Cannot edit in current status')) {
            return $guardError;
        }

        $hasPelaksana = $request->has('pelaksana');
        $parsedPelaksana = $hasPelaksana ? $this->permohonanService->parsePelaksanaInput($request->input('pelaksana')) : null;
        $this->permohonanService->updatePermohonan($permohonan, $this->extractPermohonanData($request, true), $parsedPelaksana, $hasPelaksana);

        return response()->json([
            'status' => 'success',
            'message' => 'Permohonan updated successfully',
            'data' => $this->formatPermohonanWithBlocks($permohonan),
        ]);
    }

    public function destroy(string $id, Request $request): JsonResponse
    {
        $permohonan = $this->permohonanService->findPermohonan($id);
        if (! $permohonan) {
            return response()->json(['status' => 'error', 'message' => 'Permohonan not found'], 404);
        }

        if (! $this->isPerjadinAdmin($request->user()) && ! in_array($permohonan->status, ['draft', 'reject'], true)) {
            return response()->json(['status' => 'error', 'message' => 'Cannot delete in current status'], 422);
        }

        $permohonan->delete();

        return response()->json(['status' => 'success', 'message' => 'Permohonan deleted successfully']);
    }

    public function submit(string $id, Request $request): JsonResponse
    {
        $permohonan = $this->permohonanService->findPermohonan($id);
        if (! $permohonan) {
            return response()->json(['status' => 'error', 'message' => 'Permohonan not found'], 404);
        }

        if ($guardError = $this->authorizeOwnerDraftOrReject($request, $permohonan, 'Cannot submit in current status')) {
            return $guardError;
        }

        $this->permohonanService->submitPermohonan($permohonan, $this->getExecutorNipBaru($request));

        return response()->json(['status' => 'success', 'message' => 'Permohonan submitted successfully', 'data' => $permohonan]);
    }

    public function approve(string $id, Request $request): JsonResponse
    {
        $permohonan = $this->permohonanService->findPermohonan($id);
        if (! $permohonan) {
            return response()->json(['status' => 'error', 'message' => 'Permohonan not found'], 404);
        }
        if ($permohonan->status !== 'submit') {
            return response()->json(['status' => 'error', 'message' => 'Only submitted permohonan can be approved'], 422);
        }

        $payload = PayloadHelper::decode($request);
        $this->permohonanService->approvePermohonan($permohonan, $this->getExecutorNipBaru($request), $payload['catatan'] ?? null);

        return response()->json(['status' => 'success', 'message' => 'Permohonan approved successfully', 'data' => $permohonan]);
    }

    public function reject(string $id, Request $request): JsonResponse
    {
        $permohonan = $this->permohonanService->findPermohonan($id);
        if (! $permohonan) {
            return response()->json(['status' => 'error', 'message' => 'Permohonan not found'], 404);
        }
        if ($permohonan->status !== 'submit') {
            return response()->json(['status' => 'error', 'message' => 'Only submitted permohonan can be rejected'], 422);
        }

        $payload = PayloadHelper::decode($request);
        $this->permohonanService->rejectPermohonan($permohonan, $this->getExecutorNipBaru($request), $payload['catatan'] ?? null);

        return response()->json(['status' => 'success', 'message' => 'Permohonan rejected successfully', 'data' => $permohonan]);
    }

    public function createSuratTugas(Request $request, string $id): JsonResponse
    {
        $permohonan = $this->permohonanService->findPermohonan($id);
        if (! $permohonan) {
            return response()->json(['status' => 'error', 'message' => 'Permohonan not found'], 404);
        }
        if ($permohonan->status !== 'approve') {
            return response()->json(['status' => 'error', 'message' => 'Only approved permohonan can create surat tugas'], 422);
        }
        if (PerjadinSuratTugas::where('permohonan_id', $permohonan->id)->exists()) {
            return response()->json(['status' => 'error', 'message' => 'Surat tugas already created'], 422);
        }

        $request->validate(['tgl_surat' => 'required|date']);
        $createdSurats = $this->permohonanService->generateSuratTugas($permohonan, $request->all(), $this->getExecutorNipBaru($request));

        return response()->json(['status' => 'success', 'message' => 'Surat Tugas created from permohonan', 'data' => $createdSurats]);
    }

    public function updatePelaksana(Request $request, string $id): JsonResponse
    {
        $permohonan = $this->permohonanService->findPermohonan($id);
        if (! $permohonan) {
            return response()->json(['status' => 'error', 'message' => 'Permohonan tidak ditemukan'], 404);
        }

        if (! in_array($permohonan->status, ['draft', 'reject'], true)) {
            return response()->json(['status' => 'error', 'message' => 'Pelaksana tidak dapat diubah pada status saat ini'], 422);
        }

        $rawData = $request->input('data') ?? $request->input('pelaksana') ?? $request->all();
        if (! is_array($rawData)) {
            return response()->json(['status' => 'error', 'message' => 'Format payload pelaksana tidak valid'], 422);
        }

        $validator = Validator::make($rawData, [
            'pegawai' => 'array',
            'pegawai.*.pegawai_id' => 'required|exists:pegawais,id',
            'pegawai.*.is_ketua_tim' => 'boolean',
            'pegawai.*.tgl_berangkat' => 'required|date',
            'pegawai.*.tgl_pulang' => 'required|date|after_or_equal:pegawai.*.tgl_berangkat',
            'pegawai.*.lokasi_tujuan' => 'required|string',
            'mitra' => 'array',
            'mitra.*.mitra_id' => 'required|exists:mitras,id',
            'mitra.*.is_ketua_tim' => 'boolean',
            'mitra.*.tgl_berangkat' => 'required|date',
            'mitra.*.tgl_pulang' => 'required|date|after_or_equal:mitra.*.tgl_berangkat',
            'mitra.*.lokasi_tujuan' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['status' => 'error', 'message' => 'Validasi pelaksana gagal', 'errors' => $validator->errors()], 422);
        }

        $updated = $this->permohonanService->updatePermohonan($permohonan, [], $rawData, true);

        return response()->json([
            'status' => 'success',
            'message' => 'Pelaksana berhasil diperbarui',
            'data' => $updated->pelaksanas,
        ]);
    }

    public function downloadTemplate(): BinaryFileResponse
    {
        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $headers = ['Kode Satuan Kerja', 'Judul', 'Tujuan Kegiatan', 'Output Kegiatan', 'Sumber Anggaran', 'Kode Anggaran', 'Menimbang', 'Mengingat'];

        $col = 'A';
        foreach ($headers as $header) {
            $sheet->setCellValue($col.'1', $header);
            $sheet->getStyle($col.'1')->getFont()->setBold(true);
            $sheet->getColumnDimension($col)->setWidth(30);
            $col++;
        }

        $tempFile = tempnam(sys_get_temp_dir(), 'template_permohonan_');
        (new Xlsx($spreadsheet))->save($tempFile);

        return response()->download($tempFile, 'Template_Import_Permohonan.xlsx')->deleteFileAfterSend(true);
    }

    public function import(Request $request): JsonResponse
    {
        if (! RoleGroups::hasGroup($request->user(), 'superadmin')) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 403);
        }

        $request->validate(['file' => 'required|file|mimes:xlsx,xls,csv']);

        try {
            DB::beginTransaction();
            $import = new PermohonanImport;
            Excel::import($import, $request->file('file'));

            if (! empty($import->errors)) {
                DB::rollBack();

                return response()->json(['status' => 'error', 'message' => 'Import validation error', 'errors' => $import->errors], 422);
            }

            DB::commit();

            return response()->json(['status' => 'success', 'message' => "Import berhasil. {$import->importedCount} data diproses."]);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json(['status' => 'error', 'message' => 'Gagal import: '.$e->getMessage()], 500);
        }
    }

    private function getExecutorNipBaru(Request $request): ?string
    {
        $user = $request->user();

        return $user?->nip_baru ?? $user?->pegawai?->nip_baru;
    }

    private function isPerjadinAdmin($user): bool
    {
        return RoleGroups::hasGroup($user, 'perjadin_manager');
    }

    private function authorizeOwnerDraftOrReject(Request $request, PerjadinPermohonan $permohonan, string $statusMsg): ?JsonResponse
    {
        if ($this->isPerjadinAdmin($request->user())) {
            return null;
        }
        $userNip = $this->getExecutorNipBaru($request);
        if (! $userNip || (string) $permohonan->pembuat_nip_baru !== (string) $userNip) {
            return response()->json(['status' => 'error', 'message' => 'Forbidden'], 403);
        }
        if (! in_array($permohonan->status, ['draft', 'reject'], true)) {
            return response()->json(['status' => 'error', 'message' => $statusMsg], 422);
        }

        return null;
    }

    private function extractPermohonanData(Request $request, bool $onlyIfHasMengingat): array
    {
        $data = $request->only(['satuan_kerja_kode', 'judul', 'tujuan_kegiatan', 'output_kegiatan', 'sumber_anggaran', 'kode_anggaran', 'menimbang']);
        if ($onlyIfHasMengingat ? $request->has('mengingat') : $request->input('mengingat') !== null) {
            $m = $request->input('mengingat');
            $data['mengingat'] = is_array($m) ? json_encode($m) : $m;
        }

        return $data;
    }

    private function formatPermohonanWithBlocks(PerjadinPermohonan $permohonan): PerjadinPermohonan
    {
        $permohonan->load(['satuanKerja', 'pembuat', 'pelaksanas.pegawai', 'pelaksanas.mitra']);
        $permohonan->setAttribute('pelaksana', $this->permohonanService->groupPelaksanasToBlocks($permohonan->pelaksanas));

        return $permohonan;
    }
}
