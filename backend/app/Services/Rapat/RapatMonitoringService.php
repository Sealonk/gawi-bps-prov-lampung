<?php

namespace App\Services\Rapat;

use App\Models\RapatBooking;
use App\Models\RapatTindakLanjut;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Service Layer: RapatMonitoringService
 * 
 * Mengelola kalkulasi statistik monitoring, grafik tren rapat,
 * agregasi tindak lanjut, dan rekapitulasi data rapat per satker.
 */
class RapatMonitoringService
{
    public function getMonitoringStats(int $bulan, int $tahun): array
    {
        $baseQuery = RapatBooking::whereMonth('tanggal', $bulan)
            ->whereYear('tanggal', $tahun);

        $total = (clone $baseQuery)->count();
        $finished = (clone $baseQuery)->where('status', RapatBooking::STATUS_SELESAI)->count();
        $ongoing = (clone $baseQuery)->where('tanggal', '<=', now())
            ->where('tanggal', '>=', now()->subDays(7))
            ->where('status', '!=', RapatBooking::STATUS_SELESAI)
            ->where('status', '!=', RapatBooking::STATUS_DITOLAK)
            ->count();
        $upcoming = (clone $baseQuery)->where('tanggal', '>', now())->count();

        $trend = RapatBooking::selectRaw('MONTH(tanggal) as bulan, COUNT(*) as total')
            ->whereYear('tanggal', $tahun)
            ->groupBy('bulan')
            ->orderBy('bulan')
            ->get();

        $jenisDistribution = RapatBooking::selectRaw('jenis_rapat, COUNT(*) as total')
            ->whereMonth('tanggal', $bulan)
            ->whereYear('tanggal', $tahun)
            ->groupBy('jenis_rapat')
            ->get();

        return [
            'total' => $total,
            'finished' => $finished,
            'ongoing' => $ongoing,
            'upcoming' => $upcoming,
            'trend' => $trend,
            'jenis_distribution' => $jenisDistribution,
        ];
    }

    public function getMonitoringChart(int $tahun, string $period = 'daily', ?int $bulan = null): array
    {
        $baseQuery = RapatBooking::whereYear('tanggal', $tahun);

        if ($period === 'monthly') {
            $labels = [];
            for ($m = 1; $m <= 12; $m++) {
                $labels[] = Carbon::create($tahun, $m, 1)->locale('id')->isoFormat('MMM');
            }

            $totals = [];
            $byJenis = ['online' => [], 'offline' => [], 'hybrid' => []];
            for ($m = 1; $m <= 12; $m++) {
                $count = (clone $baseQuery)->whereMonth('tanggal', $m)->count();
                $totals[] = $count;

                foreach (['online', 'offline', 'hybrid'] as $jenis) {
                    $byJenis[$jenis][] = (clone $baseQuery)
                        ->whereMonth('tanggal', $m)
                        ->where('jenis_rapat', $jenis)
                        ->count();
                }
            }
        } elseif ($period === 'weekly') {
            if ($bulan) {
                $targetMonth = Carbon::create($tahun, $bulan, 1);
                $weeksInMonth = $targetMonth->daysInMonth <= 28 ? 4 : 5;
                $labels = [];
                for ($w = 1; $w <= $weeksInMonth; $w++) {
                    $labels[] = 'Week '.$w;
                }

                $totals = [];
                $byJenis = ['online' => [], 'offline' => [], 'hybrid' => []];

                for ($w = 1; $w <= $weeksInMonth; $w++) {
                    $startDay = ($w - 1) * 7 + 1;
                    $endDay = min($startDay + 6, $targetMonth->daysInMonth);

                    $count = (clone $baseQuery)
                        ->whereMonth('tanggal', $bulan)
                        ->whereBetween(DB::raw('DAY(tanggal)'), [$startDay, $endDay])
                        ->count();
                    $totals[] = $count;

                    foreach (['online', 'offline', 'hybrid'] as $jenis) {
                        $byJenis[$jenis][] = (clone $baseQuery)
                            ->whereMonth('tanggal', $bulan)
                            ->whereBetween(DB::raw('DAY(tanggal)'), [$startDay, $endDay])
                            ->where('jenis_rapat', $jenis)
                            ->count();
                    }
                }
            } else {
                $labels = [];
                for ($m = 1; $m <= 12; $m++) {
                    $labels[] = Carbon::create($tahun, $m, 1)->locale('id')->isoFormat('MMM');
                }

                $totals = [];
                $byJenis = ['online' => [], 'offline' => [], 'hybrid' => []];
                for ($m = 1; $m <= 12; $m++) {
                    $count = (clone $baseQuery)->whereMonth('tanggal', $m)->count();
                    $totals[] = $count;

                    foreach (['online', 'offline', 'hybrid'] as $jenis) {
                        $byJenis[$jenis][] = (clone $baseQuery)
                            ->whereMonth('tanggal', $m)
                            ->where('jenis_rapat', $jenis)
                            ->count();
                    }
                }
            }
        } else {
            // daily
            if ($bulan) {
                $targetMonth = Carbon::create($tahun, $bulan, 1);
                $daysInMonth = $targetMonth->daysInMonth;
                $labels = [];
                for ($d = 1; $d <= $daysInMonth; $d++) {
                    $labels[] = $targetMonth->copy()->day($d)->format('d/m');
                }

                $totals = [];
                $byJenis = ['online' => [], 'offline' => [], 'hybrid' => []];

                for ($d = 1; $d <= $daysInMonth; $d++) {
                    $count = (clone $baseQuery)
                        ->whereMonth('tanggal', $bulan)
                        ->whereDay('tanggal', $d)
                        ->count();
                    $totals[] = $count;

                    foreach (['online', 'offline', 'hybrid'] as $jenis) {
                        $byJenis[$jenis][] = (clone $baseQuery)
                            ->whereMonth('tanggal', $bulan)
                            ->whereDay('tanggal', $d)
                            ->where('jenis_rapat', $jenis)
                            ->count();
                    }
                }
            } else {
                $labels = [];
                for ($m = 1; $m <= 12; $m++) {
                    $labels[] = Carbon::create($tahun, $m, 1)->locale('id')->isoFormat('MMM');
                }

                $totals = [];
                $byJenis = ['online' => [], 'offline' => [], 'hybrid' => []];
                for ($m = 1; $m <= 12; $m++) {
                    $count = (clone $baseQuery)->whereMonth('tanggal', $m)->count();
                    $totals[] = $count;

                    foreach (['online', 'offline', 'hybrid'] as $jenis) {
                        $byJenis[$jenis][] = (clone $baseQuery)
                            ->whereMonth('tanggal', $m)
                            ->where('jenis_rapat', $jenis)
                            ->count();
                    }
                }
            }
        }

        return [
            'labels' => $labels,
            'totals' => $totals,
            'by_jenis' => $byJenis,
            'period' => $period,
            'tahun' => $tahun,
        ];
    }

    public function getMonitoringTindakLanjut(): array
    {
        $query = RapatTindakLanjut::query();

        $selesai = (clone $query)->where('status', 'selesai')->count();
        $sedang = (clone $query)->where('status', 'sedang')->count();
        $belum = (clone $query)->where('status', 'belum')->count();

        $byRapat = RapatTindakLanjut::select('rapat_booking_id')
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('SUM(CASE WHEN status = "selesai" THEN 1 ELSE 0 END) as selesai')
            ->groupBy('rapat_booking_id')
            ->with(['rapatBooking' => function ($q) {
                $q->with(['satuanKerja', 'rapatRoom']);
            }])
            ->get();

        return [
            'selesai' => $selesai,
            'sedang' => $sedang,
            'belum' => $belum,
            'by_rapat' => $byRapat,
        ];
    }

    public function getRekapitulasi(int $tahun, ?string $jenisRapat, ?string $satkerKode)
    {
        $query = RapatBooking::query()->whereYear('tanggal', $tahun);

        if ($jenisRapat) {
            $query->where('jenis_rapat', $jenisRapat);
        }

        if ($satkerKode) {
            $query->where('satuan_kerja_kode', $satkerKode);
        }

        return $query
            ->selectRaw('jenis_rapat, MONTH(tanggal) as bulan, COUNT(*) as jumlah')
            ->groupBy('jenis_rapat', DB::raw('MONTH(tanggal)'))
            ->orderBy('jenis_rapat')
            ->orderBy('bulan')
            ->get();
    }

    public function getRekapitulasiAllSatker(int $tahun)
    {
        return RapatBooking::query()
            ->whereYear('tanggal', $tahun)
            ->selectRaw('satuan_kerja_kode, MONTH(tanggal) as bulan, COUNT(*) as jumlah')
            ->whereNotNull('satuan_kerja_kode')
            ->where('satuan_kerja_kode', '!=', '')
            ->groupBy('satuan_kerja_kode', DB::raw('MONTH(tanggal)'))
            ->orderBy('satuan_kerja_kode')
            ->orderBy('bulan')
            ->get();
    }
}
