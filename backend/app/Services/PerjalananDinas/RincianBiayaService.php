<?php

namespace App\Services\PerjalananDinas;

use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinRincianBiaya;
use App\Support\RoleGroups;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Service Layer untuk pengelolaan data Rincian Biaya Perjalanan Dinas.
 */
class RincianBiayaService
{
    /**
     * Membangun query dasar daftar laporan rincian biaya (tanpa filter status) untuk tabel dan ringkasan pill tab.
     */
    private function buildBaseLaporanBiayaQuery(array $filters)
    {
        $query = PerjadinLaporan::query()
            ->where('status_laporan', '!=', 'draft');

        if (! empty($filters['surat_tugas_id'])) {
            $query->where('surat_tugas_id', $filters['surat_tugas_id']);
        }

        if (! empty($filters['satuan_kerja_kode'])) {
            $satkerKode = $filters['satuan_kerja_kode'];
            $query->whereHas('suratTugas', fn ($q) => $q->where('satuan_kerja_kode', $satkerKode));
        }

        if (! empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where(function ($q) use ($search) {
                $q->whereHas('suratTugas', function ($sq) use ($search) {
                    $sq->where('no_surat', 'like', "%{$search}%")
                        ->orWhere('tujuan_kegiatan', 'like', "%{$search}%")
                        ->orWhere('lokasi_tujuan', 'like', "%{$search}%");
                })
                    ->orWhereHas('suratTugas.pelaksanas.pegawai', fn ($sq) => $sq->where('nama', 'like', "%{$search}%"))
                    ->orWhereHas('suratTugas.pelaksanas.mitra', fn ($sq) => $sq->where('nama', 'like', "%{$search}%"));
            });
        }

        return $query;
    }

    /**
     * Menghitung ringkasan jumlah rincian biaya per status untuk SummaryPillTabs.
     */
    public function getLaporanBiayaSummary(array $filters): array
    {
        $stats = $this->buildBaseLaporanBiayaQuery($filters)
            ->selectRaw("
                COUNT(*) as total,
                SUM(CASE WHEN LOWER(status_laporan) IN ('submit', 'submitted') THEN 1 ELSE 0 END) as submit,
                SUM(CASE WHEN LOWER(status_laporan) IN ('approve', 'approved', 'verified') THEN 1 ELSE 0 END) as approve,
                SUM(CASE WHEN LOWER(status_laporan) IN ('reject', 'rejected') THEN 1 ELSE 0 END) as reject,
                SUM(CASE WHEN LOWER(status_laporan) IN ('finish', 'finished', 'selesai') THEN 1 ELSE 0 END) as finish
            ")
            ->first();

        return [
            'total' => (int) ($stats->total ?? 0),
            'submit' => (int) ($stats->submit ?? 0),
            'approve' => (int) ($stats->approve ?? 0),
            'reject' => (int) ($stats->reject ?? 0),
            'finish' => (int) ($stats->finish ?? 0),
        ];
    }

    /**
     * Dapatkan daftar rincian biaya laporan dengan pagination dan status approval.
     */
    public function getPaginatedLaporanBiaya(array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $query = $this->buildBaseLaporanBiayaQuery($filters)->with([
            'suratTugas.satuanKerja:kode,nama',
            'suratTugas.pelaksanas.pegawai',
            'suratTugas.pelaksanas.mitra',
            'rincianBiayas',
        ]);

        if (! empty($filters['status'])) {
            $status = mb_strtolower(trim((string) $filters['status']));
            if (in_array($status, ['submit', 'submitted'], true)) {
                $query->whereIn('status_laporan', ['submit', 'submitted']);
            } elseif (in_array($status, ['approve', 'approved', 'verified'], true)) {
                $query->whereIn('status_laporan', ['approve', 'approved', 'verified']);
            } elseif (in_array($status, ['reject', 'rejected'], true)) {
                $query->whereIn('status_laporan', ['reject', 'rejected']);
            } elseif (in_array($status, ['finish', 'finished', 'selesai'], true)) {
                $query->whereIn('status_laporan', ['finish', 'finished', 'selesai']);
            } else {
                $query->where('status_laporan', $filters['status']);
            }
        }

        $paginator = $query->latest()->paginate($perPage);

        $laporanIds = $paginator->getCollection()->pluck('id')->values()->all();
        $latestStatusByLaporanId = [];
        if (! empty($laporanIds)) {
            $rows = DB::table('perjadin_laporan_status_logs')
                ->select(['laporan_id', 'status', 'id'])
                ->whereIn('laporan_id', $laporanIds)
                ->orderBy('id')
                ->get();

            foreach ($rows as $row) {
                $latestStatusByLaporanId[$row->laporan_id] = $row->status;
            }
        }

        $paginator->getCollection()->transform(function ($laporan) use ($latestStatusByLaporanId) {
            $surat = $laporan->suratTugas;
            $rincian = $laporan->rincianBiayas;

            $pelaksanaNames = [];
            $pelaksanaDetails = [];
            if ($surat && $surat->pelaksanas) {
                $pelaksanaDetails = $surat->pelaksanas->map(function ($pelaksana) use ($rincian) {
                    $nama = $pelaksana->pegawai?->nama ?: ($pelaksana->mitra?->nama ?: 'Pelaksana #'.$pelaksana->id);
                    return [
                        'id' => $pelaksana->id,
                        'nama' => $nama,
                        'nip_nik' => $pelaksana->nip_nik,
                        'tipe_pelaksana' => $pelaksana->tipe_pelaksana,
                        'is_ketua_tim' => (bool) $pelaksana->is_ketua_tim,
                        'status_kehadiran' => (int) ((bool) $pelaksana->status_kehadiran),
                        'spd' => $pelaksana->getSpdPayload(),
                        'has_rincian' => $rincian->contains(fn ($item) => (int) $item->pelaksana_id === (int) $pelaksana->id),
                    ];
                })->values()->all();

                $pelaksanaNames = collect($pelaksanaDetails)->pluck('nama')->filter()->unique()->values()->all();
            }

            $biayaTransportApproved = $rincian->contains(function ($item) {
                $jenis = mb_strtolower($item->jenis_biaya ?? '');
                return $item->status && (str_contains($jenis, 'transport') || str_contains($jenis, 'transportasi'));
            });

            $biayaPenginapanApproved = $rincian->contains(function ($item) {
                $jenis = mb_strtolower($item->jenis_biaya ?? '');
                return $item->status && (str_contains($jenis, 'inap') || str_contains($jenis, 'penginapan'));
            });

            $totalBiaya = (float) $rincian->sum(fn ($item) => (float) ($item->biaya ?? 0));

            return [
                'id' => $laporan->id,
                'laporan_id' => $laporan->id,
                'slug' => $laporan->slug,
                'kwitansi_path' => $laporan->kwitansi_path,
                'status_laporan' => $laporan->status_laporan,
                'workflow_status' => $latestStatusByLaporanId[$laporan->id] ?? ($laporan->status_laporan === 'draft' ? 'create' : $laporan->status_laporan),
                'surat_tugas_id' => $surat?->id,
                'nomor_surat' => $surat?->no_surat,
                'nomor_surat_tugas' => $surat?->no_surat,
                'tanggal_surat' => $surat && $surat->tgl_surat ? $surat->tgl_surat->format('d M Y') : null,
                'judul_kegiatan' => $surat?->judul ?: $surat?->tujuan_kegiatan,
                'tujuan_kegiatan' => $surat?->tujuan_kegiatan,
                'lokasi_tujuan' => $surat?->lokasi_tujuan,
                'satuan_kerja_kode' => $surat?->satuan_kerja_kode,
                'satuan_kerja' => $surat?->satuanKerja ? [
                    'kode' => $surat->satuanKerja->kode,
                    'nama' => $surat->satuanKerja->nama,
                ] : null,
                'total_biaya' => $totalBiaya,
                'tanggal_berangkat' => $surat && $surat->tgl_berangkat ? $surat->tgl_berangkat->format('d M Y') : null,
                'tanggal_pulang' => $surat && $surat->tgl_pulang ? $surat->tgl_pulang->format('d M Y') : null,
                'pelaksana' => $pelaksanaNames,
                'pelaksana_details' => $pelaksanaDetails,
                'biaya_transportasi_status' => $biayaTransportApproved,
                'biaya_penginapan_status' => $biayaPenginapanApproved,
            ];
        });

        return $paginator;
    }

    /**
     * Cari laporan berdasarkan slug atau ID beserta relasi surat tugas dan pelaksana.
     */
    public function findLaporan(string|int $idOrSlug): ?PerjadinLaporan
    {
        return PerjadinLaporan::with(['suratTugas.pelaksanas.pegawai', 'suratTugas.pelaksanas.mitra', 'rincianBiayas'])
            ->where('slug', $idOrSlug)
            ->first() ?: PerjadinLaporan::with(['suratTugas.pelaksanas.pegawai', 'suratTugas.pelaksanas.mitra', 'rincianBiayas'])->find($idOrSlug);
    }

    /**
     * Tambah rincian biaya baru.
     */
    public function createRincianBiaya(PerjadinLaporan $laporan, array $data, ?UploadedFile $file = null): PerjadinRincianBiaya
    {
        $jumlah = (int) ($data['jumlah'] ?? 0);
        $satuan = (float) ($data['satuan'] ?? 0);
        $biaya = isset($data['biaya']) && $data['biaya'] !== null ? (float) $data['biaya'] : $jumlah * $satuan;

        $buktiPath = null;
        if ($file) {
            $extension = $file->getClientOriginalExtension();
            $filename = 'rincian-'.$laporan->id.'-pelaksana-'.$data['pelaksana_id'].'-'.time().'-'.Str::random(6).($extension ? '.'.$extension : '');
            $surat = $laporan->suratTugas;
            $satker = $surat?->satuan_kerja_kode ?: '0000';
            $tahun = $surat?->tgl_surat ? \Carbon\Carbon::parse($surat->tgl_surat)->format('Y') : date('Y');
            $buktiPath = app(\App\Services\UploaderStorageService::class)->upload(
                $file,
                'perjadin/laporan/bukti',
                $satker,
                $tahun,
                $filename
            );
        }

        return PerjadinRincianBiaya::create([
            'laporan_id' => $laporan->id,
            'pelaksana_id' => $data['pelaksana_id'],
            'jenis_biaya' => $data['jenis_biaya'] ?? null,
            'jumlah' => $jumlah,
            'satuan' => $satuan,
            'biaya' => $biaya,
            'keterangan' => $data['keterangan'] ?? null,
            'status' => (bool) ($data['status'] ?? false),
            'is_dpr' => (bool) ($data['is_dpr'] ?? false),
            'created_category' => 'keuangan',
            'bukti_file' => $buktiPath ? json_encode([$buktiPath]) : null,
        ]);
    }

    /**
     * Update rincian biaya yang ada.
     */
    public function updateRincianBiaya(PerjadinRincianBiaya $rincianBiaya, array $data, ?UploadedFile $file = null): PerjadinRincianBiaya
    {
        $payload = array_intersect_key($data, array_flip(['jenis_biaya', 'keterangan', 'status', 'is_dpr']));
        if (array_key_exists('is_dpr', $payload)) {
            $payload['is_dpr'] = filter_var($payload['is_dpr'], FILTER_VALIDATE_BOOLEAN);
        }

        if (array_key_exists('jumlah', $data)) {
            $payload['jumlah'] = (int) $data['jumlah'];
        }
        if (array_key_exists('satuan', $data)) {
            $payload['satuan'] = (float) $data['satuan'];
        }
        if (array_key_exists('biaya', $data) && $data['biaya'] !== null) {
            $payload['biaya'] = (float) $data['biaya'];
        } elseif (isset($payload['jumlah']) || isset($payload['satuan'])) {
            $jumlah = $payload['jumlah'] ?? $rincianBiaya->jumlah;
            $satuan = $payload['satuan'] ?? $rincianBiaya->satuan;
            $payload['biaya'] = $jumlah * $satuan;
        }

        if ($file) {
            $existingPaths = [];
            if ($rincianBiaya->bukti_file) {
                $decoded = json_decode($rincianBiaya->bukti_file, true);
                if (is_array($decoded)) {
                    $existingPaths = $decoded;
                }
            }

            $extension = $file->getClientOriginalExtension();
            $filename = 'rincian-'.$rincianBiaya->laporan_id.'-pelaksana-'.$rincianBiaya->pelaksana_id.'-'.time().'-'.Str::random(6).($extension ? '.'.$extension : '');
            $surat = $rincianBiaya->laporan?->suratTugas;
            $satker = $surat?->satuan_kerja_kode ?: '0000';
            $tahun = $surat?->tgl_surat ? \Carbon\Carbon::parse($surat->tgl_surat)->format('Y') : date('Y');
            $newPath = app(\App\Services\UploaderStorageService::class)->upload(
                $file,
                'perjadin/laporan/bukti',
                $satker,
                $tahun,
                $filename
            );

            $existingPaths[] = $newPath;
            $payload['bukti_file'] = json_encode($existingPaths);
        }

        $rincianBiaya->update($payload);
        return $rincianBiaya;
    }

    /**
     * Hapus rincian biaya beserta file fisiknya.
     */
    public function deleteRincianBiaya(PerjadinRincianBiaya $rincianBiaya): bool
    {
        if ($rincianBiaya->bukti_file) {
            $decoded = json_decode($rincianBiaya->bukti_file, true);
            if (is_array($decoded) && ! empty($decoded)) {
                $uploader = app(\App\Services\UploaderStorageService::class);
                foreach (array_filter($decoded) as $path) {
                    $uploader->delete($path);
                }
            }
        }
        return (bool) $rincianBiaya->delete();
    }

    /**
     * Ambil path fisik berkas bukti untuk diunduh/dilihat (lokal atau unduhan sementara dari uploader).
     */
    public function getBuktiPhysicalPath(PerjadinRincianBiaya $rincian, int $index): ?string
    {
        if (! $rincian->bukti_file) {
            return null;
        }
        $decoded = json_decode($rincian->bukti_file, true);
        if (! is_array($decoded) || ! array_key_exists($index, $decoded)) {
            return null;
        }

        $relativePath = $decoded[$index];

        return app(\App\Services\UploaderStorageService::class)->ensureLocalPath($relativePath);
    }

    /**
     * Cek apakah user memiliki hak akses melihat berkas bukti.
     */
    public function checkUserCanViewBukti($user, PerjadinLaporan $laporan): bool
    {
        if (! $user) {
            return false;
        }

        if (RoleGroups::hasGroup($user, 'perjadin_keuangan')) {
            return true;
        }

        if ($user->pegawai_id) {
            $pegawai = Pegawai::find($user->pegawai_id);
            $nip = trim((string) ($pegawai?->nip_baru ?? ''));
            if ($nip !== '') {
                $laporan->loadMissing('suratTugas.pelaksanas');
                return $laporan->suratTugas?->pelaksanas?->contains(fn ($p) => trim((string) ($p->nip_nik ?? '')) === $nip && strtolower(trim((string) ($p->tipe_pelaksana ?? ''))) === 'organik') ?? false;
            }
        }

        return false;
    }
}
