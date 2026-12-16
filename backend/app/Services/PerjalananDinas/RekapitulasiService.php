<?php

namespace App\Services\PerjalananDinas;

use App\Models\Pegawai;

/**
 * Service Facade untuk menangani agregasi dan ekspor Rekapitulasi Perjalanan Dinas.
 *
 * Mendelegasikan pemrosesan spesifik ke RekapitulasiAkunService,
 * RekapitulasiPegawaiService, dan RekapitulasiExportService agar setiap modul
 * tetap ringkas dan menjaga kontrak API publik controller tetap stabil.
 */
class RekapitulasiService
{
    protected RekapitulasiAkunService $akunService;

    protected RekapitulasiPegawaiService $pegawaiService;

    protected RekapitulasiExportService $exportService;

    public function __construct(
        ?RekapitulasiAkunService $akunService = null,
        ?RekapitulasiPegawaiService $pegawaiService = null,
        ?RekapitulasiExportService $exportService = null
    ) {
        $this->akunService = $akunService ?? new RekapitulasiAkunService;
        $this->pegawaiService = $pegawaiService ?? new RekapitulasiPegawaiService;
        $this->exportService = $exportService ?? new RekapitulasiExportService($this->akunService);
    }

    /**
     * Dapatkan data rekapitulasi berdasarkan kode akun beserta paginasi dan ringkasan biaya.
     */
    public function getRekapByAkun(?int $userPegawaiId, array $filters, int $page = 1, int $perPage = 10): array
    {
        $satkerId = $this->resolveUserSatkerId($userPegawaiId);

        return $this->akunService->getRekapByAkun($satkerId, $filters, $page, $perPage);
    }

    /**
     * Dapatkan data rekapitulasi berdasarkan pegawai beserta paginasi dan ringkasan bulanan.
     */
    public function getRekapByPegawai(?int $userPegawaiId, array $filters, int $page = 1, int $perPage = 10): array
    {
        $satkerId = $this->resolveUserSatkerId($userPegawaiId);

        return $this->pegawaiService->getRekapByPegawai($satkerId, $filters, $page, $perPage);
    }

    /**
     * Dapatkan detail rincian biaya per pegawai untuk bulan dan kriteria filter tertentu.
     */
    public function getDetailByPegawai(?int $userPegawaiId, int $pegawaiId, int $bulan, ?int $tahun, ?string $satkerKode, ?string $search = null): array
    {
        $satkerId = $this->resolveUserSatkerId($userPegawaiId);

        return $this->pegawaiService->getDetailByPegawai($satkerId, $pegawaiId, $bulan, $tahun, $satkerKode, $search);
    }

    /**
     * Buat arsip ZIP seluruh dokumen pendukung untuk rekapitulasi berdasarkan akun.
     */
    public function generateZipByAkun(?int $userPegawaiId, array $filters): ?string
    {
        $satkerId = $this->resolveUserSatkerId($userPegawaiId);

        return $this->exportService->generateZipByAkun($satkerId, $filters);
    }

    /**
     * Resolusi kode satuan kerja berdasarkan ID pegawai pengguna yang sedang masuk.
     */
    private function resolveUserSatkerId(?int $userPegawaiId): ?string
    {
        if (! $userPegawaiId) {
            return null;
        }

        return Pegawai::whereKey($userPegawaiId)->value('satuan_kerja_kode');
    }
}
