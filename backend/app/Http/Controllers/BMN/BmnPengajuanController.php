<?php

namespace App\Http\Controllers\BMN;

use App\Http\Requests\BMN\FilterBmnRequest;
use App\Http\Requests\BMN\SimpanPengajuanRequest;
use App\Services\BMN\BmnBastDocumentService;
use App\Services\BMN\BmnFormulirPengajuanService;
use App\Services\BMN\BmnPengajuanService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/** Pengajuan BMN dari sisi pegawai: daftar, draft, kirim, dan dokumen BAST. */
class BmnPengajuanController extends BmnController
{
    public function __construct(
        private readonly BmnPengajuanService $pengajuan,
        private readonly BmnFormulirPengajuanService $formulir,
    ) {}

    public function index(FilterBmnRequest $request): JsonResponse
    {
        return $this->daftar($this->pengajuan->daftar($request->validated(), $request->akses()));
    }

    public function show(Request $request, int $id): JsonResponse
    {
        return $this->sukses($this->pengajuan->detail($id, $this->akses($request)));
    }

    public function draft(Request $request, int $id): JsonResponse
    {
        return $this->sukses($this->pengajuan->draft($id, $this->akses($request)));
    }

    public function pinjamanAktif(Request $request): JsonResponse
    {
        return $this->sukses($this->pengajuan->pinjamanAktif($request->string('nip')->toString() ?: null, $this->akses($request)));
    }

    /** Menyimpan draft baru, atau memperbarui draft bila ada ID. */
    public function simpanDraft(SimpanPengajuanRequest $request, ?int $id = null): JsonResponse
    {
        $draft = $this->formulir->simpanDraft($id, $request->validated(), $request->akses());

        return $this->pengajuan($draft, 'Draft tersimpan.', $id ? 200 : 201);
    }

    /** Mengirim formulir, baik dari draft maupun langsung. */
    public function kirim(SimpanPengajuanRequest $request, ?int $id = null): JsonResponse
    {
        return $this->pengajuan($this->formulir->kirim($id, $request->validated(), $request->akses()), 'Pengajuan berhasil dikirim.');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->formulir->hapusDraft($id, $this->akses($request));

        return $this->sukses(message: 'Draft berhasil dihapus.');
    }

    public function bast(Request $request, BmnBastDocumentService $dokumen, int $id): Response
    {
        ['nama' => $nama, 'isi' => $isi] = $dokumen->buat($id, $this->akses($request));

        return response($isi, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "attachment; filename=\"{$nama}\"",
        ]);
    }
}
