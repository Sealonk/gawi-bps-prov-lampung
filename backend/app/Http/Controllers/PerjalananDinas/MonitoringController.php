<?php

namespace App\Http\Controllers\PerjalananDinas;

use App\Http\Controllers\Controller;
use App\Services\Monitoring\MonitoringPerjadinService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Controller untuk mengelola data Monitoring Perjalanan Dinas (Matriks, Kalender, Detail).
 * Bertindak sebagai Thin Controller mendelegasikan logika ke MonitoringPerjadinService.
 */
class MonitoringController extends Controller
{
    protected MonitoringPerjadinService $service;

    public function __construct(MonitoringPerjadinService $service)
    {
        $this->service = $service;
    }

    /**
     * Menampilkan data matriks perjalanan dinas (pegawai / satuan kerja).
     */
    public function matrix(Request $request): JsonResponse
    {
        $type = $request->query('type', 'pegawai');
        $year = $request->query('year', date('Y'));
        $pembebanan = $request->query('pembebanan');
        $page = (int) ($request->query('page', 1) ?: 1);

        $defaultPerPage = ($type === 'satker' || $type === 'satuan_kerja') ? 20 : 10;
        $perPage = $request->query('per_page') ?: $request->query('limit');
        $perPage = $perPage !== null && $perPage !== '' ? (int) $perPage : (int) $defaultPerPage;

        $satkerKode = trim((string) $request->query('satuan_kerja_kode', ''));
        $timKerjaId = trim((string) $request->query('tim_kerja_id', ''));
        $search = trim((string) $request->query('search', ''));

        $result = $this->service->getMatrixData($request);

        return response()->json([
            'status' => 'success',
            'data' => $result['data'],
            'meta' => array_merge($result['meta'], [
                'params' => [
                    'type' => $type,
                    'year' => (int) $year,
                    'pembebanan' => $pembebanan,
                    'page' => $page,
                    'per_page' => $perPage,
                    'satuan_kerja_kode' => $satkerKode !== '' ? $satkerKode : null,
                    'tim_kerja_id' => $timKerjaId !== '' ? (int) $timKerjaId : null,
                    'search' => $search !== '' ? $search : null,
                ],
            ]),
        ]);
    }

    /**
     * Menampilkan data kalender perjalanan dinas.
     */
    public function calendar(Request $request): JsonResponse
    {
        $start = $request->query('start');
        $end = $request->query('end');
        $month = $request->query('month');
        $year = $request->query('year');
        $satkerKode = trim((string) $request->query('satuan_kerja_kode', ''));
        $timKerjaId = $request->query('tim_kerja_id');

        $result = $this->service->getCalendarData($request);

        return response()->json([
            'status' => 'success',
            'data' => $result['data'],
            'meta' => array_merge($result['meta'], [
                'params' => [
                    'start' => $start,
                    'end' => $end,
                    'month' => $month ? (int) $month : null,
                    'year' => $year ? (int) $year : null,
                    'satuan_kerja_kode' => $satkerKode !== '' ? $satkerKode : null,
                    'tim_kerja_id' => $timKerjaId !== null && $timKerjaId !== '' ? (int) $timKerjaId : null,
                ],
            ]),
        ]);
    }

    /**
     * Menampilkan detail surat tugas untuk cell matriks yang diklik.
     */
    public function detail(Request $request): JsonResponse
    {
        $data = $this->service->getDetailList($request);
        if ($data === null) {
            return response()->json([
                'status' => 'error',
                'message' => 'Parameter type tidak valid',
            ], 422);
        }

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }
}
