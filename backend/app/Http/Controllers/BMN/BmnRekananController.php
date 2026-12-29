<?php

namespace App\Http\Controllers\BMN;

use App\Http\Requests\BMN\FilterBmnRequest;
use App\Http\Requests\BMN\SimpanRekananRequest;
use App\Services\BMN\BmnRekananService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Master rekanan perbaikan, khusus Admin BMN. */
class BmnRekananController extends BmnController
{
    public function __construct(private readonly BmnRekananService $rekanan) {}

    public function index(FilterBmnRequest $request): JsonResponse
    {
        $request->akses()->wajibAdminBmn();

        return $this->daftar($this->rekanan->daftar($request->validated(), $request->akses()));
    }

    public function store(SimpanRekananRequest $request): JsonResponse
    {
        return $this->sukses($this->rekanan->simpan(null, $request->validated(), $request->akses()), 'Data rekanan berhasil disimpan.', status: 201);
    }

    public function update(SimpanRekananRequest $request, int $id): JsonResponse
    {
        return $this->sukses($this->rekanan->simpan($id, $request->validated(), $request->akses()), 'Data rekanan berhasil disimpan.');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->rekanan->hapus($id, $this->aksesAdmin($request));

        return $this->sukses(message: 'Rekanan berhasil dihapus.');
    }
}
