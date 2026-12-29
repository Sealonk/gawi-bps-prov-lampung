<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBarang;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnLarangan;
use App\Support\Bmn\BmnPresenter;
use App\Support\Bmn\BmnReferensi;
use Closure;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

/** Penampungan barang Rusak Berat dan penandaan usulan penghapusan. */
class BmnPenghapusanService
{
    private const TANDAI = 'tandai';

    private const BATALKAN = 'batalkan';

    public function __construct(private readonly BmnRiwayatService $riwayat) {}

    /**
     * Semua barang Rusak Berat yang belum dihapuskan.
     *
     * `bisa_dipilih` memuat barang di semua halaman tabel, untuk "Tandai Semua".
     * `aksi_per_barang` memuat aksi setiap barang tanpa terpengaruh filter, untuk menghitung pilihan.
     *
     * @return array{data: LengthAwarePaginator, summary: array<string, int>, bisa_dipilih: array<int, int>, aksi_per_barang: object}
     */
    public function penampungan(array $filter, BmnAkses $akses): array
    {
        $cari = trim((string) ($filter['search'] ?? ''));
        $dasar = $this->rusakBerat($akses)->when($cari !== '', fn ($q) => BmnBarangService::cari($q, $cari));
        $jumlah = (clone $dasar)->toBase()
            ->selectRaw('COUNT(*) AS semua, COUNT(usulan_penghapusan_pada) AS diusulkan')->first();

        $tersaring = match ($filter['status'] ?? 'semua') {
            'diusulkan' => $dasar->whereNotNull('usulan_penghapusan_pada'),
            'belum' => $dasar->whereNull('usulan_penghapusan_pada'),
            default => $dasar,
        };
        $aksi = $this->aksiPerBarang($akses);

        return [
            'data' => (clone $tersaring)->denganKonteks()->orderByDesc('id')
                ->paginate($filter['per_page'] ?? 10)
                ->through(fn (BmnBarang $b) => [
                    ...BmnPresenter::barang($b),
                    'alasan_belum_bisa' => BmnLarangan::alasan($b, BmnReferensi::AKSI_PENGHAPUSAN),
                    'aksi_usulan' => $aksi[$b->id] ?? null,
                ]),
            'summary' => [
                'semua' => (int) $jumlah->semua,
                'belum' => (int) $jumlah->semua - (int) $jumlah->diusulkan,
                'diusulkan' => (int) $jumlah->diusulkan,
            ],
            'bisa_dipilih' => $tersaring->pluck('id')->filter(fn ($id) => isset($aksi[$id]))->values()->all(),
            'aksi_per_barang' => (object) $aksi,
        ];
    }

    /** Menandai Diusulkan sekaligus menarik barang ke Admin BMN / Gudang BMN. */
    public function usulkan(array $ids, BmnAkses $akses): array
    {
        return $this->proses($ids, self::TANDAI, $akses, function (BmnBarang $barang) use ($akses) {
            $barang->fill(['usulan_penghapusan_oleh' => $akses->nama, 'usulan_penghapusan_pada' => now()]);
            $this->riwayat->pindahKeGudang($barang, 'Diusulkan untuk dihapuskan, barang ditarik ke Gudang BMN.', $akses);
        });
    }

    /** Usulan batal, tetapi barang tetap di Gudang BMN dan di Penampungan. */
    public function batalkan(array $ids, BmnAkses $akses): array
    {
        return $this->proses($ids, self::BATALKAN, $akses, function (BmnBarang $barang) use ($akses) {
            $barang->update(['usulan_penghapusan_oleh' => null, 'usulan_penghapusan_pada' => null, 'updated_by' => $akses->user->email]);
            $this->riwayat->catat($barang, $akses, ['jenis_aktivitas' => 'usulan_penghapusan', 'catatan' => 'Usulan penghapusan dibatalkan.']);
        });
    }

    /**
     * Pilihan boleh campuran: hanya barang yang sesuai `$aksi` yang diproses, sisanya dilewati
     * tanpa menggagalkan yang lain.
     *
     * @param  Closure(BmnBarang): void  $kerja
     * @return array{diproses: array<int, int>, dilewati: int}
     */
    private function proses(array $ids, string $aksi, BmnAkses $akses, Closure $kerja): array
    {
        $ids = array_values(array_unique($ids));

        return DB::transaction(function () use ($ids, $aksi, $akses, $kerja) {
            $barangs = $this->rusakBerat($akses)->denganKonteks()->whereIn('id', $ids)->orderBy('id')->lockForUpdate()->get()
                ->filter(fn (BmnBarang $b) => $this->aksiBarang($b) === $aksi);
            if ($barangs->isEmpty()) {
                throw new BmnException('Tidak ada barang terpilih yang dapat diproses.');
            }
            $barangs->each($kerja);

            return ['diproses' => $barangs->pluck('id')->values()->all(), 'dilewati' => count($ids) - $barangs->count()];
        }, 3);
    }

    private function rusakBerat(BmnAkses $akses): Builder
    {
        return $akses->batasiSatker(BmnBarang::query())->aktif()->where('kondisi', BmnReferensi::RUSAK_BERAT);
    }

    private function aksiBarang(BmnBarang $b): ?string
    {
        if ($b->usulan_penghapusan_pada) {
            return $b->skDraft->isNotEmpty() ? null : self::BATALKAN;
        }

        return BmnLarangan::alasan($b, BmnReferensi::AKSI_PENGHAPUSAN) ? null : self::TANDAI;
    }

    /**
     * Aksi untuk semua barang Rusak Berat, dihitung di database tanpa memuat setiap barang.
     * Hasilnya sama dengan `aksiBarang()`.
     *
     * @return array<int, string>
     */
    private function aksiPerBarang(BmnAkses $akses): array
    {
        $batalkan = $this->rusakBerat($akses)->whereNotNull('usulan_penghapusan_pada')->whereDoesntHave('skDraft')->pluck('id');
        $tandai = $this->rusakBerat($akses)->whereNull('usulan_penghapusan_pada')->whereDoesntHave('tiketAktif')->pluck('id');

        return $batalkan->mapWithKeys(fn ($id) => [$id => self::BATALKAN])->all()
            + $tandai->mapWithKeys(fn ($id) => [$id => self::TANDAI])->all();
    }
}
