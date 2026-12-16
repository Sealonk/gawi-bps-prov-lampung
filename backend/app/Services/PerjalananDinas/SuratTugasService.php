<?php

namespace App\Services\PerjalananDinas;

use App\Models\Pegawai;
use App\Models\PerjadinSuratTugas;
use App\Support\RoleGroups;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Pagination\Paginator;

/**
 * Service: SuratTugasService
 *
 * Mengelola query daftar, detail, kalkulasi nomor urut surat tugas, serta
 * mendelegasikan operasi mutasi dan parsing pelaksana ke sub-service khusus.
 */
class SuratTugasService
{
    protected PelaksanaParserService $parser;

    protected SuratTugasMutationService $mutationService;

    public function __construct(
        ?PelaksanaParserService $parser = null,
        ?SuratTugasMutationService $mutationService = null
    ) {
        $this->parser = $parser ?? new PelaksanaParserService;
        $this->mutationService = $mutationService ?? new SuratTugasMutationService($this->parser);
    }

    /**
     * Hitung nomor surat terakhir berdasarkan kode satuan kerja dan tahun.
     */
    public function lastNumber(string $satuanKerjaKode, ?int $tahun = null): array
    {
        $year = (int) ($tahun ?: Carbon::now()->year);

        $noSuratList = PerjadinSuratTugas::where('satuan_kerja_kode', $satuanKerjaKode)
            ->whereYear('tgl_surat', $year)
            ->pluck('no_surat');

        $seqInfo = $this->parser->extractMaxSequence($noSuratList, $year);
        $maxNumber = $seqInfo['max_number'];

        return [
            'satuan_kerja_kode' => $satuanKerjaKode,
            'tahun' => $year,
            'last_no_surat' => $seqInfo['last_no_surat'],
            'last_number' => $maxNumber > 0 ? $maxNumber : null,
            'next_number' => $maxNumber + 1,
        ];
    }

    /**
     * Ambil data surat tugas berpaginasi beserta ringkasan status anggaran dan file.
     */
    public function getPaginatedList(array $params, $user, string $requestUrl = ''): array
    {
        $selectedSatker = $this->resolveSelectedSatker($params, $user);

        $query = PerjadinSuratTugas::with([
            'satuanKerja',
            'pembuat',
            'permohonan',
            'pelaksanas.pegawai:id,nip_baru,nama,nama_gelar',
            'pelaksanas.mitra:id,nik_nip,nama',
            'pelaksanas.stakeholder:id,nip,nama,nama_gelar,nama_instansi,jabatan,golongan_pangkat',
            'laporan:id,surat_tugas_id,status_laporan',
        ])->withCount(['pelaksanas as jumlah_pelaksana']);

        $this->applyBaseFilters($query, $params, $selectedSatker);
        $this->applyTabAndPembebananFilters($query, $params);

        $perPage = (int) ($params['per_page'] ?? $params['limit'] ?? 10);
        $page = Paginator::resolveCurrentPage('page');
        $sorted = $this->sortByNoSuratSequence($query->get());

        $paginated = new LengthAwarePaginator(
            $sorted->forPage($page, $perPage)->values(),
            $sorted->count(),
            $perPage,
            $page,
            ['path' => $requestUrl, 'query' => $params]
        );

        return [
            'data' => $paginated,
            'summary' => $this->buildSummaryMetrics($params, $selectedSatker),
        ];
    }

    /**
     * Ambil rincian surat tugas berdasarkan ID atau slug.
     */
    public function getDetail(string $id): ?PerjadinSuratTugas
    {
        return PerjadinSuratTugas::with([
            'satuanKerja',
            'pembuat',
            'permohonan',
            'pelaksanas.pegawai',
            'pelaksanas.mitra',
            'pelaksanas.stakeholder',
            'addition',
            'laporan',
        ])
            ->where('slug', $id)
            ->orWhere('id', $id)
            ->first();
    }

    /**
     * Simpan Surat Tugas baru.
     */
    public function store(array $data, $user, $fileSuratTugas = null): PerjadinSuratTugas
    {
        return $this->mutationService->store($data, $user, $fileSuratTugas);
    }

    /**
     * Perbarui data Surat Tugas yang sudah ada.
     */
    public function update(string $id, array $data, $user, $fileSuratTugas = null): PerjadinSuratTugas
    {
        $suratTugas = $this->getDetail($id);
        if (! $suratTugas) {
            throw new \RuntimeException('Surat Tugas not found');
        }

        return $this->mutationService->update($suratTugas, $data, $user, $fileSuratTugas);
    }

    /**
     * Hapus Surat Tugas beserta filenya.
     */
    public function destroy(string $id, $user): bool
    {
        $suratTugas = $this->getDetail($id);
        if (! $suratTugas) {
            throw new \RuntimeException('Surat Tugas not found');
        }

        return $this->mutationService->destroy($suratTugas, $user);
    }

    /**
     * Unggah file PDF E-TTD Surat Tugas.
     */
    public function uploadFile(string $id, $file): PerjadinSuratTugas
    {
        $suratTugas = $this->getDetail($id);
        if (! $suratTugas) {
            throw new \RuntimeException('Surat Tugas not found');
        }

        return $this->mutationService->uploadFile($suratTugas, $file);
    }

    /**
     * Format nomor surat tugas ke format baku BPS.
     */
    public function formatSuratTugasNoSurat(?string $inputNoSurat, ?string $kodeSatker, $tglSurat): ?string
    {
        return $this->parser->formatSuratTugasNoSurat($inputNoSurat, $kodeSatker, $tglSurat);
    }

    /**
     * Normalisasi kode satuan kerja.
     */
    public function normalizeSatkerCode(?string $kodeSatker): string
    {
        return $this->parser->normalizeSatkerCode($kodeSatker);
    }

    /**
     * Parsing input pelaksana surat tugas.
     */
    public function parsePelaksanaInput($rawPelaksana): ?array
    {
        return $this->parser->parsePelaksanaInput($rawPelaksana);
    }

    /**
     * Import data Surat Tugas melalui file Excel.
     */
    public function importExcel($file): array
    {
        return $this->mutationService->importExcel($file);
    }

    private function resolveSelectedSatker(array $params, $user): ?string
    {
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_admin');

        $satkerKode = null;
        if (! $isAdmin && $user && $user->pegawai_id) {
            $satkerKode = Pegawai::whereKey($user->pegawai_id)->value('satuan_kerja_kode');
        }

        return $satkerKode ?: ($params['satuan_kerja_kode'] ?? null);
    }

    private function applyBaseFilters(Builder $query, array $params, ?string $selectedSatker): void
    {
        if ($selectedSatker) {
            $query->where('satuan_kerja_kode', $selectedSatker);
        }
        if (! empty($params['tahun'])) {
            $query->whereYear('tgl_surat', $params['tahun']);
        }
        if (! empty($params['tgl_surat'])) {
            $query->whereDate('tgl_surat', $params['tgl_surat']);
        }
        if (! empty($params['search'])) {
            $search = $params['search'];
            $query->where(function ($q) use ($search) {
                $q->where('judul', 'like', "%{$search}%")
                    ->orWhere('no_surat', 'like', "%{$search}%")
                    ->orWhere('tujuan_kegiatan', 'like', "%{$search}%")
                    ->orWhere('lokasi_tujuan', 'like', "%{$search}%");
            });
        }
    }

    private function applyTabAndPembebananFilters(Builder $query, array $params): void
    {
        $tab = $params['tab'] ?? '';
        if ($tab === 'ada_anggaran') {
            $query->whereNotNull('sumber_anggaran')->where('sumber_anggaran', '!=', '');
        } elseif ($tab === 'tanpa_anggaran') {
            $query->where(fn ($q) => $q->whereNull('sumber_anggaran')->orWhere('sumber_anggaran', ''));
        } elseif ($tab === 'ada_file') {
            $query->whereNotNull('file_path')->where('file_path', '!=', '');
        } elseif ($tab === 'belum_file') {
            $query->where(fn ($q) => $q->whereNull('file_path')->orWhere('file_path', ''));
        }

        if (isset($params['pembebanan'])) {
            if ($params['pembebanan'] === '1') {
                $query->whereNotNull('sumber_anggaran')->where('sumber_anggaran', '!=', '');
            } elseif ($params['pembebanan'] === '0') {
                $query->where(fn ($q) => $q->whereNull('sumber_anggaran')->orWhere('sumber_anggaran', ''));
            }
        }
    }

    private function sortByNoSuratSequence($collection)
    {
        return $collection->sort(function ($a, $b) {
            $yearA = $a->tgl_surat ? $a->tgl_surat->format('Y') : null;
            $yearB = $b->tgl_surat ? $b->tgl_surat->format('Y') : null;

            $numA = ($yearA && preg_match('/^B-(\d+)[^\/]*\/.+\/KP\.650\/'.$yearA.'$/', (string) $a->no_surat, $mA)) ? (int) $mA[1] : 0;
            $numB = ($yearB && preg_match('/^B-(\d+)[^\/]*\/.+\/KP\.650\/'.$yearB.'$/', (string) $b->no_surat, $mB)) ? (int) $mB[1] : 0;

            if ($numA === $numB) {
                if ($a->created_at === $b->created_at) {
                    return 0;
                }

                return $a->created_at > $b->created_at ? -1 : 1;
            }

            return $numA > $numB ? -1 : 1;
        })->values();
    }

    private function buildSummaryMetrics(array $params, ?string $selectedSatker): array
    {
        $summaryQuery = PerjadinSuratTugas::query();
        $this->applyBaseFilters($summaryQuery, $params, $selectedSatker);

        return [
            'total' => (clone $summaryQuery)->count(),
            'ada_anggaran' => (clone $summaryQuery)->whereNotNull('sumber_anggaran')->where('sumber_anggaran', '!=', '')->count(),
            'tanpa_anggaran' => (clone $summaryQuery)->where(fn ($q) => $q->whereNull('sumber_anggaran')->orWhere('sumber_anggaran', ''))->count(),
            'ada_file' => (clone $summaryQuery)->whereNotNull('file_path')->where('file_path', '!=', '')->count(),
            'belum_file' => (clone $summaryQuery)->where(fn ($q) => $q->whereNull('file_path')->orWhere('file_path', ''))->count(),
        ];
    }
}
