<?php

namespace App\Services\PerjalananDinas;

use App\Models\PerjadinLaporan;
use App\Models\PerjadinRincianBiaya;
use Illuminate\Database\Eloquent\Builder;

/**
 * Service Layer untuk agregasi Rekapitulasi Perjalanan Dinas berdasarkan Kode Akun.
 */
class RekapitulasiAkunService
{
    /**
     * Ambil data rekapitulasi berdasarkan kode akun beserta paginasi dan total biaya.
     */
    public function getRekapByAkun(?string $satkerId, array $filters, int $page = 1, int $perPage = 10): array
    {
        $query = PerjadinLaporan::with([
            'suratTugas.satuanKerja',
            'rincianBiayas',
        ]);

        $this->applyAkunFilters($query, $satkerId, $filters);

        $laporans = $query->get();
        $items = $this->groupByAkunItems($laporans);

        if (! empty($filters['search'])) {
            $items = $this->filterBySearch($items, (string) $filters['search']);
        }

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
            'summary' => [
                'total_biaya' => (float) $this->calculateSummaryTotalBiaya($satkerId, $filters),
            ],
        ];
    }

    /**
     * Terapkan filter standar rekapitulasi akun pada query PerjadinLaporan.
     */
    public function applyAkunFilters(Builder $query, ?string $satkerId, array $filters): void
    {
        $kodeAkun = $filters['kode_akun'] ?? null;
        $satkerKode = $filters['satuan_kerja_kode'] ?? null;
        $tahun = ! empty($filters['tahun']) ? (int) $filters['tahun'] : null;

        if (! $satkerId && ! $satkerKode && ! $kodeAkun && ! $tahun) {
            return;
        }

        $query->whereHas('suratTugas', function ($q) use ($satkerId, $satkerKode, $kodeAkun, $tahun) {
            if ($satkerId) {
                $q->where('satuan_kerja_kode', $satkerId);
            }
            if (! empty($satkerKode)) {
                $q->where('satuan_kerja_kode', $satkerKode);
            }
            if ($kodeAkun) {
                $q->where('kode_anggaran', $kodeAkun);
            }
            if ($tahun) {
                $q->whereYear('tgl_surat', $tahun);
            }
        });
    }

    /**
     * Hitung total keseluruhan biaya berdasarkan filter aktif di level database.
     */
    private function calculateSummaryTotalBiaya(?string $satkerId, array $filters): float
    {
        return (float) PerjadinRincianBiaya::whereHas('laporan', function ($q) use ($satkerId, $filters) {
            $this->applyAkunFilters($q, $satkerId, $filters);
        })->sum('biaya');
    }

    /**
     * Saring baris rekapitulasi akun berdasarkan kata kunci pencarian.
     */
    private function filterBySearch(array $items, string $rawSearch): array
    {
        $search = mb_strtolower(trim($rawSearch));
        if ($search === '') {
            return $items;
        }

        return array_values(array_filter($items, function ($row) use ($search) {
            $kode = mb_strtolower((string) ($row['kode_akun'] ?? ''));
            $satker = mb_strtolower((string) ($row['satker_nama'] ?? ''));

            if (str_contains($kode, $search) || str_contains($satker, $search)) {
                return true;
            }

            foreach ($row['no_surat_list'] ?? [] as $noSurat) {
                if (str_contains(mb_strtolower((string) $noSurat), $search)) {
                    return true;
                }
            }

            return false;
        }));
    }

    /**
     * Kelompokkan daftar laporan berdasarkan satuan kerja dan kode akun anggaran.
     */
    private function groupByAkunItems($laporans): array
    {
        $grouped = [];

        foreach ($laporans as $laporan) {
            $surat = $laporan->suratTugas;
            if (! $surat) {
                continue;
            }

            $kodeAkun = trim((string) ($surat->kode_anggaran ?? ''));
            $satkerKode = (string) ($surat->satuan_kerja_kode ?? '');
            $groupKey = $kodeAkun !== '' ? ($satkerKode.'|'.$kodeAkun) : ('NO_CODE|'.$surat->id);

            if (! isset($grouped[$groupKey])) {
                $grouped[$groupKey] = [
                    'satker_nama' => $surat->satuanKerja ? $surat->satuanKerja->nama : null,
                    'satuan_kerja_kode' => $satkerKode !== '' ? $satkerKode : null,
                    'kode_akun' => $kodeAkun !== '' ? $kodeAkun : null,
                    'no_surat_list' => [],
                    'surat_tugas_list' => [],
                    'surat_tugas_lengkap' => true,
                    'laporan_lengkap' => true,
                    'kwitansi_lengkap' => true,
                    'biaya_lengkap' => true,
                    'status_laporan' => null,
                    'total_biaya' => 0.0,
                    'biaya_items' => [],
                    'jumlah_jenis_biaya' => 0,
                    'total_bukti' => 0,
                ];
            }

            $this->appendLaporanToGroup($grouped[$groupKey], $laporan, $surat);
        }

        return $this->finalizeGroupedAkunItems($grouped);
    }

    /**
     * Tambahkan satu entri laporan beserta rincian biayanya ke dalam bucket grup akun.
     */
    private function appendLaporanToGroup(array &$group, PerjadinLaporan $laporan, $surat): void
    {
        $group['total_biaya'] += (float) $laporan->rincianBiayas->sum('biaya');

        if ($surat->no_surat) {
            $group['no_surat_list'][] = $surat->no_surat;
        }

        $group['surat_tugas_lengkap'] = $group['surat_tugas_lengkap'] && (bool) $surat->file_path;
        $group['laporan_lengkap'] = $group['laporan_lengkap'] && (bool) $laporan->file_path;
        $group['kwitansi_lengkap'] = $group['kwitansi_lengkap'] && (bool) $laporan->kwitansi_path;
        $group['biaya_lengkap'] = $group['biaya_lengkap'] && $laporan->status_laporan === 'finish';
        $group['status_laporan'] = $laporan->status_laporan;

        $group['surat_tugas_list'][] = [
            'surat_tugas_id' => $surat->id,
            'no_surat' => $surat->no_surat,
            'tujuan_kegiatan' => $surat->tujuan_kegiatan,
            'lokasi_tujuan' => $surat->lokasi_tujuan,
            'tgl_surat' => $surat->tgl_surat,
            'tgl_berangkat' => $surat->tgl_berangkat,
            'tgl_pulang' => $surat->tgl_pulang,
            'surat_tugas_file_path' => $surat->file_path,
            'laporan_id' => $laporan->id,
            'laporan_slug' => $laporan->slug,
            'laporan_file_path' => $laporan->file_path,
            'kwitansi_path' => $laporan->kwitansi_path,
            'status_laporan' => $laporan->status_laporan,
        ];

        foreach ($laporan->rincianBiayas as $rincian) {
            $jenis = $rincian->jenis_biaya ?: '-';
            if (! isset($group['biaya_items'][$jenis])) {
                $group['biaya_items'][$jenis] = [
                    'jenis_biaya' => $jenis,
                    'biaya' => 0.0,
                    'bukti_files' => [],
                ];
            }

            $group['biaya_items'][$jenis]['biaya'] += (float) $rincian->biaya;

            if (! $rincian->bukti_file) {
                continue;
            }

            $decoded = json_decode($rincian->bukti_file, true);
            if (! is_array($decoded) || empty($decoded)) {
                continue;
            }

            foreach (array_values($decoded) as $idx => $path) {
                if (is_string($path) && $path !== '') {
                    $group['biaya_items'][$jenis]['bukti_files'][] = [
                        'rincian_biaya_id' => $rincian->id,
                        'index' => $idx,
                        'path' => $path,
                    ];
                }
            }
            $group['total_bukti'] += count($decoded);
        }
    }

    /**
     * Rapikan, deduplikasi bukti, dan urutkan hasil akhir kelompok rekapitulasi akun.
     */
    private function finalizeGroupedAkunItems(array $grouped): array
    {
        $items = [];

        foreach ($grouped as $row) {
            $noSuratList = array_values(array_unique(array_filter($row['no_surat_list'] ?? [])));
            sort($noSuratList);

            $biayaItems = [];
            foreach ($row['biaya_items'] ?? [] as $biayaRow) {
                if (! empty($biayaRow['bukti_files'])) {
                    $seen = [];
                    $biayaRow['bukti_files'] = array_values(array_filter($biayaRow['bukti_files'], function ($file) use (&$seen) {
                        $key = $file['rincian_biaya_id'].':'.$file['index'];
                        if (isset($seen[$key])) {
                            return false;
                        }
                        $seen[$key] = true;

                        return true;
                    }));
                }
                $biayaItems[] = $biayaRow;
            }

            usort($biayaItems, fn ($a, $b) => strcmp((string) ($a['jenis_biaya'] ?? ''), (string) ($b['jenis_biaya'] ?? '')));

            $items[] = [
                'satker_nama' => $row['satker_nama'] ?? null,
                'satuan_kerja_kode' => $row['satuan_kerja_kode'] ?? null,
                'kode_akun' => $row['kode_akun'] ?? null,
                'no_surat_list' => $noSuratList,
                'surat_tugas_list' => $row['surat_tugas_list'] ?? [],
                'surat_tugas_lengkap' => (bool) ($row['surat_tugas_lengkap'] ?? false),
                'laporan_lengkap' => (bool) ($row['laporan_lengkap'] ?? false),
                'status_laporan' => $row['biaya_lengkap'] ? 'finish' : ($row['status_laporan'] ?? null),
                'biaya_lengkap' => (bool) ($row['biaya_lengkap'] ?? false),
                'biaya_items' => $biayaItems,
                'kwitansi_lengkap' => (bool) ($row['kwitansi_lengkap'] ?? false),
                'total_biaya' => (float) ($row['total_biaya'] ?? 0),
                'jumlah_jenis_biaya' => count($row['biaya_items']),
                'total_bukti' => (int) ($row['total_bukti'] ?? 0),
            ];
        }

        usort($items, function ($a, $b) {
            $cmp = strcmp((string) ($a['satker_nama'] ?? ''), (string) ($b['satker_nama'] ?? ''));

            return $cmp !== 0 ? $cmp : strcmp((string) ($a['kode_akun'] ?? ''), (string) ($b['kode_akun'] ?? ''));
        });

        return $items;
    }
}
