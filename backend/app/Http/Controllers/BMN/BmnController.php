<?php

namespace App\Http\Controllers\BMN;

use App\Http\Controllers\Controller;
use App\Models\BmnPengajuan;
use App\Support\Bmn\BmnAkses;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Dasar controller BMN. Kesalahan aturan bisnis dijawab oleh `BmnException::render()`. */
abstract class BmnController extends Controller
{
    protected function sukses(mixed $data = null, string $message = 'Berhasil.', array $tambahan = [], int $status = 200): JsonResponse
    {
        return response()->json(['status' => 'success', 'message' => $message, 'data' => $data, ...$tambahan], $status);
    }

    /** @param  array{data: mixed, summary: mixed}  $hasil  Paginator beserta jumlah untuk pill filter */
    protected function daftar(array $hasil): JsonResponse
    {
        $data = $hasil['data'];
        unset($hasil['data']);

        return $this->sukses($data, tambahan: $hasil);
    }

    /** Keadaan akhir pengajuan setelah sebuah aksi; detailnya dimuat ulang oleh frontend. */
    protected function pengajuan(BmnPengajuan $p, string $message, int $status = 200): JsonResponse
    {
        return $this->sukses($p->only(['id', 'nomor_pengajuan', 'status', 'posisi', 'bast_nomor']), $message, status: $status);
    }

    protected function akses(Request $request): BmnAkses
    {
        return BmnAkses::dari($request);
    }

    protected function aksesAdmin(Request $request): BmnAkses
    {
        $akses = $this->akses($request);
        $akses->wajibAdminBmn();

        return $akses;
    }
}
