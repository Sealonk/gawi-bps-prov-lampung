<?php

namespace App\Http\Controllers\BMN;

use App\Http\Requests\BMN\FilterBmnRequest;
use App\Http\Requests\BMN\SimpanSkPenghapusanRequest;
use App\Http\Requests\BMN\UsulanPenghapusanRequest;
use App\Services\BMN\BmnPenghapusanService;
use App\Services\BMN\BmnSkPenghapusanService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Penampungan Rusak Berat dan SK penghapusan kolektif, khusus Admin BMN. */
class BmnPenghapusanController extends BmnController
{
    public function __construct(
        private readonly BmnPenghapusanService $usulan,
        private readonly BmnSkPenghapusanService $sk,
    ) {}

    public function penampungan(FilterBmnRequest $request): JsonResponse
    {
        $request->akses()->wajibAdminBmn();

        return $this->daftar($this->usulan->penampungan($request->validated(), $request->akses()));
    }

    public function usulkan(UsulanPenghapusanRequest $request): JsonResponse
    {
        return $this->hasilUsulan($this->usulan->usulkan($request->validated('ids'), $request->akses()), 'barang ditandai Diusulkan.');
    }

    public function batalkan(UsulanPenghapusanRequest $request): JsonResponse
    {
        return $this->hasilUsulan($this->usulan->batalkan($request->validated('ids'), $request->akses()), 'usulan dibatalkan. Barang tetap di Penampungan.');
    }

    public function daftarSk(FilterBmnRequest $request): JsonResponse
    {
        $request->akses()->wajibAdminBmn();

        return $this->daftar($this->sk->daftar($request->validated(), $request->akses()));
    }

    public function kandidatSk(Request $request): JsonResponse
    {
        return $this->sukses($this->sk->kandidat($request->integer('sk_id') ?: null, $this->aksesAdmin($request)));
    }

    /** Menyimpan draft SK baru, atau memperbarui draft bila ada ID. */
    public function simpanSk(SimpanSkPenghapusanRequest $request, ?int $id = null): JsonResponse
    {
        return $this->sukses($this->sk->simpan($id, $request->validated(), $request->akses()), 'Draft SK penghapusan tersimpan.', status: $id ? 200 : 201);
    }

    public function hapusSk(Request $request, int $id): JsonResponse
    {
        $this->sk->hapus($id, $this->aksesAdmin($request));

        return $this->sukses(message: 'Draft SK dihapus. Barangnya tetap berstatus Diusulkan.');
    }

    public function selesaikanSk(Request $request, int $id): JsonResponse
    {
        return $this->sukses($this->sk->selesaikan($id, $this->aksesAdmin($request)), 'SK selesai. Semua barangnya sudah dihapuskan dan terkunci.');
    }

    private function hasilUsulan(array $hasil, string $pesan): JsonResponse
    {
        $dilewati = $hasil['dilewati'] > 0 ? " {$hasil['dilewati']} barang lain dilewati karena statusnya tidak sesuai." : '';

        return $this->sukses($hasil, count($hasil['diproses'])." {$pesan}{$dilewati}");
    }
}
