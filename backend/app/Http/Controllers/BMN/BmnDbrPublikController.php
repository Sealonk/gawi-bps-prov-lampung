<?php

namespace App\Http\Controllers\BMN;

use App\Services\BMN\BmnBerkasService;
use App\Services\BMN\BmnDbrService;
use Illuminate\Http\JsonResponse;

/**
 * Halaman tujuan QR pintu ruangan, tanpa login. Hanya membaca, dicari lewat token acak,
 * dan tidak pernah memuat nama pemegang, nilai barang, maupun ID internal barang.
 */
class BmnDbrPublikController extends BmnController
{
    public function __construct(private readonly BmnDbrService $dbr) {}

    public function show(string $token): JsonResponse
    {
        return $this->sukses($this->dbr->untukPublik($token));
    }

    public function snapshot(string $token, int $id): JsonResponse
    {
        return $this->sukses($this->dbr->snapshotUntukPublik($token, $id));
    }

    public function pdf(BmnBerkasService $berkas, string $token, int $id)
    {
        return $berkas->tampilkan($this->dbr->pdfPublik($token, $id));
    }
}
