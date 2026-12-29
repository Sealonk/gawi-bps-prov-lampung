<?php

namespace App\Support\Bmn;

use App\Models\BmnPengajuan;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;

/**
 * Hitungan hari kerja pengajuan. Hari pengajuan sendiri tidak dihitung, dan jam berhenti
 * selama Draft, Dipinjam, serta Ditunda.
 */
final class BmnSla
{
    /**
     * @return array{hari: int|null, hari_di_posisi: int, lewat: bool}
     */
    public static function hitung(BmnPengajuan $tiket): array
    {
        $selesai = $tiket->posisi === BmnReferensi::SELESAI;
        $dihitung = $tiket->diajukan_pada !== null && ! in_array($tiket->posisi, BmnReferensi::POSISI_TANPA_SLA, true);
        $akhir = $selesai ? ($tiket->selesai_pada ?? now()) : now();
        $hari = $dihitung ? self::hariProses($tiket, $akhir) : null;
        $terakhir = $tiket->logs->last();

        return [
            'hari' => $hari,
            'hari_di_posisi' => $terakhir ? self::hariKerja($terakhir->pada, now()) : 0,
            'lewat' => $dihitung && ! $selesai && $hari > (int) config('bmn.sla_hari_kerja'),
        ];
    }

    /**
     * ID pengajuan berjalan yang melewati batas. Hanya tiket yang cukup lama yang dimuat,
     * jadi biayanya mengikuti jumlah tiket terlambat, bukan jumlah semua pengajuan.
     *
     * @return Collection<int, int>
     */
    public static function idLewat(?string $satker = null): Collection
    {
        return BmnPengajuan::query()
            ->select(['id', 'posisi', 'diajukan_pada', 'selesai_pada'])
            ->with('logs:id,bmn_pengajuan_id,posisi,pada')
            ->whereNotIn('posisi', [...BmnReferensi::POSISI_TANPA_SLA, BmnReferensi::SELESAI])
            ->where('diajukan_pada', '<', now()->subDays((int) config('bmn.sla_hari_kerja')))
            ->when($satker, fn ($q) => $q->where('satuan_kerja_kode', $satker))
            ->get()
            ->filter(fn (BmnPengajuan $p) => self::hitung($p)['lewat'])
            ->pluck('id')
            ->values();
    }

    public static function hariKerja(CarbonInterface $mulai, CarbonInterface $sampai): int
    {
        $kursor = $mulai->copy()->startOfDay()->addDay();
        $akhir = $sampai->copy()->startOfDay();
        $libur = (array) config('bmn.hari_libur');
        $jumlah = 0;

        for (; $kursor->lte($akhir); $kursor = $kursor->addDay()) {
            if (! $kursor->isWeekend() && ! in_array($kursor->toDateString(), $libur, true)) {
                $jumlah++;
            }
        }

        return $jumlah;
    }

    private static function hariProses(BmnPengajuan $tiket, CarbonInterface $akhir): int
    {
        $logs = $tiket->logs->values();
        if ($logs->isEmpty()) {
            return self::hariKerja($tiket->diajukan_pada, $akhir);
        }

        return $logs->reduce(function (int $total, $log, int $i) use ($logs, $akhir) {
            $dilewati = $log->posisi === BmnReferensi::SELESAI || in_array($log->posisi, BmnReferensi::POSISI_TANPA_SLA, true);

            return $dilewati ? $total : $total + self::hariKerja($log->pada, $logs[$i + 1]->pada ?? $akhir);
        }, 0);
    }
}
