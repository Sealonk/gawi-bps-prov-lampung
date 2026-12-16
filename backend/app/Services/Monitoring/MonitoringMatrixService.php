<?php

namespace App\Services\Monitoring;

use App\Models\Pegawai;
use App\Models\SatuanKerja;
use App\Models\TimKerja;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Service Layer untuk kalkulasi data matriks monitoring perjalanan dinas
 * berdasarkan entitas Pegawai maupun Satuan Kerja dengan dukungan caching.
 */
class MonitoringMatrixService
{
    private const MONTHS = [
        1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
        5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
        9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember',
    ];

    /**
     * Bangun data matriks monitoring bulanan beserta total per halaman dan total global.
     */
    public function buildMatrixData(Request $request, callable $remember): array
    {
        $type = $request->query('type', 'pegawai');
        $year = $request->query('year', date('Y'));
        $pembebanan = $request->query('pembebanan');

        $defaultPerPage = ($type === 'satker' || $type === 'satuan_kerja') ? 20 : 10;
        $perPageRaw = $request->query('per_page') ?: $request->query('limit');
        $perPage = ($perPageRaw !== null && $perPageRaw !== '') ? (int) $perPageRaw : $defaultPerPage;
        $page = (int) ($request->query('page', 1) ?: 1);

        $satkerKode = trim((string) $request->query('satuan_kerja_kode', ''));
        $timKerjaId = trim((string) $request->query('tim_kerja_id', ''));
        $search = trim((string) $request->query('search', ''));

        $cacheKey = 'monitoring:matrix:v2'
            .':type='.$type
            .':year='.$year
            .':pembebanan='.(string) ($pembebanan ?? '')
            .':satker='.$satkerKode
            .':tim='.$timKerjaId
            .':search='.md5($search)
            .':page='.$page
            .':per_page='.$perPage;

        return $remember($cacheKey, 120, function () use ($type, $year, $pembebanan, $perPage, $satkerKode, $timKerjaId, $search) {
            $isPegawai = $type === 'pegawai';
            $masterQuery = $this->buildMasterQuery($isPegawai, $search, $satkerKode, $timKerjaId);
            $allMastersQuery = clone $masterQuery;
            $paginator = $masterQuery->paginate($perPage);

            $pageKeys = $isPegawai
                ? $paginator->pluck('id')->toArray()
                : $paginator->pluck('kode')->filter()->values()->all();

            $allKeys = $isPegawai
                ? $allMastersQuery->pluck('id')->toArray()
                : $allMastersQuery->pluck('kode')->filter()->values()->all();

            $transMap = $this->fetchTransactionMap($isPegawai, $pageKeys, $year, $pembebanan);
            $footerTotals = $this->fetchMonthlyFooterTotals($isPegawai, $pageKeys, $year, $pembebanan);
            $globalFooterTotals = $this->fetchMonthlyFooterTotals($isPegawai, $allKeys, $year, $pembebanan);

            $rows = $this->formatMatrixRows($paginator, $isPegawai, $transMap);

            return array_merge($paginator->toArray(), [
                'data' => $rows,
                'columns' => self::MONTHS,
                'footer' => [
                    'name' => 'TOTAL (Current Page)',
                    'monthly' => $footerTotals,
                    'total' => array_sum($footerTotals),
                ],
                'footer_all' => [
                    'name' => 'TOTAL (All Filtered Rows)',
                    'monthly' => $globalFooterTotals,
                    'total' => array_sum($globalFooterTotals),
                ],
            ]);
        });
    }

    /**
     * Terapkan filter pembebanan anggaran pada query builder.
     */
    public function applyPembebananFilter($query, ?string $pembebanan, string $column = 'perjadin_surat_tugas.kode_anggaran'): void
    {
        if ($pembebanan === 'with') {
            $query->whereNotNull($column)->where($column, '!=', '');
        } elseif ($pembebanan === 'without') {
            $query->where(fn ($q) => $q->whereNull($column)->orWhere($column, '=', ''));
        }
    }

    /**
     * Bangun query master entitas (Pegawai atau Satuan Kerja) berdasarkan filter pencarian.
     */
    private function buildMasterQuery(bool $isPegawai, string $search, string $satkerKode, string $timKerjaId)
    {
        if (! $isPegawai) {
            $query = SatuanKerja::orderBy('nama');
            if ($search !== '') {
                $query->where('nama', 'like', '%'.$search.'%');
            }

            return $query;
        }

        $query = Pegawai::orderBy('nip_baru');
        if ($search !== '') {
            $query->where('nama', 'like', '%'.$search.'%');
        }
        if ($satkerKode !== '') {
            $query->where('satuan_kerja_kode', $satkerKode);
        }
        if ($timKerjaId !== '') {
            $timKerja = ctype_digit($timKerjaId) ? TimKerja::find((int) $timKerjaId) : null;
            if ($timKerja && $timKerja->kode) {
                $query->where('tim_kerja_kode', $timKerja->kode);
            } else {
                $query->whereRaw('1=0');
            }
        }

        return $query;
    }

    /**
     * Buat query dasar join pelaksana dan surat tugas untuk agregasi matriks.
     */
    private function basePelaksanaQuery(bool $isPegawai, array $entityKeys, $year, ?string $pembebanan): Builder
    {
        $query = DB::table('perjadin_surat_tugas_pelaksanas')
            ->join('perjadin_surat_tugas', 'perjadin_surat_tugas_pelaksanas.surat_tugas_id', '=', 'perjadin_surat_tugas.id')
            ->whereYear('perjadin_surat_tugas.tgl_berangkat', $year);

        if ($isPegawai) {
            $query->join('pegawais', function ($join) {
                $join->on('perjadin_surat_tugas_pelaksanas.nip_nik', '=', 'pegawais.nip_baru')
                    ->where('perjadin_surat_tugas_pelaksanas.tipe_pelaksana', '=', 'Organik');
            })->whereIn('pegawais.id', $entityKeys);
        } else {
            $query->whereIn('perjadin_surat_tugas.satuan_kerja_kode', $entityKeys);
        }

        $this->applyPembebananFilter($query, $pembebanan);

        return $query;
    }

    /**
     * Ambil peta jumlah perjalanan dinas per entitas dan bulan untuk halaman aktif.
     */
    private function fetchTransactionMap(bool $isPegawai, array $entityKeys, $year, ?string $pembebanan): array
    {
        if (empty($entityKeys)) {
            return [];
        }

        $entityColumn = $isPegawai ? 'pegawais.id' : 'perjadin_surat_tugas.satuan_kerja_kode';
        $countExpr = $isPegawai ? 'COUNT(DISTINCT perjadin_surat_tugas.id) as total' : 'COUNT(*) as total';

        $rows = $this->basePelaksanaQuery($isPegawai, $entityKeys, $year, $pembebanan)
            ->select(
                $entityColumn.' as entity_id',
                DB::raw('MONTH(perjadin_surat_tugas.tgl_berangkat) as month'),
                DB::raw($countExpr)
            )
            ->groupBy($entityColumn, DB::raw('MONTH(perjadin_surat_tugas.tgl_berangkat)'))
            ->get();

        $transMap = [];
        foreach ($rows as $row) {
            $transMap[$row->entity_id][$row->month] = ($transMap[$row->entity_id][$row->month] ?? 0.0) + (float) $row->total;
        }

        return $transMap;
    }

    /**
     * Hitung total bulanan untuk baris footer (halaman aktif maupun seluruh baris terfilter).
     */
    private function fetchMonthlyFooterTotals(bool $isPegawai, array $entityKeys, $year, ?string $pembebanan): array
    {
        $totals = array_fill_keys(array_keys(self::MONTHS), 0);
        if (empty($entityKeys)) {
            return $totals;
        }

        $rows = $this->basePelaksanaQuery($isPegawai, $entityKeys, $year, $pembebanan)
            ->select(DB::raw('MONTH(perjadin_surat_tugas.tgl_berangkat) as month'), DB::raw('COUNT(*) as total'))
            ->groupBy(DB::raw('MONTH(perjadin_surat_tugas.tgl_berangkat)'))
            ->get();

        foreach ($rows as $row) {
            $monthIndex = (int) $row->month;
            if (isset($totals[$monthIndex])) {
                $totals[$monthIndex] = (int) $row->total;
            }
        }

        return $totals;
    }

    /**
     * Susun baris data matriks untuk setiap entitas master yang dipaginasi.
     */
    private function formatMatrixRows($masters, bool $isPegawai, array $transMap): array
    {
        $rows = [];
        foreach ($masters as $master) {
            $rowId = $isPegawai ? $master->id : ($master->kode ?? $master->id);
            $monthlyData = [];
            $rowTotal = 0;

            foreach (self::MONTHS as $monthNum => $monthName) {
                $val = $transMap[$rowId][$monthNum] ?? 0;
                $monthlyData[$monthNum] = $val;
                $rowTotal += $val;
            }

            $rows[] = [
                'id' => $rowId,
                'name' => $master->nama,
                'kode' => $master->kode ?? null,
                'monthly' => $monthlyData,
                'total' => $rowTotal,
            ];
        }

        return $rows;
    }
}
