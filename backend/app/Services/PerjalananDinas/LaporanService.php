<?php

namespace App\Services\PerjalananDinas;

use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Support\RoleGroups;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Service Layer: LaporanService
 *
 * Mengoordinasikan logika bisnis Laporan Perjalanan Dinas: hak akses,
 * pembuatan/pembaruan data laporan, penghapusan, serta unggah dokumen PDF.
 * Operasi query kompleks dan sinkronisasi relasi didelegasikan ke sub-service khusus.
 */
class LaporanService
{
    protected LaporanQueryService $queryService;

    protected LaporanSyncService $syncService;

    public function __construct(
        protected LaporanWorkflowService $workflowService,
        ?LaporanQueryService $queryService = null,
        ?LaporanSyncService $syncService = null
    ) {
        $this->queryService = $queryService ?? new LaporanQueryService;
        $this->syncService = $syncService ?? new LaporanSyncService;
    }

    /**
     * Petakan status laporan internal menjadi status alur kerja (workflow).
     */
    public function mapStatusLaporanToWorkflowStatus(?string $statusLaporan): string
    {
        $status = strtolower(trim((string) $statusLaporan));
        if ($status === '' || $status === 'draft') {
            return 'create';
        }

        return $status;
    }

    /**
     * Ambil NIP baru pelaksana dari akun pengguna atau relasi pegawai terkait.
     */
    public function getExecutorNipBaru($user): ?string
    {
        if (! $user) {
            return null;
        }
        if ($user->nip_baru) {
            return trim((string) $user->nip_baru) ?: null;
        }

        if ($user->pegawai_id) {
            $nipBaru = Pegawai::whereKey($user->pegawai_id)->value('nip_baru');
            if ($nipBaru) {
                return trim((string) $nipBaru) ?: null;
            }
        }

        return null;
    }

    /**
     * Periksa apakah pengguna terdaftar sebagai pelaksana organik pada surat tugas laporan.
     */
    public function isPelaksanaOrganik($user, PerjadinLaporan $laporan): bool
    {
        $nipBaru = trim((string) ($this->getExecutorNipBaru($user) ?? ''));
        if ($nipBaru === '') {
            return false;
        }

        $laporan->loadMissing('suratTugas.pelaksanas');
        if (! $laporan->suratTugas || ! $laporan->suratTugas->pelaksanas) {
            return false;
        }

        return $laporan->suratTugas->pelaksanas->contains(function ($p) use ($nipBaru) {
            $nip = trim((string) ($p->nip_nik ?? ''));
            $tipe = strtolower(trim((string) ($p->tipe_pelaksana ?? '')));

            return $nip !== '' && $nip === $nipBaru && $tipe === 'organik';
        });
    }

    /**
     * Periksa apakah pengguna memiliki peran yang boleh melihat seluruh laporan.
     */
    public function canViewAllLaporan($user): bool
    {
        return RoleGroups::hasGroup($user, 'perjadin_keuangan');
    }

    /**
     * Ambil daftar laporan berpaginasi beserta ringkasan status.
     */
    public function getPaginatedList(array $params, $user): array
    {
        return $this->queryService->getPaginatedList(
            $params,
            $user,
            $this->getExecutorNipBaru($user),
            fn (?string $status) => $this->mapStatusLaporanToWorkflowStatus($status)
        );
    }

    /**
     * Ambil daftar surat tugas yang eligibel untuk dibuatkan laporan baru.
     */
    public function getEligibleSuratTugas($user, int $perPage = 10): array
    {
        return $this->queryService->getEligibleSuratTugas($user, $perPage);
    }

    /**
     * Simpan atau perbarui data laporan beserta rincian biaya, foto, dan checklist pelaksana.
     */
    public function saveLaporan(Request $request, $user, ?PerjadinLaporan $existingLaporan = null): PerjadinLaporan
    {
        $pegawai = Pegawai::with('satuanKerja')->find($user->pegawai_id);
        $agenda = $request->input('agenda');

        $daftarPejabat = $request->input('daftar_pejabat');
        if (is_array($daftarPejabat)) {
            $daftarPejabat = json_encode($daftarPejabat);
        }

        $rincianBiayaInput = $request->input('rincian_biaya');
        if (is_string($rincianBiayaInput)) {
            $decoded = json_decode($rincianBiayaInput, true);
            $rincianBiayaInput = json_last_error() === JSON_ERROR_NONE ? $decoded : null;
        }

        $biayaFiles = $request->file('bukti_files', []);
        $laporan = null;

        DB::transaction(function () use ($request, $pegawai, $agenda, $daftarPejabat, $rincianBiayaInput, $biayaFiles, $existingLaporan, &$laporan) {
            $laporan = $existingLaporan ?: PerjadinLaporan::where('surat_tugas_id', $request->surat_tugas_id)->first();

            $data = [
                'agenda' => $agenda,
                'daftar_pejabat' => $daftarPejabat,
                'status_laporan' => $request->input('status_laporan', $laporan ? $laporan->status_laporan : 'draft'),
                'pembuat_laporan_nip_baru' => $pegawai ? $pegawai->nip_baru : null,
            ];

            if (! $laporan) {
                $data['surat_tugas_id'] = $request->surat_tugas_id;
            }

            if ($request->filled('ketua_tim_nip_baru')) {
                $data['ketua_tim_nip_baru'] = $request->ketua_tim_nip_baru;
            } elseif (! $laporan && $pegawai && $pegawai->satuanKerja && $pegawai->satuanKerja->kepala_nip_baru) {
                $data['ketua_tim_nip_baru'] = $pegawai->satuanKerja->kepala_nip_baru;
            }

            if ($laporan) {
                $laporan->update($data);
            } else {
                $data['slug'] = (string) Str::uuid();
                $laporan = PerjadinLaporan::create($data);
            }

            if (is_array($rincianBiayaInput)) {
                $this->syncService->syncRincianBiayas($laporan, $rincianBiayaInput, $biayaFiles);
            }

            $this->syncService->syncFotos($laporan, $request);
            $this->syncService->syncPelaksanaChecklist($laporan, $request);
        });

        $executorNipBaru = $pegawai?->nip_baru;
        if (! $existingLaporan) {
            $this->workflowService->logStatus($laporan->id, 'create', $executorNipBaru);
        }
        $this->workflowService->logStatus($laporan->id, $this->mapStatusLaporanToWorkflowStatus($laporan->status_laporan), $executorNipBaru);

        $laporan->load(['rincianBiayas', 'fotos']);

        return $laporan;
    }

    /**
     * Ambil rincian lengkap laporan berdasarkan ID atau slug setelah validasi hak akses.
     */
    public function getDetail(string $idOrSlug, $user): array
    {
        $relations = [
            'suratTugas.pelaksanas.pegawai',
            'suratTugas.pelaksanas.mitra',
            'rincianBiayas.pelaksana.pegawai:id,nip_baru,nama',
            'rincianBiayas.pelaksana.mitra:id,nik_nip,nama',
            'fotos',
            'ketuaTim.timKerja',
        ];

        $laporan = $this->findAuthorizedLaporan($idOrSlug, $user, $relations, 'You do not have access to this laporan');

        return $this->queryService->formatDetailPayload($laporan);
    }

    /**
     * Hapus laporan beserta seluruh lampiran foto, file laporan, dan kwitansi di storage.
     */
    public function destroy(string $id, $user): void
    {
        $laporan = $this->findAuthorizedLaporan($id, $user, ['rincianBiayas', 'fotos'], 'You do not have access to delete this laporan');

        DB::transaction(function () use ($laporan) {
            $uploader = app(\App\Services\UploaderStorageService::class);
            $paths = array_merge(
                $laporan->fotos->pluck('file_path')->all(),
                [$laporan->file_path, $laporan->kwitansi_path]
            );
            foreach (array_filter($paths) as $path) {
                $uploader->delete($path);
            }
            $laporan->delete();
        });
    }

    /**
     * Unggah file PDF dokumen laporan yang telah ditandatangani.
     */
    public function uploadFile(string $id, $file, $user): PerjadinLaporan
    {
        return $this->uploadPdfAttachment($id, $file, $user, 'file_path', 'Laporan', 'perjadin/laporan', 'You do not have access to upload file to this laporan');
    }

    /**
     * Unggah file PDF kwitansi perjalanan dinas.
     */
    public function uploadKwitansi(string $id, $file, $user): PerjadinLaporan
    {
        return $this->uploadPdfAttachment($id, $file, $user, 'kwitansi_path', 'Kwitansi', 'perjadin/kwitansi', 'You do not have access to upload kwitansi to this laporan');
    }

    /**
     * Helper bersama untuk mengganti dan menyimpan file PDF lampiran laporan/kwitansi.
     */
    private function uploadPdfAttachment(string $id, $file, $user, string $column, string $prefix, string $directory, string $forbiddenMessage): PerjadinLaporan
    {
        $laporan = $this->findAuthorizedLaporan($id, $user, ['suratTugas'], $forbiddenMessage);
        $uploader = app(\App\Services\UploaderStorageService::class);

        $oldPath = $laporan->{$column};
        if ($oldPath) {
            $uploader->delete($oldPath);
        }

        $satkerKode = $laporan->suratTugas?->satuan_kerja_kode ?: ($user?->satuan_kerja_kode ?? '0000');
        $tahun = $laporan->suratTugas?->tgl_surat
            ? \Carbon\Carbon::parse($laporan->suratTugas->tgl_surat)->format('Y')
            : date('Y');
        $filename = $prefix.'-'.$laporan->id.'-'.time().'.pdf';

        $path = $uploader->upload($file, $directory, $satkerKode, $tahun, $filename);
        $laporan->update([$column => $path]);

        return $laporan;
    }

    /**
     * Cari laporan berdasarkan slug atau ID lalu validasi otorisasi pengguna.
     */
    private function findAuthorizedLaporan(string $idOrSlug, $user, array $relations, string $forbiddenMessage): PerjadinLaporan
    {
        $query = empty($relations) ? PerjadinLaporan::query() : PerjadinLaporan::with($relations);
        $laporan = (clone $query)->where('slug', $idOrSlug)->first() ?: $query->find($idOrSlug);

        if (! $laporan) {
            throw new \RuntimeException('Laporan not found', 404);
        }

        if (! $this->canViewAllLaporan($user) && ! $this->isPelaksanaOrganik($user, $laporan)) {
            throw new \LogicException($forbiddenMessage, 403);
        }

        return $laporan;
    }
}
