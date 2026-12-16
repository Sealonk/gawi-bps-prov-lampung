<?php

namespace App\Services\Monitoring;

use App\Models\Pegawai;
use App\Models\PerjadinSuratTugas;
use App\Models\TimKerja;
use App\Support\RoleGroups;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

/**
 * Service untuk menangani kalkulasi matriks monitoring, kalender, dan detail perjadin.
 * Kalkulasi agregasi matriks didelegasikan ke MonitoringMatrixService.
 */
class MonitoringPerjadinService
{
    protected MonitoringMatrixService $matrixService;

    public function __construct(?MonitoringMatrixService $matrixService = null)
    {
        $this->matrixService = $matrixService ?? new MonitoringMatrixService;
    }

    /**
     * Cache helper dengan metadata status hit/miss dan fallback aman saat cache gagal.
     */
    public function rememberMonitoring(string $key, int $seconds, callable $callback): array
    {
        $nowIso = now()->toIso8601String();
        $storeName = config('cache.default');

        try {
            $cached = Cache::get($key);
            if (is_array($cached) && array_key_exists('data', $cached)) {
                return [
                    'data' => $cached['data'],
                    'meta' => [
                        'cache_store' => $storeName,
                        'cache_key' => $key,
                        'cache_ttl_seconds' => $seconds,
                        'cache_hit' => true,
                        'as_of' => $cached['as_of'] ?? $nowIso,
                    ],
                ];
            }

            $data = $callback();
            Cache::put($key, ['data' => $data, 'as_of' => $nowIso], $seconds);

            return [
                'data' => $data,
                'meta' => [
                    'cache_store' => $storeName,
                    'cache_key' => $key,
                    'cache_ttl_seconds' => $seconds,
                    'cache_hit' => false,
                    'as_of' => $nowIso,
                ],
            ];
        } catch (\Throwable $e) {
            return [
                'data' => $callback(),
                'meta' => [
                    'cache_store' => 'none',
                    'cache_key' => $key,
                    'cache_ttl_seconds' => $seconds,
                    'cache_hit' => false,
                    'as_of' => $nowIso,
                ],
            ];
        }
    }

    /**
     * Menghitung data matriks monitoring pegawai atau satuan kerja.
     */
    public function getMatrixData(Request $request): array
    {
        return $this->matrixService->buildMatrixData(
            $request,
            fn (string $key, int $ttl, callable $cb) => $this->rememberMonitoring($key, $ttl, $cb)
        );
    }

    /**
     * Mengambil data event kalender perjalanan dinas berdasarkan rentang tanggal & filter.
     */
    public function getCalendarData(Request $request): array
    {
        $month = $request->query('month');
        $year = $request->query('year');
        $start = $this->normalizeDate($request->query('start'));
        $end = $this->normalizeDate($request->query('end'));

        if ((! $start || ! $end) && $month && $year && ctype_digit((string) $month) && ctype_digit((string) $year)) {
            $monthInt = (int) $month;
            $yearInt = (int) $year;
            if ($monthInt >= 1 && $monthInt <= 12 && $yearInt >= 1970 && $yearInt <= 2100) {
                $start = Carbon::create($yearInt, $monthInt, 1)->format('Y-m-d');
                $end = Carbon::create($yearInt, $monthInt, 1)->endOfMonth()->format('Y-m-d');
            }
        }

        $user = $request->user();
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_manager');

        $requestedSatker = trim((string) $request->query('satuan_kerja_kode', ''));
        $satkerKode = ($isAdmin && $requestedSatker !== '')
            ? $requestedSatker
            : ($user?->pegawai?->satuan_kerja_kode ?? $user?->satuan_kerja_kode);

        $query = PerjadinSuratTugas::with([
            'pelaksanas.pegawai:id,nip_baru,nama',
            'pelaksanas.mitra:id,nik_nip,nama',
            'satuanKerja:id,kode,nama',
        ]);

        if ($satkerKode) {
            $query->where('satuan_kerja_kode', $satkerKode);
        }

        if ($start && $end) {
            $query->where(function ($q) use ($start, $end) {
                $q->whereBetween('tgl_berangkat', [$start, $end])
                    ->orWhereBetween('tgl_pulang', [$start, $end])
                    ->orWhere(fn ($sub) => $sub->where('tgl_berangkat', '<=', $start)->where('tgl_pulang', '>=', $end));
            });
        }

        $timKerjaId = $request->query('tim_kerja_id');
        if ($timKerjaId !== null && $timKerjaId !== '') {
            $timKerja = ctype_digit((string) $timKerjaId) ? TimKerja::find((int) $timKerjaId) : null;
            if ($timKerja && $timKerja->kode) {
                $kodeTim = $timKerja->kode;
                $query->whereHas('pelaksanas.pegawai', fn ($q) => $q->where('tim_kerja_kode', $kodeTim));
            } else {
                $query->whereRaw('1=0');
            }
        }

        $cacheKey = 'monitoring:calendar:v1'
            .':start='.(string) ($start ?? '')
            .':end='.(string) ($end ?? '')
            .':month='.(string) ($month ?? '')
            .':year='.(string) ($year ?? '')
            .':satker='.(string) ($satkerKode ?? '')
            .':tim='.(string) ($timKerjaId ?? '')
            .':admin='.($isAdmin ? '1' : '0');

        return $this->rememberMonitoring($cacheKey, 60, function () use ($query) {
            return $query->orderBy('tgl_berangkat', 'asc')->get()->map(function ($st) {
                $title = $st->judul;
                $count = $st->pelaksanas->count();
                if ($count > 0) {
                    $first = $st->pelaksanas->first();
                    $firstName = $first->pegawai->nama ?? ($first->mitra->nama ?? 'Unknown');
                    $title = $count > 1 ? "($count org) $firstName, dkk - $title" : "$firstName - $title";
                }

                $endDate = $st->tgl_pulang
                    ? $st->tgl_pulang->copy()->addDay()->format('Y-m-d')
                    : $st->tgl_berangkat->copy()->addDay()->format('Y-m-d');

                return [
                    'id' => $st->id,
                    'title' => $title,
                    'start' => $st->tgl_berangkat->format('Y-m-d'),
                    'end' => $endDate,
                    'allDay' => true,
                    'extendedProps' => [
                        'satker' => $st->satuanKerja->nama ?? '-',
                        'status' => $st->status,
                        'no_surat' => $st->no_surat,
                        'tujuan' => strip_tags($st->tujuan_kegiatan),
                        'tanggal_surat' => $st->tgl_surat ? $st->tgl_surat->format('Y-m-d') : null,
                        'lokasi_tujuan' => $st->lokasi_tujuan,
                    ],
                ];
            })->values();
        });
    }

    /**
     * Mengambil rincian daftar surat tugas untuk sel matriks monitoring yang diklik.
     */
    public function getDetailList(Request $request)
    {
        $type = $request->query('type', 'pegawai');
        $year = (int) $request->query('year', date('Y'));
        $month = (int) $request->query('month', date('n'));
        $id = $request->query('id');
        $pembebanan = $request->query('pembebanan');

        $query = PerjadinSuratTugas::with([
            'pelaksanas.pegawai:id,nip_baru,nama',
            'pelaksanas.mitra:id,nik_nip,nama',
            'satuanKerja:id,kode,nama',
        ])
            ->whereYear('tgl_berangkat', $year)
            ->whereMonth('tgl_berangkat', $month);

        $this->matrixService->applyPembebananFilter($query, $pembebanan, 'kode_anggaran');

        if ($type === 'pegawai') {
            if ($id) {
                $nipBaru = Pegawai::whereKey($id)->value('nip_baru');
                $query->whereHas('pelaksanas', fn ($q) => $q->where('nip_nik', $nipBaru)->where('tipe_pelaksana', 'Organik'));
            } else {
                $query->whereHas('pelaksanas');
            }
        } elseif ($type === 'satker' || $type === 'satuan_kerja') {
            if ($id) {
                $query->where('satuan_kerja_kode', $id);
            }
        } else {
            return null;
        }

        $suratTugasList = $query->orderBy('tgl_berangkat', 'asc')->get();

        if (($type === 'satker' || $type === 'satuan_kerja') && ! $id) {
            return $this->flattenSatkerDetailRows($suratTugasList);
        }

        return $suratTugasList->map(function ($st) {
            $pelaksanaNames = $st->pelaksanas
                ->map(fn ($p) => $p->pegawai ? $p->pegawai->nama : ($p->mitra ? $p->mitra->nama : null))
                ->filter()
                ->unique()
                ->values()
                ->all();

            return [
                'id' => $st->id,
                'no_surat' => $st->no_surat,
                'tujuan' => $st->tujuan_kegiatan,
                'lokasi' => $st->lokasi_tujuan,
                'waktu' => $this->formatWaktu($st),
                'pelaksana' => $pelaksanaNames,
                'detail_link' => '/perjalanan-dinas/surat-tugas/'.$st->id,
            ];
        })->values();
    }

    private function flattenSatkerDetailRows($suratTugasList)
    {
        $rows = [];
        foreach ($suratTugasList as $st) {
            $waktu = $this->formatWaktu($st);
            foreach ($st->pelaksanas as $pelaksana) {
                $nama = $pelaksana->pegawai ? $pelaksana->pegawai->nama : ($pelaksana->mitra ? $pelaksana->mitra->nama : null);
                if ($nama === null) {
                    continue;
                }
                $rows[] = [
                    'id' => $st->id,
                    'no_surat' => $st->no_surat,
                    'tujuan' => $st->tujuan_kegiatan,
                    'lokasi' => $st->lokasi_tujuan,
                    'waktu' => $waktu,
                    'pelaksana' => [$nama],
                    'detail_link' => '/perjalanan-dinas/surat-tugas/'.$st->id,
                ];
            }
        }

        return collect($rows)->values();
    }

    private function formatWaktu(PerjadinSuratTugas $st): ?string
    {
        if ($st->tgl_berangkat && $st->tgl_pulang) {
            return $st->tgl_berangkat->format('d M Y').' s.d '.$st->tgl_pulang->format('d M Y');
        }

        return $st->tgl_berangkat ? $st->tgl_berangkat->format('d M Y') : null;
    }

    private function normalizeDate($value): ?string
    {
        if (! $value) {
            return null;
        }
        $raw = trim((string) $value);
        if (strlen($raw) >= 10) {
            $raw = substr($raw, 0, 10);
        }

        return preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/', $raw) ? $raw : null;
    }
}
