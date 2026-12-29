<?php

namespace App\Services\BMN;

use App\Models\BmnPengajuan;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnPresenter;
use App\Support\Bmn\BmnReferensi;
use Carbon\Carbon;

/** Rekap pemeliharaan menurut tanggal pengajuan, untuk kebutuhan SPIP. */
class BmnRekapService
{
    public function pemeliharaan(?string $dari, ?string $sampai, BmnAkses $akses): array
    {
        return BmnPengajuan::antrean($akses)
            ->select([
                'id', 'nomor_pengajuan', 'diajukan_pada', 'pemohon_nama', 'nama_barang', 'kategori', 'keperluan', 'status', 'posisi', 'hasil',
                'catatan_admin', 'eksekutor', 'rekomendasi_tim_ti', 'rekomendasi_ti_oleh', 'rekomendasi_ti_pada',
                'foto_barang_berkas_id', 'foto_nup_berkas_id', 'nota_berkas_id',
            ])
            ->where('jenis_pengajuan', BmnReferensi::PEMELIHARAAN)
            ->when($dari, fn ($q, $tanggal) => $q->where('diajukan_pada', '>=', Carbon::parse($tanggal)->startOfDay()))
            ->when($sampai, fn ($q, $tanggal) => $q->where('diajukan_pada', '<=', Carbon::parse($tanggal)->endOfDay()))
            ->with(['barangs:id,kode_barang,nup', 'riwayatRekanan', 'nota:id,nama'])
            ->lazyById(500)
            ->map(fn (BmnPengajuan $p) => $this->bentuk($p))
            ->sortBy('diajukan_pada')
            ->values()->all();
    }

    private function bentuk(BmnPengajuan $p): array
    {
        $barang = $p->barangs->first();

        return [
            ...$p->only([
                'id', 'nomor_pengajuan', 'pemohon_nama', 'nama_barang', 'kategori', 'keperluan', 'status', 'posisi', 'hasil',
                'catatan_admin', 'eksekutor', 'rekomendasi_tim_ti', 'rekomendasi_ti_oleh',
            ]),
            'diajukan_pada' => $p->diajukan_pada->toIso8601String(),
            'rekomendasi_ti_pada' => $p->rekomendasi_ti_pada?->toIso8601String(),
            'barang' => $barang ? ['kode_barang' => $barang->kode_barang, 'nup' => BmnPresenter::nup($barang->nup)] : null,
            'ada_foto_barang' => $p->foto_barang_berkas_id !== null,
            'ada_foto_nup' => $p->foto_nup_berkas_id !== null,
            'nama_nota' => $p->nota?->nama,
            'riwayat_rekanan' => $p->riwayatRekanan->map(fn ($r) => [
                ...$r->only(['nama', 'hasil', 'alasan']),
                'mulai' => $r->mulai->toIso8601String(),
                'selesai' => $r->selesai?->toIso8601String(),
            ]),
        ];
    }
}
