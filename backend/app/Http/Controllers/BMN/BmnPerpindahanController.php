<?php

namespace App\Http\Controllers\BMN;

use App\Http\Requests\BMN\LaporPerpindahanRequest;
use App\Http\Requests\BMN\TolakPerpindahanRequest;
use App\Models\BmnPerpindahan;
use App\Services\BMN\BmnPerpindahanService;
use App\Support\Bmn\BmnPresenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Laporan Barang Berpindah dan keputusannya. */
class BmnPerpindahanController extends BmnController
{
    public function __construct(private readonly BmnPerpindahanService $perpindahan) {}

    public function index(Request $request): JsonResponse
    {
        return $this->sukses($this->perpindahan->menunggu($this->aksesAdmin($request)));
    }

    public function store(LaporPerpindahanRequest $request, int $barangId): JsonResponse
    {
        $laporan = $this->perpindahan->laporkan($barangId, $request->validated(), $request->akses());
        $pesan = $laporan->status === BmnPerpindahan::DISETUJUI
            ? 'Lokasi barang sudah diperbarui.'
            : 'Laporan terkirim. Lokasi berubah setelah disetujui Admin BMN.';

        return $this->sukses(BmnPresenter::perpindahan($laporan), $pesan, status: 201);
    }

    public function setujui(Request $request, int $id): JsonResponse
    {
        $laporan = $this->perpindahan->setujui($id, $this->aksesAdmin($request));

        return $this->sukses(BmnPresenter::perpindahan($laporan), 'Perpindahan disetujui. Lokasi barang sudah diperbarui.');
    }

    public function tolak(TolakPerpindahanRequest $request, int $id): JsonResponse
    {
        $laporan = $this->perpindahan->tolak($id, $request->validated('alasan'), $request->akses());

        return $this->sukses(BmnPresenter::perpindahan($laporan), 'Laporan perpindahan ditolak.');
    }
}
