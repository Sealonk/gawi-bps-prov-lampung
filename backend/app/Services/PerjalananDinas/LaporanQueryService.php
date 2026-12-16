<?php

namespace App\Services\PerjalananDinas;

use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinSuratTugas;
use App\Models\TimKerja;
use App\Support\RoleGroups;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Service Layer untuk operasi pembacaan (query), daftar paginasi, ringkasan status,
 * surat tugas eligibel, dan format detail Laporan Perjalanan Dinas.
 */
class LaporanQueryService
{
    /**
     * Ambil daftar laporan berpaginasi beserta ringkasan jumlah per status dan metadata workflow.
     */
    public function getPaginatedList(array $params, $user, ?string $executorNipBaru, callable $statusMapper): array
    {
        $pegawaiId = $user ? $user->pegawai_id : null;
        $isAdmin = $this->isAdminUser($user);

        // Muat data pegawai sekali saja untuk mencegah query berulang
        $pegawai = (! $isAdmin && $pegawaiId)
            ? Pegawai::select(['id', 'nip_baru', 'satuan_kerja_kode'])->find($pegawaiId)
            : null;

        $selectedSatker = $pegawai?->satuan_kerja_kode ?: ($params['satuan_kerja_kode'] ?? null);
        $restrictedNip = (! $isAdmin && $pegawai && $pegawai->nip_baru) ? $pegawai->nip_baru : null;

        $query = PerjadinLaporan::with([
            'suratTugas.satuanKerja',
            'suratTugas.pelaksanas.pegawai:id,nip_baru,nama,nama_gelar',
            'suratTugas.pelaksanas.mitra:id,nik_nip,nama',
            'pembuatLaporan:id,nip_baru,nama,nama_gelar',
            'ketuaTim:id,nip_baru,nama,nama_gelar',
        ]);

        $this->applyBaseFilters($query, $params, $selectedSatker, $restrictedNip);
        $this->applyStatusFilter($query, $params['status'] ?? null);

        $perPage = (int) ($params['per_page'] ?? ($params['limit'] ?? 10));
        $data = $query->latest()->paginate($perPage);

        $summary = $this->buildStatusSummary($params, $selectedSatker, $restrictedNip);
        $this->attachWorkflowMetadata($data->getCollection(), $executorNipBaru, $statusMapper);

        return [
            'data' => $data,
            'summary' => $summary,
        ];
    }

    /**
     * Ambil daftar Surat Tugas yang memenuhi syarat untuk dibuatkan laporan beserta daftar Ketua Tim.
     */
    public function getEligibleSuratTugas($user, int $perPage = 10): array
    {
        $pegawai = Pegawai::with('satuanKerja')->find($user->pegawai_id);
        $nipBaru = $pegawai ? $pegawai->nip_baru : null;

        $data = PerjadinSuratTugas::with(['satuanKerja'])
            ->whereHas('pelaksanas', fn ($q) => $q->where('nip_nik', $nipBaru)->where('tipe_pelaksana', 'Organik'))
            ->whereDoesntHave('laporan')
            ->latest()
            ->paginate($perPage);

        $ketuaTimList = [];
        if ($pegawai && $pegawai->satuanKerja) {
            $ketuaTimList = TimKerja::with('ketuaPegawai:id,nip_baru,nama')
                ->where('satuan_kerja_kode', $pegawai->satuanKerja->kode)
                ->whereNotNull('ketua_nip_baru')
                ->where('status', true)
                ->orderBy('nama')
                ->get()
                ->map(fn ($tim) => [
                    'tim_id' => $tim->id,
                    'tim_nama' => $tim->nama,
                    'ketua_id' => $tim->ketuaPegawai ? $tim->ketuaPegawai->nip_baru : null,
                    'ketua_nama' => $tim->ketuaPegawai ? $tim->ketuaPegawai->nama : null,
                ])
                ->values();
        }

        return [
            'data' => $data,
            'ketua_tim' => $ketuaTimList,
        ];
    }

    /**
     * Susun payload terstruktur untuk halaman detail dan edit laporan.
     */
    public function formatDetailPayload(PerjadinLaporan $laporan): array
    {
        $surat = $laporan->suratTugas;
        $ketuaTimPegawai = $laporan->ketuaTim;

        $ketuaTim = $ketuaTimPegawai ? [
            'id' => $ketuaTimPegawai->id,
            'nama' => $ketuaTimPegawai->nama,
            'nip' => $ketuaTimPegawai->nip_baru,
            'tim_kerja_id' => $ketuaTimPegawai->tim_kerja_id,
            'tim_kerja_nama' => $ketuaTimPegawai->timKerja ? $ketuaTimPegawai->timKerja->nama : null,
        ] : null;

        $pelaksanas = [];
        if ($surat && $surat->pelaksanas) {
            $pelaksanas = $surat->pelaksanas->map(fn ($p) => [
                'id' => $p->id,
                'tipe' => $p->pegawai ? 'Pegawai' : ($p->mitra ? 'Mitra' : null),
                'is_ketua_tim' => $p->is_ketua_tim,
                'status_kehadiran' => $p->status_kehadiran ? 1 : 0,
                'alasan_tidak_berangkat' => $p->alasan_tidak_berangkat,
                'keterangan' => $p->keterangan,
                'nama' => $p->pegawai ? $p->pegawai->nama : ($p->mitra ? $p->mitra->nama : '-'),
            ])->values()->all();
        }

        $rincianBiayas = $laporan->rincianBiayas->values()->map(function ($item) {
            $p = $item->pelaksana;
            $namaPelaksana = $p ? ($p->pegawai ? $p->pegawai->nama : ($p->mitra ? $p->mitra->nama : '-')) : '-';

            return [
                'id' => $item->id,
                'pelaksana_id' => $item->pelaksana_id,
                'nama_pelaksana' => $namaPelaksana,
                'jenis_biaya' => $item->jenis_biaya,
                'jumlah' => $item->jumlah,
                'satuan' => $item->satuan,
                'biaya' => $item->biaya,
                'total' => $item->biaya,
                'keterangan' => $item->keterangan,
                'status' => (bool) $item->status,
                'bukti_file' => $item->bukti_file,
            ];
        })->all();

        return [
            'laporan' => $laporan,
            'ketua_tim' => $ketuaTim,
            'pelaksanas' => $pelaksanas,
            'rincian_biayas' => $rincianBiayas,
            'fotos' => $laporan->fotos,
        ];
    }

    /**
     * Terapkan filter bersama untuk query daftar maupun agregasi ringkasan status.
     */
    private function applyBaseFilters(Builder $query, array $params, ?string $selectedSatker, ?string $restrictedNip): void
    {
        if ($selectedSatker) {
            $query->whereHas('suratTugas', fn ($q) => $q->where('satuan_kerja_kode', $selectedSatker));
        }

        if ($restrictedNip) {
            $query->whereHas('suratTugas.pelaksanas', fn ($q) => $q->where('nip_nik', $restrictedNip)->where('tipe_pelaksana', 'Organik'));
        }

        if (! empty($params['tahun'])) {
            $query->whereHas('suratTugas', fn ($q) => $q->whereYear('tgl_surat', $params['tahun']));
        }

        if (! empty($params['surat_tugas_id'])) {
            $query->where('surat_tugas_id', $params['surat_tugas_id']);
        }

        if (! empty($params['search'])) {
            $search = $params['search'];
            $query->whereHas('suratTugas', fn ($q) => $q->where('no_surat', 'like', "%{$search}%")
                ->orWhere('judul', 'like', "%{$search}%")
                ->orWhere('tujuan_kegiatan', 'like', "%{$search}%")
                ->orWhere('lokasi_tujuan', 'like', "%{$search}%"));
        }
    }

    private function applyStatusFilter(Builder $query, ?string $rawStatus): void
    {
        if (empty($rawStatus)) {
            return;
        }

        $status = strtolower(trim($rawStatus));
        if ($status === 'draft') {
            $query->where(fn ($q) => $q->where('status_laporan', 'draft')->orWhere('status_laporan', 'create'));

            return;
        }

        $query->where('status_laporan', $status);
    }

    private function buildStatusSummary(array $params, ?string $selectedSatker, ?string $restrictedNip): array
    {
        $summaryQuery = PerjadinLaporan::query();
        $this->applyBaseFilters($summaryQuery, $params, $selectedSatker, $restrictedNip);

        $statusCounts = $summaryQuery
            ->selectRaw('status_laporan, count(*) as total')
            ->groupBy('status_laporan')
            ->pluck('total', 'status_laporan')
            ->toArray();

        $draftCount = (int) (($statusCounts['draft'] ?? 0) + ($statusCounts['create'] ?? 0));
        $submitCount = (int) ($statusCounts['submit'] ?? 0);
        $approveCount = (int) ($statusCounts['approve'] ?? 0);
        $rejectCount = (int) ($statusCounts['reject'] ?? 0);
        $finishCount = (int) ($statusCounts['finish'] ?? 0);

        return [
            'total' => $draftCount + $submitCount + $approveCount + $rejectCount + $finishCount,
            'draft' => $draftCount,
            'submit' => $submitCount,
            'approve' => $approveCount,
            'reject' => $rejectCount,
            'finish' => $finishCount,
        ];
    }

    private function attachWorkflowMetadata($collection, ?string $executorNipBaru, callable $statusMapper): void
    {
        $laporanIds = $collection->pluck('id')->values()->all();
        $latestStatusById = [];
        $latestCatatanById = [];

        if (! empty($laporanIds)) {
            $rows = DB::table('perjadin_laporan_status_logs')
                ->select(['laporan_id', 'status', 'catatan', 'id'])
                ->whereIn('laporan_id', $laporanIds)
                ->orderBy('id')
                ->get();

            foreach ($rows as $row) {
                $latestStatusById[$row->laporan_id] = $row->status;
                $latestCatatanById[$row->laporan_id] = $row->catatan;
            }
        }

        $trimmedNip = $executorNipBaru ? trim($executorNipBaru) : null;

        $collection->transform(function ($laporan) use ($trimmedNip, $latestStatusById, $latestCatatanById, $statusMapper) {
            $canEdit = false;
            if ($trimmedNip && $laporan->suratTugas && $laporan->suratTugas->pelaksanas) {
                $canEdit = $laporan->suratTugas->pelaksanas->contains(function ($pelaksana) use ($trimmedNip) {
                    $nip = trim((string) ($pelaksana->nip_nik ?? ''));
                    $tipe = strtolower(trim((string) ($pelaksana->tipe_pelaksana ?? '')));

                    return $nip !== '' && $nip === $trimmedNip && $tipe === 'organik';
                });
            }

            $laporan->can_edit = $canEdit;
            $latestStatus = $latestStatusById[$laporan->id] ?? $statusMapper($laporan->status_laporan);
            $laporan->workflow_status = $latestStatus;

            if (strtolower((string) $latestStatus) === 'reject') {
                $laporan->status_catatan = $latestCatatanById[$laporan->id] ?? null;
            }

            return $laporan;
        });
    }

    private function isAdminUser($user): bool
    {
        return RoleGroups::hasGroup($user, 'perjadin_admin');
    }
}
