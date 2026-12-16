<?php

namespace App\Services\PerjalananDinas;

use App\Models\Pegawai;
use App\Models\PerjadinRincianBiaya;
use App\Models\Pok;

/**
 * Service Layer untuk agregasi Rekapitulasi Perjalanan Dinas berdasarkan Pegawai.
 */
class RekapitulasiPegawaiService
{
    /**
     * Ambil data rekapitulasi biaya per pegawai beserta ringkasan bulanan dan paginasi.
     */
    public function getRekapByPegawai(?string $satkerId, array $filters, int $page = 1, int $perPage = 10): array
    {
        $query = PerjadinRincianBiaya::with(['pelaksana.pegawai.satuanKerja', 'laporan.suratTugas']);

        $satkerCode = $filters['satuan_kerja_kode'] ?? null;
        $tahun = ! empty($filters['tahun']) ? (int) $filters['tahun'] : null;

        if ($satkerId || $satkerCode || $tahun) {
            $query->whereHas('laporan.suratTugas', fn ($q) => $q
                ->when($satkerId, fn ($q2) => $q2->where('satuan_kerja_kode', $satkerId))
                ->when(! empty($satkerCode), fn ($q2) => $q2->where('satuan_kerja_kode', $satkerCode))
                ->when($tahun, fn ($q2) => $q2->whereYear('tgl_surat', $tahun))
            );
        }

        $grouped = $this->groupByPegawaiRows($query->get());
        $this->appendMissingPegawaiRows($grouped, ! empty($satkerCode) ? $satkerCode : $satkerId);

        $items = array_values($grouped);

        if (! empty($filters['search'])) {
            $search = mb_strtolower((string) $filters['search']);
            $items = array_values(array_filter($items, function ($row) use ($search) {
                $nama = mb_strtolower($row['pegawai_nama'] ?? '');
                $nip = mb_strtolower($row['pegawai_nip'] ?? '');

                return str_contains($nama, $search) || str_contains($nip, $search);
            }));
        }

        usort($items, fn ($a, $b) => strcmp((string) ($a['pegawai_nip'] ?? ''), (string) ($b['pegawai_nip'] ?? '')));

        $summary = $this->summaryByPegawai($items);
        $totalItems = count($items);
        $offset = ($page - 1) * $perPage;
        $pagedItems = array_slice($items, $offset, $perPage);
        $lastPage = max(1, (int) ceil($totalItems / $perPage));

        return [
            'items' => $pagedItems,
            'all_items' => $items,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $perPage,
                'total' => $totalItems,
                'last_page' => $lastPage,
            ],
            'summary' => $summary,
        ];
    }

    /**
     * Ambil detail rincian biaya dan daftar surat tugas milik pegawai pada bulan tertentu.
     */
    public function getDetailByPegawai(?string $satkerId, int $pegawaiId, int $bulan, ?int $tahun, ?string $satkerKode, ?string $search = null): array
    {
        $pegawai = Pegawai::select(['id', 'nip_baru'])->find($pegawaiId);
        $nipBaru = $pegawai ? $pegawai->nip_baru : null;

        $rows = PerjadinRincianBiaya::with(['laporan.suratTugas'])
            ->whereHas('pelaksana', fn ($q) => $q->where('nip_nik', $nipBaru)->where('tipe_pelaksana', 'Organik'))
            ->whereHas('laporan.suratTugas', fn ($q) => $q
                ->whereMonth('tgl_surat', $bulan)
                ->when($tahun, fn ($q2) => $q2->whereYear('tgl_surat', $tahun))
                ->when($satkerId, fn ($q2) => $q2->where('satuan_kerja_kode', $satkerId))
                ->when($satkerKode, fn ($q2) => $q2->where('satuan_kerja_kode', $satkerKode))
            )
            ->get();

        $grouped = [];
        $suratMeta = [];
        $pokCache = [];
        $rincianBiaya = [];

        foreach ($rows as $item) {
            $surat = $item->laporan ? $item->laporan->suratTugas : null;
            if (! $surat) {
                continue;
            }

            $kodeAkun = $surat->kode_anggaran ?: null;
            $key = $kodeAkun ?: '-';

            if (! isset($grouped[$key])) {
                $grouped[$key] = [
                    'kode_akun' => $kodeAkun,
                    'nama_sub_output' => null,
                    'biaya' => 0.0,
                ];
            }

            $grouped[$key]['biaya'] += (float) $item->biaya;
            $namaSubOutput = $kodeAkun ? $this->resolveNamaSubOutput($kodeAkun, $surat, $pokCache) : null;
            if ($namaSubOutput !== null) {
                $grouped[$key]['nama_sub_output'] = $namaSubOutput;
            }

            $rincianBiaya[] = [
                'jenis_biaya' => $item->jenis_biaya,
                'biaya' => (float) $item->biaya,
            ];

            if (! isset($suratMeta[$surat->id])) {
                $suratMeta[$surat->id] = [
                    'surat_tugas_id' => $surat->id,
                    'no_surat' => $surat->no_surat,
                    'tujuan_kegiatan' => $surat->tujuan_kegiatan,
                    'lokasi_tujuan' => $surat->lokasi_tujuan,
                    'tgl_berangkat' => $surat->tgl_berangkat,
                    'tgl_pulang' => $surat->tgl_pulang,
                    'nama_sub_output' => $namaSubOutput,
                ];
            }
        }

        $items = $this->formatDetailItems($grouped, $search);

        return [
            'items' => $items,
            'summary' => [
                'total_biaya' => (float) array_sum(array_column($items, 'biaya')),
                'surat_tugas' => array_values($suratMeta),
                'rincian_biaya' => $rincianBiaya,
            ],
        ];
    }

    /**
     * Cari nama sub-output POK dengan memoization per kombinasi satker, tahun, dan kode.
     */
    private function resolveNamaSubOutput(string $kodeAkun, $surat, array &$pokCache): ?string
    {
        $parts = explode('.', $kodeAkun);
        if (count($parts) < 6) {
            return null;
        }

        $kodeSubOutput = $parts[3].'.'.$parts[4].'.'.$parts[5];
        $thn = $surat->tgl_surat ? $surat->tgl_surat->format('Y') : null;
        $cacheKey = ($surat->satuan_kerja_kode ?: 'null').'|'.($thn ?: 'null').'|'.$kodeSubOutput;

        if (! array_key_exists($cacheKey, $pokCache)) {
            $pokQuery = Pok::query()->where('kode_sub_output', $kodeSubOutput);
            if ($surat->satuan_kerja_kode) {
                $pokQuery->where('satuan_kerja_kode', $surat->satuan_kerja_kode);
            }
            if ($thn) {
                $pokQuery->where('tahun_anggaran', $thn);
            }
            $pokCache[$cacheKey] = $pokQuery->value('nama_sub_output');
        }

        return $pokCache[$cacheKey];
    }

    /**
     * Format daftar detail akun pegawai dengan penomoran ulang dan filter pencarian opsional.
     */
    private function formatDetailItems(array $grouped, ?string $search): array
    {
        $items = array_values(array_map(fn ($row) => [
            'no' => 0,
            'kode_akun' => $row['kode_akun'],
            'nama_sub_output' => $row['nama_sub_output'],
            'biaya' => $row['biaya'],
        ], $grouped));

        if ($search) {
            $needle = mb_strtolower($search);
            $items = array_values(array_filter($items, function ($row) use ($needle) {
                $kode = mb_strtolower((string) ($row['kode_akun'] ?? ''));

                return $kode !== '' && str_contains($kode, $needle);
            }));
        }

        foreach ($items as $idx => &$row) {
            $row['no'] = $idx + 1;
        }
        unset($row);

        return $items;
    }

    /**
     * Tambahkan pegawai yang belum memiliki transaksi perjadin agar tetap tampil dengan nilai 0.
     */
    private function appendMissingPegawaiRows(array &$grouped, ?string $targetSatkerId): void
    {
        $pegawaiQuery = Pegawai::with('satuanKerja:id,kode,nama')
            ->select(['id', 'nama', 'nip_baru', 'satuan_kerja_kode']);

        if ($targetSatkerId) {
            $pegawaiQuery->where('satuan_kerja_kode', $targetSatkerId);
        }

        foreach ($pegawaiQuery->get() as $pgw) {
            if (! isset($grouped[$pgw->id])) {
                $grouped[$pgw->id] = $this->makeEmptyPegawaiRow($pgw);
            }
        }
    }

    /**
     * Kelompokkan baris rincian biaya berdasarkan ID pegawai dan bulan surat tugas.
     */
    private function groupByPegawaiRows($rincianBiayas): array
    {
        $grouped = [];

        foreach ($rincianBiayas as $item) {
            $pelaksana = $item->pelaksana;
            if (! $pelaksana || ! $pelaksana->pegawai) {
                continue;
            }

            $pegawai = $pelaksana->pegawai;
            $surat = $item->laporan ? $item->laporan->suratTugas : null;
            if (! $surat || ! $surat->tgl_surat) {
                continue;
            }

            $month = (int) $surat->tgl_surat->format('n');
            $key = $pegawai->id;

            if (! isset($grouped[$key])) {
                $grouped[$key] = $this->makeEmptyPegawaiRow($pegawai);
            }

            $amount = (float) $item->biaya;
            if ($month >= 1 && $month <= 12) {
                $grouped[$key]['bulan'][$month] += $amount;
            }
            $grouped[$key]['total_biaya'] += $amount;
        }

        return $grouped;
    }

    /**
     * Buat kerangka baris rekapitulasi kosong untuk satu pegawai.
     */
    private function makeEmptyPegawaiRow(Pegawai $pegawai): array
    {
        $satker = $pegawai->satuanKerja ?? null;

        return [
            'pegawai_id' => $pegawai->id,
            'pegawai_nama' => $pegawai->nama,
            'pegawai_nip' => $pegawai->nip_baru,
            'satker_id' => $satker ? $satker->id : null,
            'satker_nama' => $satker ? $satker->nama : null,
            'total_biaya' => 0.0,
            'bulan' => array_fill(1, 12, 0.0),
        ];
    }

    /**
     * Hitung total keseluruhan biaya pegawai dan total per bulan.
     */
    private function summaryByPegawai(array $items): array
    {
        $totalBiayaSemua = 0.0;
        $totalPerBulan = array_fill(1, 12, 0.0);

        foreach ($items as $row) {
            $totalBiayaSemua += (float) $row['total_biaya'];
            if (isset($row['bulan']) && is_array($row['bulan'])) {
                foreach ($row['bulan'] as $bulan => $nilai) {
                    $totalPerBulan[$bulan] += (float) $nilai;
                }
            }
        }

        return [
            'total_biaya' => $totalBiayaSemua,
            'total_per_bulan' => $totalPerBulan,
        ];
    }
}
