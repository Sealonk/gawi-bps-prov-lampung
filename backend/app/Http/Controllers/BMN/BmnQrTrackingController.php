<?php

namespace App\Http\Controllers\BMN;

use App\Http\Controllers\Controller;
use App\Models\BmnBarang;
use App\Services\BMN\BmnBastDocumentService;
use App\Services\BMN\BmnQrTrackingService;
use App\Traits\HasSatkerScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class BmnQrTrackingController extends Controller
{
    use HasSatkerScope;

    public function __construct(
        private readonly BmnQrTrackingService $trackingService,
        private readonly BmnBastDocumentService $bastService
    ) {}

    /**
     * Ambil detail aset dan riwayat kondisi/mutasi dari hasil scan QR Code.
     */
    public function scan(string $qrToken): JsonResponse
    {
        $barang = $this->trackingService->getDetailByQrToken($qrToken);

        if (! $barang) {
            return response()->json([
                'status'  => 'error',
                'message' => 'QR Code BMN tidak dikenali atau aset tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data'   => $barang,
        ]);
    }

    /**
     * Catat pembaruan kondisi berkala atau mutasi pemegang aset via QR Scan / manual.
     */
    public function storeTracking(Request $request, int|string $id): JsonResponse
    {
        $barang = BmnBarang::find($id);

        if (! $barang) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data aset BMN tidak ditemukan.',
            ], 404);
        }

        $scope = $this->resolveSatkerScope($request);
        if (! $scope['can_filter'] && $scope['user_satker'] && $barang->satuan_kerja_kode !== $scope['user_satker']) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Anda tidak memiliki akses untuk mencatat tracking aset satker lain.',
            ], 403);
        }

        // Normalisasi alias field lama dari frontend agar tetap kompatibel
        $input = $request->all();
        if (empty($input['kondisi']) && ! empty($input['kondisi_baru'])) {
            $input['kondisi'] = $input['kondisi_baru'];
        }
        if (! array_key_exists('nama_pengguna', $input) && array_key_exists('pemegang_baru', $input)) {
            $input['nama_pengguna'] = $input['pemegang_baru'];
        }
        if (! array_key_exists('lokasi_ruangan', $input) && array_key_exists('lokasi_baru', $input)) {
            $input['lokasi_ruangan'] = $input['lokasi_baru'];
        }
        if (! array_key_exists('catatan', $input) && array_key_exists('keterangan', $input)) {
            $input['catatan'] = $input['keterangan'];
        }
        if (empty($input['tanggal_pencatatan']) && ! empty($input['tanggal_tracking'])) {
            $input['tanggal_pencatatan'] = $input['tanggal_tracking'];
        }
        if (! empty($input['jenis_aktivitas'])) {
            $aliasMap = [
                'stock_opname'   => 'kondisi_berkala',
                'mutasi_ruangan' => 'mutasi_pemegang',
            ];
            $rawAktivitas = strtolower(trim((string) $input['jenis_aktivitas']));
            $input['jenis_aktivitas'] = $aliasMap[$rawAktivitas] ?? $rawAktivitas;
        }

        foreach (['jenis_aktivitas', 'status_penggunaan', 'pegawai_nip_baru', 'lokasi_ruangan', 'tanggal_pencatatan', 'metode_pencatatan'] as $nullableField) {
            if (array_key_exists($nullableField, $input) && is_string($input[$nullableField]) && trim($input[$nullableField]) === '') {
                $input[$nullableField] = null;
            }
        }

        $fotoFile = $request->file('foto_bukti') ?? $request->file('foto_kondisi');
        if ($fotoFile) {
            $input['foto_bukti'] = $fotoFile;
        }

        $validator = Validator::make($input, [
            'jenis_aktivitas'    => 'nullable|in:kondisi_berkala,mutasi_pemegang,pemeliharaan',
            'kondisi'            => 'required|in:Baik,Rusak Ringan,Rusak Berat',
            'status_penggunaan'  => 'nullable|string|max:100',
            'pegawai_nip_baru'   => 'nullable|exists:pegawais,nip_baru',
            'nama_pengguna'      => 'nullable|string|max:150',
            'lokasi_ruangan'     => 'nullable|string|max:150',
            'tanggal_pencatatan' => 'nullable|date',
            'metode_pencatatan'  => 'nullable|in:qr_scan,manual',
            'catatan'            => 'nullable|string',
            'foto_bukti'         => 'nullable|file|mimes:jpg,jpeg,png|max:5120',
        ], [
            'kondisi.required' => 'Kondisi terkini barang wajib dipilih.',
            'kondisi.in'       => 'Kondisi barang harus Baik, Rusak Ringan, atau Rusak Berat.',
            'foto_bukti.max'   => 'Ukuran foto bukti kondisi maksimal 5 MB.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Validasi pencatatan riwayat BMN gagal',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $riwayat = $this->trackingService->catatTracking(
            $barang,
            $validator->validated(),
            $fotoFile,
            $request->user()?->email
        );

        return response()->json([
            'status'  => 'success',
            'message' => 'Riwayat kondisi dan posisi aset BMN berhasil dicatat.',
            'data'    => $riwayat->load('barang'),
        ], 201);
    }

    /**
     * Ambil daftar payload label QR Code (satuan, terpilih, atau semua) untuk cetak stiker aset.
     */
    public function batchLabels(Request $request): JsonResponse
    {
        $scope = $this->resolveSatkerScope($request);
        $rawIdsInput = $request->input('ids', $request->input('barang_ids', []));

        if (is_string($rawIdsInput)) {
            $rawIds = array_filter(explode(',', $rawIdsInput), fn ($v) => trim($v) !== '');
        } elseif (is_array($rawIdsInput)) {
            $rawIds = $rawIdsInput;
        } else {
            $rawIds = [];
        }

        $ids = array_values(array_unique(array_filter(
            array_map('intval', $rawIds),
            fn (int $id) => $id > 0
        )));

        $filters = $request->only(['kategori', 'kondisi', 'tahun', 'search', 'satuan_kerja_kode']);
        $labels = $this->trackingService->getBatchQrLabels($ids, $scope, $filters);

        return response()->json([
            'status' => 'success',
            'total'  => count($labels),
            'data'   => $labels,
        ]);
    }

    /**
     * Generate dokumen BAST, BHST, atau BA Pemusnahan PDF dinamis dan simpan ke penyimpanan berkas.
     */
    public function generateBast(Request $request)
    {
        $input = $request->all();

        // Normalisasi alias field lama
        if (empty($input['jenis_dokumen']) && ! empty($input['jenis'])) {
            $input['jenis_dokumen'] = $input['jenis'];
        }
        if (empty($input['bmn_barang_id']) && ! empty($input['barang_id'])) {
            $input['bmn_barang_id'] = $input['barang_id'];
        }
        if (empty($input['bmn_pengajuan_id']) && ! empty($input['pengajuan_id'])) {
            $input['bmn_pengajuan_id'] = $input['pengajuan_id'];
        }
        if (empty($input['barang_ids']) && ! empty($input['ids'])) {
            $input['barang_ids'] = $input['ids'];
        }

        if (empty($input['jenis_dokumen']) || (is_string($input['jenis_dokumen']) && trim($input['jenis_dokumen']) === '')) {
            $input['jenis_dokumen'] = 'BAST';
        } else {
            $input['jenis_dokumen'] = strtoupper((string) str_replace(['-', ' '], '_', trim((string) $input['jenis_dokumen'])));
        }

        // Bersihkan bmn_barang_id & bmn_pengajuan_id bila kosong / literal 'null' / 'undefined'
        foreach (['bmn_barang_id', 'bmn_pengajuan_id'] as $idField) {
            if (! array_key_exists($idField, $input)) {
                continue;
            }
            $val = $input[$idField];
            if ($val === null || $val === '' || (is_string($val) && in_array(strtolower(trim($val)), ['', 'null', 'undefined'], true))) {
                unset($input[$idField]);
            }
        }

        // Normalisasi barang_ids (dukung array atau CSV string), hapus jika kosong
        if (array_key_exists('barang_ids', $input)) {
            $rawBarangIds = $input['barang_ids'];
            if (is_string($rawBarangIds)) {
                $trimmedIds = trim($rawBarangIds);
                $rawBarangIds = $trimmedIds === '' ? [] : array_map('trim', explode(',', $trimmedIds));
            }
            if (! is_array($rawBarangIds)) {
                unset($input['barang_ids']);
            } else {
                $filtered = array_values(array_filter(
                    $rawBarangIds,
                    fn ($v) => $v !== null && $v !== '' && (! is_string($v) || ! in_array(strtolower(trim($v)), ['null', 'undefined'], true))
                ));
                if (empty($filtered)) {
                    unset($input['barang_ids']);
                } else {
                    $input['barang_ids'] = $filtered;
                }
            }
        }

        foreach ([
            'nomor_surat',
            'tanggal_surat',
            'satuan_kerja_kode',
            'pihak_pertama_nama',
            'pihak_pertama_nip',
            'pihak_pertama_jabatan',
            'pihak_kedua_nama',
            'pihak_kedua_nip',
            'pihak_kedua_jabatan',
            'keperluan',
        ] as $strField) {
            if (array_key_exists($strField, $input) && is_string($input[$strField])) {
                $trimmed = trim($input[$strField]);
                $input[$strField] = ($trimmed === '' || in_array(strtolower($trimmed), ['null', 'undefined'], true))
                    ? null
                    : $trimmed;
            }
        }

        if (array_key_exists('sync_pemegang', $input)) {
            if ($input['sync_pemegang'] === '' || $input['sync_pemegang'] === null) {
                $input['sync_pemegang'] = null;
            } else {
                $parsedBool = filter_var($input['sync_pemegang'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
                $input['sync_pemegang'] = $parsedBool ?? $input['sync_pemegang'];
            }
        }

        $validator = Validator::make($input, [
            'jenis_dokumen'         => 'required|in:BAST,BHST,BA_PEMUSNAHAN',
            'nomor_surat'           => 'nullable|string|max:150',
            'tanggal_surat'         => 'nullable|date',
            'satuan_kerja_kode'     => 'nullable|exists:satuan_kerjas,kode',
            'bmn_pengajuan_id'      => 'nullable|integer|exists:bmn_pengajuans,id',
            'bmn_barang_id'         => 'nullable|integer|exists:bmn_barangs,id',
            'barang_ids'            => 'nullable|required_without_all:bmn_barang_id,bmn_pengajuan_id|array|min:1',
            'barang_ids.*'          => 'integer|exists:bmn_barangs,id',
            'pihak_pertama_nama'    => 'nullable|string|max:150',
            'pihak_pertama_nip'     => 'nullable|string|max:30',
            'pihak_pertama_jabatan' => 'nullable|string|max:150',
            'pihak_kedua_nama'      => 'nullable|string|max:150',
            'pihak_kedua_nip'       => 'nullable|string|max:30',
            'pihak_kedua_jabatan'   => 'nullable|string|max:150',
            'keperluan'             => 'nullable|string',
            'sync_pemegang'         => 'nullable|boolean',
        ], [
            'jenis_dokumen.in'                => 'Jenis dokumen harus BAST, BHST, atau BA_PEMUSNAHAN.',
            'barang_ids.required_without_all' => 'Pilih minimal satu aset BMN atau pengajuan.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Validasi pembuatan dokumen BAST/BHST gagal',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();
        $user = $request->user();
        $data['pihak_pertama_nama'] = $data['pihak_pertama_nama'] ?? ($user?->name ?: $user?->email ?: 'Pengelola BMN');
        $data['pihak_pertama_nip'] = $data['pihak_pertama_nip'] ?? ($user?->nip_baru ?: '-');

        try {
            $result = $this->bastService->generateDokumen(
                $data,
                $user?->email,
                (bool) ($data['sync_pemegang'] ?? false)
            );
        } catch (\Throwable $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal menyusun dokumen PDF: ' . $e->getMessage(),
            ], 500);
        }

        $safeFilename = str_replace(["\r", "\n", '"'], '', $result['filename']);
        $safeNomorHeader = str_replace(["\r", "\n"], '', $result['nomor_surat']);

        return response($result['pdf_binary'], 200, [
            'Content-Type'                  => 'application/pdf',
            'Content-Disposition'           => 'attachment; filename="' . $safeFilename . '"',
            'X-Bast-Nomor'                  => $safeNomorHeader,
            'Access-Control-Expose-Headers' => 'X-Bast-Nomor, Content-Disposition',
        ]);
    }
}