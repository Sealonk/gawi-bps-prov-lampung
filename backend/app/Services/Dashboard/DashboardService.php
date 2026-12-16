<?php

namespace App\Services\Dashboard;

use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinPermohonan;
use App\Models\PerjadinSuratTugas;
use App\Models\RapatBooking;
use App\Support\RoleGroups;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Service Layer: DashboardService
 * 
 * Mengisolasi logika agregasi statistik, chart tren tahunan,
 * rapat hari ini, daftar pelaksana dinas hari ini, serta caching data dashboard.
 */
class DashboardService
{
    /**
     * Cache wrapper untuk data dashboard.
     */
    public function rememberDashboard(string $key, int $seconds, callable $callback): array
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

    public function isSuperadmin($user): bool
    {
        return RoleGroups::hasGroup($user, 'superadmin');
    }

    /**
     * Mengambil ringkasan statistik counts dashboard.
     */
    public function getStatsData(?string $satkerKode = null): array
    {
        $currentYear = date('Y');
        $satkerKey = $satkerKode ?: 'all';

        return $this->rememberDashboard("dashboard:stats:v2:{$currentYear}:{$satkerKey}", 300, function () use ($satkerKode, $currentYear) {
            return [
                'jumlah_pegawai' => Pegawai::where('status', true)
                    ->when($satkerKode, fn($q) => $q->where('satuan_kerja_kode', $satkerKode))->count(),
                'jumlah_surat_tugas_terbit' => PerjadinSuratTugas::where('status', true)
                    ->whereYear('created_at', $currentYear)
                    ->when($satkerKode, fn($q) => $q->where('satuan_kerja_kode', $satkerKode))->count(),
                'jumlah_permohonan_menunggu' => PerjadinPermohonan::where('status', 'submit')
                    ->whereYear('created_at', $currentYear)
                    ->when($satkerKode, fn($q) => $q->where('satuan_kerja_kode', $satkerKode))->count(),
                'jumlah_surat_tugas_belum_ttd' => PerjadinSuratTugas::where(fn($q) => $q->whereNull('file_path')->orWhere('file_path', '')->orWhereRaw("TRIM(file_path) = ''"))
                    ->whereYear('created_at', $currentYear)
                    ->when($satkerKode, fn($q) => $q->where('satuan_kerja_kode', $satkerKode))->count(),
                'jumlah_laporan_submit' => PerjadinLaporan::where('status_laporan', 'submit')
                    ->whereYear('created_at', $currentYear)
                    ->when($satkerKode, fn($q) => $q->whereHas('suratTugas', fn($qs) => $qs->where('satuan_kerja_kode', $satkerKode)))->count(),
                'jumlah_laporan_approve' => PerjadinLaporan::where('status_laporan', 'approve')
                    ->whereYear('created_at', $currentYear)
                    ->when($satkerKode, fn($q) => $q->whereHas('suratTugas', fn($qs) => $qs->where('satuan_kerja_kode', $satkerKode)))->count(),
                'jumlah_laporan_reject' => PerjadinLaporan::where('status_laporan', 'reject')
                    ->whereYear('created_at', $currentYear)
                    ->when($satkerKode, fn($q) => $q->whereHas('suratTugas', fn($qs) => $qs->where('satuan_kerja_kode', $satkerKode)))->count(),
                'jumlah_laporan_finish' => PerjadinLaporan::where('status_laporan', 'finish')
                    ->whereYear('created_at', $currentYear)
                    ->when($satkerKode, fn($q) => $q->whereHas('suratTugas', fn($qs) => $qs->where('satuan_kerja_kode', $satkerKode)))->count(),
                'jumlah_booking_rapat_sampai_hari_ini' => RapatBooking::whereYear('created_at', $currentYear)
                    ->when($satkerKode, fn($q) => $q->where('satuan_kerja_kode', $satkerKode))->count(),
            ];
        });
    }

    /**
     * Mengambil tren bulanan surat tugas dan laporan untuk grafik.
     */
    public function getChartData(?string $year = null, ?string $satkerKode = null): array
    {
        $year = $year ?? date('Y');
        $satkerKey = $satkerKode ?: 'all';

        return $this->rememberDashboard("dashboard:chart:v1:{$year}:{$satkerKey}", 900, function () use ($year, $satkerKode) {
            $months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            $suratTugasData = array_fill(0, 12, 0);
            $laporanData = array_fill(0, 12, 0);

            $stMonthly = PerjadinSuratTugas::select(DB::raw('MONTH(created_at) as month'), DB::raw('COUNT(*) as total'))
                ->whereYear('created_at', $year)
                ->where('status', true)
                ->when($satkerKode, fn($q) => $q->where('satuan_kerja_kode', $satkerKode))
                ->groupBy('month')->pluck('total', 'month')->toArray();

            $lpMonthly = PerjadinLaporan::select(DB::raw('MONTH(created_at) as month'), DB::raw('COUNT(*) as total'))
                ->whereYear('created_at', $year)
                ->whereIn('status_laporan', ['submit', 'finish'])
                ->when($satkerKode, fn($q) => $q->whereHas('suratTugas', fn($qs) => $qs->where('satuan_kerja_kode', $satkerKode)))
                ->groupBy('month')->pluck('total', 'month')->toArray();

            foreach ($stMonthly as $month => $total) $suratTugasData[$month - 1] = $total;
            foreach ($lpMonthly as $month => $total) $laporanData[$month - 1] = $total;

            return [
                'categories' => $months,
                'series' => [
                    ['name' => 'Surat Tugas', 'data' => $suratTugasData],
                    ['name' => 'Laporan', 'data' => $laporanData],
                ],
            ];
        });
    }

    /**
     * Mengambil daftar rapat yang terjadwal hari ini.
     */
    public function getRapatTodayData(?string $satkerKode = null): array
    {
        $today = Carbon::today();
        $satkerKey = $satkerKode ?: 'all';

        return $this->rememberDashboard('dashboard:rapat_today:v1:' . $today->format('Y-m-d') . ':' . $satkerKey, 60, function () use ($today, $satkerKode) {
            return RapatBooking::with(['satuanKerja', 'rapatRoom', 'rapatRooms', 'zoomAccount', 'penanggungJawab'])
                ->whereDate('tanggal', $today)
                ->when($satkerKode, fn($q) => $q->where('satuan_kerja_kode', $satkerKode))
                ->orderBy('waktu_mulai', 'asc')
                ->get()
                ->map(function ($booking) {
                    $namaPj = $booking->penanggungJawab?->nama_gelar ?: ($booking->penanggungJawab?->nama ?: ($booking->penanggung_jawab_nip_baru ?: '-'));
                    $namaRuangan = $booking->nama_ruangan_lengkap;
                    return [
                        'id' => $booking->id,
                        'slug' => $booking->slug ?? null,
                        'nama_kegiatan' => $booking->nama_kegiatan,
                        'waktu_mulai' => (string) $booking->waktu_mulai,
                        'waktu_selesai' => (string) $booking->waktu_selesai,
                        'ruangan' => $namaRuangan !== '' ? $namaRuangan : ($booking->zoomAccount ? $booking->zoomAccount->nama_akun : '-'),
                        'status' => $booking->status,
                        'penanggung_jawab' => $namaPj,
                        'penanggungJawab' => $booking->penanggungJawab ? [
                            'id' => $booking->penanggungJawab->id,
                            'nip_baru' => $booking->penanggungJawab->nip_baru,
                            'nama' => $booking->penanggungJawab->nama,
                            'nama_gelar' => $booking->penanggungJawab->nama_gelar,
                        ] : null,
                    ];
                });
        });
    }

    /**
     * Mengambil daftar pegawai dan mitra yang sedang dinas hari ini.
     */
    public function getTravelersTodayData(?string $satkerKode = null): array
    {
        $today = Carbon::today();
        $satkerKey = $satkerKode ?: 'all';

        return $this->rememberDashboard('dashboard:travelers_today:v2:' . $today->format('Y-m-d') . ':' . $satkerKey, 60, function () use ($today, $satkerKode) {
            $pelaksanas = PerjadinPelaksana::whereHas('suratTugas', function ($query) use ($today) {
                $query->whereDate('tgl_berangkat', '<=', $today)->whereDate('tgl_pulang', '>=', $today);
            })
            ->when($satkerKode, fn($q) => $q->whereHas('suratTugas', fn($qs) => $qs->where('satuan_kerja_kode', $satkerKode)))
            ->with(['pegawai:id,nip_baru,nama,nama_gelar', 'mitra:id,nik_nip,nama', 'suratTugas.satuanKerja'])
            ->get();

            $grouped = $pelaksanas->groupBy('surat_tugas_id')->map(function ($items) {
                $surat = $items->first()->suratTugas;
                $countPegawai = 0;
                $countMitra = 0;
                $pelaksanaDetails = [];
                $pelaksanaNames = [];

                foreach ($items as $p) {
                    $tipe = strtolower((string) ($p->tipe_pelaksana ?? ''));
                    $isMitra = $tipe === 'mitra' || (!empty($p->mitra_id) && empty($p->pegawai_id));
                    $nama = '-';
                    $nipNik = (string) ($p->nip_nik ?? '-');

                    if ($p->pegawai) {
                        $nama = $p->pegawai->nama_gelar ?: ($p->pegawai->nama ?: '-');
                        $nipNik = $p->pegawai->nip_baru ?: $nipNik;
                        $countPegawai++;
                    } elseif ($p->mitra) {
                        $nama = $p->mitra->nama ?: '-';
                        $nipNik = $p->mitra->nik_nip ?: $nipNik;
                        $countMitra++;
                    } elseif ($isMitra) {
                        $countMitra++;
                    } else {
                        $countPegawai++;
                    }

                    if ($nama !== '-' && !in_array($nama, $pelaksanaNames, true)) $pelaksanaNames[] = $nama;

                    $pelaksanaDetails[] = [
                        'id' => $p->id,
                        'nama' => $nama,
                        'nip_nik' => $nipNik,
                        'tipe_pelaksana' => $isMitra ? 'Mitra' : 'Organik',
                        'is_ketua_tim' => (bool) $p->is_ketua_tim,
                        'status_kehadiran' => (bool) $p->status_kehadiran,
                        'lokasi_tujuan' => $surat ? $surat->lokasi_tujuan : null,
                        'tgl_berangkat' => $surat && $surat->tgl_berangkat ? $surat->tgl_berangkat->format('Y-m-d') : null,
                        'tgl_pulang' => $surat && $surat->tgl_pulang ? $surat->tgl_pulang->format('Y-m-d') : null,
                    ];
                }

                return [
                    'surat_tugas_id' => $surat->id,
                    'slug' => $surat->slug,
                    'nomor_surat' => $surat->no_surat,
                    'tanggal_surat' => $surat->tgl_surat ? $surat->tgl_surat->format('d M Y') : null,
                    'tujuan_kegiatan' => $surat->tujuan_kegiatan,
                    'lokasi_tujuan' => $surat->lokasi_tujuan,
                    'tanggal_berangkat' => $surat->tgl_berangkat ? $surat->tgl_berangkat->format('d M Y') : null,
                    'tanggal_pulang' => $surat->tgl_pulang ? $surat->tgl_pulang->format('d M Y') : null,
                    'pelaksana' => $pelaksanaNames,
                    'pelaksana_details' => $pelaksanaDetails,
                    'count_pegawai' => $countPegawai,
                    'count_mitra' => $countMitra,
                    'satuan_kerja_nama' => $surat->satuanKerja?->nama,
                    'sumber_anggaran' => $surat->sumber_anggaran ?: '-',
                    'file_path' => $surat->file_path,
                    'kode_anggaran' => $surat->kode_anggaran,
                ];
            })->values();

            return [
                'perjadin' => $grouped->filter(fn($item) => !empty(trim($item['kode_anggaran'] ?? '')))->values(),
                'penugasan' => $grouped->filter(fn($item) => empty(trim($item['kode_anggaran'] ?? '')))->values(),
            ];
        });
    }
}
