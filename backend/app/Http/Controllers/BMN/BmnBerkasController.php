<?php

namespace App\Http\Controllers\BMN;

use App\Http\Requests\BMN\UnggahBerkasRequest;
use App\Services\BMN\BmnBerkasService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Unggah dan baca foto atau dokumen BMN. Akses baca diperiksa per berkas. */
class BmnBerkasController extends BmnController
{
    public function __construct(private readonly BmnBerkasService $berkas) {}

    public function store(UnggahBerkasRequest $request): JsonResponse
    {
        $berkas = $this->berkas->simpan($request->file('file'), $request->akses());

        return $this->sukses($berkas->ringkas(), 'Berkas berhasil diunggah.', status: 201);
    }

    public function show(Request $request, string $id)
    {
        return $this->berkas->tampilkan($this->berkas->cari($id, $this->akses($request)));
    }
}
