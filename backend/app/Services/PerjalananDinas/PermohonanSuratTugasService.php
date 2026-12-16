<?php

namespace App\Services\PerjalananDinas;

use App\Models\PerjadinPermohonan;
use App\Models\PerjadinPermohonanPelaksana;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Service Layer untuk menangani alur kerja CRUD dan persetujuan Permohonan Surat Tugas.
 * Pembuatan surat tugas dan parsing pelaksana didelegasikan ke PermohonanGeneratorService
 * dan PelaksanaParserService.
 */
class PermohonanSuratTugasService
{
    protected PelaksanaParserService $parser;

    protected PermohonanGeneratorService $generatorService;

    public function __construct(
        ?PelaksanaParserService $parser = null,
        ?PermohonanGeneratorService $generatorService = null
    ) {
        $this->parser = $parser ?? new PelaksanaParserService;
        $this->generatorService = $generatorService ?? new PermohonanGeneratorService($this->parser);
    }

    /**
     * Dapatkan daftar permohonan berpaginasi beserta ringkasan jumlah per status.
     */
    public function getPaginatedPermohonan(?string $satkerKode, array $filters, int $perPage = 10): array
    {
        $selectedSatker = $satkerKode ?: ($filters['satuan_kerja_kode'] ?? null);

        $query = PerjadinPermohonan::select('perjadin_permohonans.*')
            ->selectSub(function ($q) {
                $q->from('perjadin_permohonan_status_logs')
                    ->select('catatan')
                    ->whereColumn('perjadin_permohonan_status_logs.permohonan_id', 'perjadin_permohonans.id')
                    ->whereColumn('perjadin_permohonan_status_logs.status', 'perjadin_permohonans.status')
                    ->whereNotNull('perjadin_permohonan_status_logs.catatan')
                    ->orderByDesc('perjadin_permohonan_status_logs.id')
                    ->limit(1);
            }, 'status_catatan')
            ->with([
                'satuanKerja',
                'pembuat',
                'pelaksanas.pegawai:id,nip_baru,nama,nama_gelar',
                'pelaksanas.mitra:id,nik_nip,nama',
                'pelaksanas.stakeholder:id,nip,nama,nama_gelar,nama_instansi',
                'suratTugas:id,permohonan_id,slug,no_surat',
            ]);

        $this->applyBaseFilters($query, $selectedSatker, $filters);
        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        $paginator = $query->latest()->paginate($perPage);

        $summaryQuery = PerjadinPermohonan::query();
        $this->applyBaseFilters($summaryQuery, $selectedSatker, $filters);

        $statusCounts = $summaryQuery
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status')
            ->toArray();

        $summary = [
            'total' => array_sum($statusCounts),
            'draft' => (int) ($statusCounts['draft'] ?? 0),
            'submit' => (int) ($statusCounts['submit'] ?? 0),
            'approve' => (int) ($statusCounts['approve'] ?? 0),
            'reject' => (int) ($statusCounts['reject'] ?? 0),
            'created' => (int) ($statusCounts['created'] ?? 0),
        ];

        return [
            'data' => $paginator,
            'summary' => $summary,
        ];
    }

    /**
     * Cari permohonan berdasarkan ID atau slug beserta relasi utamanya.
     */
    public function findPermohonan(string|int $idOrSlug): ?PerjadinPermohonan
    {
        $relations = ['satuanKerja', 'pembuat', 'pelaksanas.pegawai', 'pelaksanas.mitra', 'pelaksanas.stakeholder'];

        return PerjadinPermohonan::with($relations)->where('slug', $idOrSlug)->first()
            ?: PerjadinPermohonan::with($relations)->find($idOrSlug);
    }

    /**
     * Buat permohonan baru beserta daftar peserta pelaksananya dalam satu transaksi.
     */
    public function createPermohonan(array $data, ?array $parsedPelaksana, ?string $executorNipBaru): PerjadinPermohonan
    {
        return DB::transaction(function () use ($data, $parsedPelaksana, $executorNipBaru) {
            $data['slug'] = (string) Str::uuid();
            $data['status'] = 'draft';
            if ($executorNipBaru) {
                $data['pembuat_nip_baru'] = $executorNipBaru;
            }

            $permohonan = PerjadinPermohonan::create($data);
            $this->logStatus($permohonan->id, 'create', $executorNipBaru);

            if (is_array($parsedPelaksana)) {
                $this->generatorService->savePermohonanPelaksanas($permohonan->id, $parsedPelaksana);
            }

            return $permohonan;
        });
    }

    /**
     * Perbarui data permohonan dan sinkronkan pelaksana serta Surat Tugas terkait jika sudah ada.
     */
    public function updatePermohonan(PerjadinPermohonan $permohonan, array $data, ?array $parsedPelaksana, bool $hasPelaksana): PerjadinPermohonan
    {
        return DB::transaction(function () use ($permohonan, $data, $parsedPelaksana, $hasPelaksana) {
            $permohonan->update($data);

            if ($hasPelaksana) {
                PerjadinPermohonanPelaksana::where('permohonan_id', $permohonan->id)->delete();
                if (is_array($parsedPelaksana)) {
                    $this->generatorService->savePermohonanPelaksanas($permohonan->id, $parsedPelaksana);
                }
            }

            $this->generatorService->syncLinkedSuratTugas($permohonan);

            return $permohonan;
        });
    }

    /**
     * Ajukan (submit) permohonan ke verifikator.
     */
    public function submitPermohonan(PerjadinPermohonan $permohonan, ?string $executorNipBaru): bool
    {
        return DB::transaction(function () use ($permohonan, $executorNipBaru) {
            $permohonan->status = 'submit';
            if ($executorNipBaru) {
                $permohonan->submitted_by_nip_baru = $executorNipBaru;
            }
            $permohonan->submitted_at = Carbon::now();
            $permohonan->save();

            $this->logStatus($permohonan->id, 'submit', $executorNipBaru);

            return true;
        });
    }

    /**
     * Setujui (approve) permohonan.
     */
    public function approvePermohonan(PerjadinPermohonan $permohonan, ?string $executorNipBaru, ?string $catatan = null): bool
    {
        return DB::transaction(function () use ($permohonan, $executorNipBaru, $catatan) {
            $permohonan->status = 'approve';
            if ($executorNipBaru) {
                $permohonan->approved_by_nip_baru = $executorNipBaru;
            }
            $permohonan->approved_at = Carbon::now();
            $permohonan->save();

            $this->logStatus($permohonan->id, 'approve', $executorNipBaru, $catatan);

            return true;
        });
    }

    /**
     * Tolak (reject) permohonan beserta catatan alasan penolakan.
     */
    public function rejectPermohonan(PerjadinPermohonan $permohonan, ?string $executorNipBaru, ?string $catatan = null): bool
    {
        return DB::transaction(function () use ($permohonan, $executorNipBaru, $catatan) {
            $permohonan->status = 'reject';
            $permohonan->save();

            $this->logStatus($permohonan->id, 'reject', $executorNipBaru, $catatan);

            return true;
        });
    }

    /**
     * Generate Surat Tugas dari permohonan yang telah disetujui.
     */
    public function generateSuratTugas(PerjadinPermohonan $permohonan, array $input, ?string $executorNipBaru): array
    {
        return $this->generatorService->generateSuratTugas(
            $permohonan,
            $input,
            $executorNipBaru,
            fn (int|string $id, string $status, ?string $nip, ?string $catatan = null) => $this->logStatus($id, $status, $nip, $catatan)
        );
    }

    /**
     * Kelompokkan daftar pelaksana permohonan menjadi struktur blok untuk tampilan form.
     */
    public function groupPelaksanasToBlocks($pelaksanas): array
    {
        return $this->parser->groupPelaksanasToBlocks($pelaksanas);
    }

    /**
     * Parsing input blok pelaksana dari request permohonan.
     */
    public function parsePelaksanaInput($rawPelaksana): ?array
    {
        return $this->parser->parsePelaksanaInput($rawPelaksana, true);
    }

    private function applyBaseFilters(Builder $query, ?string $selectedSatker, array $filters): void
    {
        if ($selectedSatker) {
            $query->where('satuan_kerja_kode', $selectedSatker);
        }
        if (! empty($filters['tahun'])) {
            $query->whereYear('created_at', $filters['tahun']);
        }
        if (! empty($filters['tanggal_dibuat'])) {
            $query->whereDate('created_at', $filters['tanggal_dibuat']);
        }
        if (! empty($filters['search'])) {
            $query->where('judul', 'like', '%'.$filters['search'].'%');
        }
    }

    private function logStatus(int|string $permohonanId, string $status, ?string $executorNipBaru, ?string $catatan = null): void
    {
        DB::table('perjadin_permohonan_status_logs')->insert([
            'permohonan_id' => $permohonanId,
            'status' => $status,
            'eksekutor_nip_baru' => $executorNipBaru,
            'catatan' => $catatan,
            'created_at' => Carbon::now(),
            'updated_at' => Carbon::now(),
        ]);
    }
}
