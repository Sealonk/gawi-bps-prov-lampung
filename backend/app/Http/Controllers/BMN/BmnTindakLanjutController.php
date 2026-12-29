<?php

namespace App\Http\Controllers\BMN;

use App\Http\Requests\BMN\AksiTindakLanjutRequest;
use App\Http\Requests\BMN\FilterBmnRequest;
use App\Http\Requests\BMN\RekapPemeliharaanRequest;
use App\Services\BMN\BmnPerbaikanService;
use App\Services\BMN\BmnRekapService;
use App\Services\BMN\BmnTindakLanjutService;
use Illuminate\Http\JsonResponse;

/** Antrean dan aksi petugas. Izin setiap aksi diperiksa di `AksiTindakLanjutRequest`. */
class BmnTindakLanjutController extends BmnController
{
    public function __construct(
        private readonly BmnTindakLanjutService $tindakLanjut,
        private readonly BmnPerbaikanService $perbaikan,
    ) {}

    public function index(FilterBmnRequest $request): JsonResponse
    {
        $request->akses()->wajibPetugas();

        return $this->daftar($this->tindakLanjut->daftar($request->validated(), $request->akses()));
    }

    public function rekap(RekapPemeliharaanRequest $request, BmnRekapService $rekap): JsonResponse
    {
        return $this->sukses($rekap->pemeliharaan($request->validated('dari'), $request->validated('sampai'), $request->akses()));
    }

    public function setujui(AksiTindakLanjutRequest $request, int $id): JsonResponse
    {
        return $this->pengajuan($this->tindakLanjut->setujui($id, $request->validated(), $request->akses()), 'Pengajuan berhasil diproses.');
    }

    public function tolak(AksiTindakLanjutRequest $request, int $id): JsonResponse
    {
        return $this->pengajuan($this->tindakLanjut->tolak($id, $request->validated('alasan'), $request->akses()), 'Pengajuan ditolak.');
    }

    public function rekomendasi(AksiTindakLanjutRequest $request, int $id): JsonResponse
    {
        $tiket = $this->perbaikan->isiRekomendasi($id, $request->validated('rekomendasi'), $request->akses());

        return $this->pengajuan($tiket, 'Rekomendasi tersimpan dan diteruskan ke Admin BMN.');
    }

    public function teruskan(AksiTindakLanjutRequest $request, int $id): JsonResponse
    {
        $tiket = $this->perbaikan->teruskan($id, (int) $request->validated('rekanan_id'), $request->validated('catatan'), $request->akses());

        return $this->pengajuan($tiket, 'Pengajuan diteruskan ke rekanan.');
    }

    public function gantiRekanan(AksiTindakLanjutRequest $request, int $id): JsonResponse
    {
        $tiket = $this->perbaikan->gantiRekanan($id, (int) $request->validated('rekanan_id'), $request->validated('alasan'), $request->akses());

        return $this->pengajuan($tiket, 'Perbaikan dipindahkan ke rekanan lain.');
    }

    public function tunda(AksiTindakLanjutRequest $request, int $id): JsonResponse
    {
        $tutup = (bool) $request->validated('tutup');
        $tiket = $this->perbaikan->tunda($id, $request->validated('alasan'), $tutup, $request->akses());

        return $this->pengajuan($tiket, ($tutup ? 'Tiket ditutup.' : 'Perbaikan ditunda.').' Barang belum bisa digunakan.');
    }

    public function selesaiLangsung(AksiTindakLanjutRequest $request, int $id): JsonResponse
    {
        ['hasil' => $hasil, 'catatan' => $catatan] = $request->validated();
        $tiket = $this->perbaikan->selesaikanLangsung($id, $hasil, $catatan, $request->validated('nota_id'), $request->akses());

        return $this->pengajuan($tiket, 'Tiket selesai. Kondisi barang sudah diperbarui.');
    }

    public function selesai(AksiTindakLanjutRequest $request, int $id): JsonResponse
    {
        $tiket = $this->perbaikan->selesaikan($id, $request->validated('catatan'), $request->validated('nota_id'), $request->akses());

        return $this->pengajuan($tiket, 'Perbaikan selesai. Barang menunggu diserahkan kembali.');
    }

    public function nota(AksiTindakLanjutRequest $request, int $id): JsonResponse
    {
        return $this->pengajuan($this->perbaikan->simpanNota($id, $request->validated('nota_id'), $request->akses()), 'Nota perbaikan tersimpan.');
    }

    public function serahKembali(AksiTindakLanjutRequest $request, int $id): JsonResponse
    {
        return $this->pengajuan($this->perbaikan->serahkanKembali($id, $request->validated('catatan'), $request->akses()), 'Barang sudah diserahkan kembali.');
    }

    public function tidakBisa(AksiTindakLanjutRequest $request, int $id): JsonResponse
    {
        $tiket = $this->perbaikan->tidakBisaDiperbaiki($id, $request->validated('alasan'), $request->akses());

        return $this->pengajuan($tiket, 'Kondisi menjadi Rusak Berat. Barang masuk Penampungan penghapusan.');
    }
}
