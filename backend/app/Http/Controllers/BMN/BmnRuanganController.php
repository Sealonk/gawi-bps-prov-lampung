<?php

namespace App\Http\Controllers\BMN;

use App\Http\Requests\BMN\FilterBmnRequest;
use App\Http\Requests\BMN\SimpanRuanganRequest;
use App\Services\BMN\BmnRuanganService;
use App\Support\Bmn\BmnPresenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Master ruangan dan token QR pintunya. */
class BmnRuanganController extends BmnController
{
    public function __construct(private readonly BmnRuanganService $ruangan) {}

    public function index(FilterBmnRequest $request): JsonResponse
    {
        $request->akses()->wajibAdminBmn();

        return $this->daftar($this->ruangan->daftar($request->validated(), $request->akses()));
    }

    /** Pilihan ruangan aktif untuk form, terbuka bagi semua pegawai satker. */
    public function pilihan(Request $request): JsonResponse
    {
        return $this->sukses($this->ruangan->pilihan($this->akses($request)->satkerTulis($request->query('satuan_kerja_kode'))));
    }

    public function store(SimpanRuanganRequest $request): JsonResponse
    {
        $ruangan = $this->ruangan->simpan(null, $request->validated(), $request->akses());

        return $this->sukses(BmnPresenter::ruangan($ruangan->refresh(), true), 'Data ruangan berhasil disimpan.', status: 201);
    }

    public function update(SimpanRuanganRequest $request, int $id): JsonResponse
    {
        $ruangan = $this->ruangan->simpan($id, $request->validated(), $request->akses());

        return $this->sukses(BmnPresenter::ruangan($ruangan, true), 'Data ruangan berhasil disimpan.');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->ruangan->hapus($id, $this->aksesAdmin($request));

        return $this->sukses(message: 'Ruangan berhasil dihapus.');
    }

    public function gantiToken(Request $request, int $id): JsonResponse
    {
        $ruangan = $this->ruangan->gantiToken($id, $this->aksesAdmin($request));

        return $this->sukses(BmnPresenter::ruangan($ruangan, true), 'QR ruangan diganti. Cetak dan tempel ulang QR yang baru.');
    }
}
