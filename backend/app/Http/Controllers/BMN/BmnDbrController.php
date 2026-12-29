<?php

namespace App\Http\Controllers\BMN;

use App\Http\Requests\BMN\BuatSnapshotRequest;
use App\Http\Requests\BMN\SimpanPdfSnapshotRequest;
use App\Services\BMN\BmnDbrService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Daftar Barang Ruangan dan snapshot per periode untuk pengguna yang sudah masuk. */
class BmnDbrController extends BmnController
{
    public function __construct(private readonly BmnDbrService $dbr) {}

    public function show(Request $request, int $ruanganId): JsonResponse
    {
        return $this->sukses($this->dbr->untukPengguna($ruanganId, $this->akses($request)));
    }

    public function snapshot(Request $request, int $id): JsonResponse
    {
        return $this->sukses($this->dbr->snapshotUntukPengguna($id, $this->akses($request)));
    }

    public function buatSnapshot(BuatSnapshotRequest $request, int $ruanganId): JsonResponse
    {
        $snapshot = $this->dbr->buatSnapshot($ruanganId, $request->validated('periode'), $request->akses());

        return $this->sukses($snapshot, 'Snapshot DBR tersimpan dan terkunci.', status: 201);
    }

    public function simpanPdf(SimpanPdfSnapshotRequest $request, int $id): JsonResponse
    {
        $snapshot = $this->dbr->simpanPdf($id, $request->validated('pdf_id'), $request->akses());

        return $this->sukses($snapshot, $snapshot['pdf'] ? 'PDF bertanda tangan tersimpan.' : 'PDF bertanda tangan dihapus.');
    }
}
