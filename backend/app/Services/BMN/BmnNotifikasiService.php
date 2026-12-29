<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnPengajuan;
use App\Models\BmnPerpindahan;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnReferensi;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

/**
 * Notifikasi BMN diturunkan dari keadaan data, bukan disimpan. Antrean petugas hilang sendiri
 * setelah diproses, dan status sudah dibaca memakai mekanisme notifikasi yang sudah ada.
 */
class BmnNotifikasiService
{
    private const MAKS = 50;

    private const KOLOM = ['id', 'nomor_pengajuan', 'pemohon_nama', 'nama_barang', 'status', 'posisi', 'jenis_pengajuan', 'rekomendasi_ti_pada', 'diajukan_pada'];

    /** @return array<int, array<string, string>> */
    public function untuk(Request $request): array
    {
        try {
            $akses = BmnAkses::dari($request);
        } catch (BmnException) {
            // Akun tanpa satker tetap dapat menerima notifikasi modul lain
            return [];
        }

        return collect()
            ->concat($this->antrean($akses))
            ->concat($this->perpindahanMenunggu($akses))
            ->concat($this->hasilPengajuan($akses))
            ->concat($this->hasilPerpindahan($akses))
            ->all();
    }

    private function antrean(BmnAkses $akses): Collection
    {
        $posisi = array_filter([$akses->adminTi ? BmnReferensi::ADMIN_TI : null, $akses->adminBmn ? BmnReferensi::ADMIN_BMN : null]);
        if (! $posisi) {
            return collect();
        }

        return $akses->batasiSatker(BmnPengajuan::query())->select(self::KOLOM)
            ->whereIn('posisi', $posisi)->orderByDesc('id')->limit(self::MAKS)->get()
            ->map(function (BmnPengajuan $p) {
                $adaRekomendasi = $p->posisi === BmnReferensi::ADMIN_BMN && $p->rekomendasi_ti_pada;

                return $this->item(
                    "bmn_antrean_{$p->id}_{$p->posisi}",
                    $adaRekomendasi ? 'Rekomendasi Tim TI tersedia' : 'Pengajuan BMN baru',
                    "{$p->pemohon_nama}: {$p->nama_barang} ({$p->nomor_pengajuan}).",
                    "/bmn/tindak-lanjut/{$p->id}",
                    $adaRekomendasi ? $p->rekomendasi_ti_pada : $p->diajukan_pada
                );
            });
    }

    private function perpindahanMenunggu(BmnAkses $akses): Collection
    {
        if (! $akses->adminBmn) {
            return collect();
        }

        return BmnPerpindahan::where('status', BmnPerpindahan::MENUNGGU)
            ->whereHas('barang', fn ($q) => $akses->batasiSatker($q))
            ->with('barang:id,nama_barang,nup')->orderByDesc('id')->limit(self::MAKS)->get()
            ->map(fn (BmnPerpindahan $p) => $this->item(
                "bmn_perpindahan_{$p->id}",
                'Perpindahan menunggu persetujuan',
                "{$p->pelapor_nama}: {$p->barang->sebutan} ke {$p->tujuan}.",
                "/bmn/monitoring?perpindahan={$p->id}",
                $p->dilaporkan_pada
            ));
    }

    /** Kabar untuk pemohon, kecuali bila pemohon sendiri yang memprosesnya. */
    private function hasilPengajuan(BmnAkses $akses): Collection
    {
        return BmnPengajuan::milik($akses)->select(self::KOLOM)
            ->whereIn('posisi', [BmnReferensi::SELESAI, BmnReferensi::DIPINJAM])
            ->whereHas('logs', fn ($q) => $q
                ->whereColumn('bmn_pengajuan_logs.posisi', 'bmn_pengajuans.posisi')
                ->where('pada', '>=', $this->batasHasil())
                ->where(fn ($w) => $w->whereNull('oleh_id')->orWhere('oleh_id', '!=', $akses->user->id)))
            ->with('logs')->orderByDesc('id')->limit(self::MAKS)->get()
            ->map(fn (BmnPengajuan $p) => $this->item(
                "bmn_hasil_{$p->id}_{$p->posisi}",
                match (true) {
                    $p->status === 'ditolak' => 'Pengajuan ditolak',
                    $p->posisi === BmnReferensi::DIPINJAM => 'Peminjaman disetujui',
                    default => 'Pengajuan selesai',
                },
                "{$p->nama_barang} ({$p->nomor_pengajuan}).",
                "/bmn/pengajuan?detail={$p->id}",
                $p->logs->last()->pada
            ));
    }

    private function hasilPerpindahan(BmnAkses $akses): Collection
    {
        return BmnPerpindahan::where('pelapor_id', $akses->user->id)
            ->where('status', '!=', BmnPerpindahan::MENUNGGU)
            ->where('diputuskan_pada', '>=', $this->batasHasil())
            // Perpindahan yang dicatat Admin BMN sendiri langsung berlaku, jadi tidak perlu dikabarkan
            ->whereColumn('diputuskan_pada', '>', 'dilaporkan_pada')
            ->with('barang:id,nama_barang,nup')->orderByDesc('id')->limit(self::MAKS)->get()
            ->filter(fn (BmnPerpindahan $p) => $p->barang !== null)
            ->map(fn (BmnPerpindahan $p) => $this->item(
                "bmn_perpindahan_hasil_{$p->id}",
                "Perpindahan {$p->status}",
                "{$p->barang->sebutan} ke {$p->tujuan}.".($p->alasan_tolak ? " Alasan: {$p->alasan_tolak}" : ''),
                "/bmn/monitoring?barang={$p->bmn_barang_id}",
                $p->diputuskan_pada
            ));
    }

    private function batasHasil(): CarbonInterface
    {
        return now()->subDays((int) config('bmn.notifikasi_hasil_hari'));
    }

    private function item(string $id, string $judul, string $pesan, string $alamat, ?CarbonInterface $pada): array
    {
        return [
            'id' => $id,
            'type' => 'bmn',
            'title' => $judul,
            'message' => $pesan,
            'targetPath' => $alamat,
            'createdAt' => ($pada ?? now())->toIso8601String(),
        ];
    }
}
