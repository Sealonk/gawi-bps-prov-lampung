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

        $validator = Validator::make($request->all(), [
            'jenis_aktivitas'   => 'nullable|in:kondisi_berkala,mutasi_pemegang,pemeliharaan',
            'kondisi'           => 'required|in:Baik,Rusak Ringan,Rusak Berat',
            'status_penggunaan' => 'nullable|string|max:100',
            'pegawai_nip_baru'  => 'nullable|exists:pegawais,nip_baru',
            'nama_pengguna'     => 'nullable|string|max:150',
            'lokasi_ruangan'    => 'nullable|string|max:150',
            'metode_pencatatan' => 'nullable|in:qr_scan,manual',
            'catatan'           => 'nullable|string',
            'foto_bukti'        => 'nullable|file|mimes:jpg,jpeg,png|max:5120',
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
            $request->file('foto_bukti'),
            $request->user()?->email
        );

        return response()->json([
            'status'  => 'success',
            'message' => 'Riwayat kondisi dan posisi aset BMN berhasil dicatat.',
            'data'    => $riwayat->load('barang'),
        ], 201);
    }

    /**
     * Ambil daftar payload label QR Code (satuan atau batch) untuk cetak stiker aset.
     */
    public function batchLabels(Request $request): JsonResponse
    {
        $scope = $this->resolveSatkerScope($request);
        $ids = array_filter((array) $request->input('ids', []));

        return response()->json([
            'status' => 'success',
            'data'   => $this->trackingService->getBatchQrLabels($ids, $scope),
        ]);
    }

    /**
     * Generate dokumen BAST atau BHST PDF dinamis dan simpan ke penyimpanan berkas.
     */
    public function generateBast(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'jenis_dokumen'         => 'required|in:BAST,BHST',
            'nomor_surat'           => 'nullable|string|max:150',
            'tanggal_surat'         => 'nullable|date',
            'satuan_kerja_kode'     => 'nullable|exists:satuan_kerjas,kode',
            'bmn_pengajuan_id'      => 'nullable|exists:bmn_pengajuans,id',
            'bmn_barang_id'         => 'nullable|exists:bmn_barangs,id',
            'barang_ids'            => 'required_without:bmn_barang_id|array|min:1',
            'barang_ids.*'          => 'integer|exists:bmn_barangs,id',
            'pihak_pertama_nama'    => 'required|string|max:150',
            'pihak_pertama_nip'     => 'nullable|string|max:30',
            'pihak_pertama_jabatan' => 'nullable|string|max:150',
            'pihak_kedua_nama'      => 'required|string|max:150',
            'pihak_kedua_nip'       => 'nullable|string|max:30',
            'pihak_kedua_jabatan'   => 'nullable|string|max:150',
            'keperluan'             => 'nullable|string',
        ], [
            'jenis_dokumen.in'           => 'Jenis dokumen harus BAST atau BHST.',
            'barang_ids.required_without'=> 'Pilih minimal satu aset BMN untuk dicantumkan dalam BAST/BHST.',
            'pihak_pertama_nama.required'=> 'Nama Pihak Pertama (yang menyerahkan) wajib diisi.',
            'pihak_kedua_nama.required'  => 'Nama Pihak Kedua (yang menerima) wajib diisi.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Validasi pembuatan dokumen BAST/BHST gagal',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $result = $this->bastService->generateDokumen($validator->validated(), $request->user()?->email);

        return response()->json([
            'status'  => 'success',
            'message' => "Dokumen {$result['jenis_dokumen']} ({$result['nomor_surat']}) berhasil dibuat.",
            'data'    => $result,
        ], 201);
    }
}