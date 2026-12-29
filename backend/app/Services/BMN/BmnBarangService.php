<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBarang;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnKodeScan;
use App\Support\Bmn\BmnPresenter;
use App\Support\Bmn\BmnReferensi;
use App\Support\Bmn\BmnSla;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/** Pembacaan data barang: daftar, ringkasan, detail, dan pencarian lewat scan. */
class BmnBarangService
{
    /** NUP saja dapat cocok dengan banyak barang, jadi hasil scan dibatasi. */
    private const MAKS_HASIL_SCAN = 50;

    private const KOLOM_CARI = [
        'nama_barang', 'nama_lain', 'jenis_bmn', 'merk', 'kode_barang', 'nup', 'nama_pengguna', 'lokasi_ruangan',
    ];

    /** @return array{data: LengthAwarePaginator, summary: array<string, int>} */
    public function daftar(array $filter, BmnAkses $akses): array
    {
        return [
            'data' => $this->kueri($filter, $akses)
                ->denganKonteks()
                ->orderByDesc('id')
                ->paginate($filter['per_page'] ?? 10)
                ->through(fn (BmnBarang $b) => BmnPresenter::barang($b)),
            'summary' => $this->jumlahPill($filter, $akses),
        ];
    }

    /** `arsip` true hanya memuat barang yang sudah dihapuskan; selain itu hanya barang aktif. */
    public function kueri(array $filter, BmnAkses $akses): Builder
    {
        return $this->kueriDasar($filter, $akses)
            ->where('terkunci', (bool) ($filter['arsip'] ?? false))
            ->when($filter['kategori'] ?? null, fn ($q, $kategori) => $q->where('kategori', $kategori));
    }

    /** Jumlah untuk pill filter: mengikuti pencarian dan filter lain, tetapi bukan pill yang aktif. */
    public function jumlahPill(array $filter, BmnAkses $akses): array
    {
        $jumlah = $this->kueriDasar($filter, $akses)->toBase()->selectRaw(
            "COALESCE(SUM(terkunci = 0), 0) AS aktif,
             COALESCE(SUM(terkunci = 0 AND kategori = 'tik'), 0) AS tik,
             COALESCE(SUM(terkunci = 1), 0) AS arsip"
        )->first();

        return [
            'aktif' => (int) $jumlah->aktif,
            'tik' => (int) $jumlah->tik,
            'non_tik' => (int) $jumlah->aktif - (int) $jumlah->tik,
            'arsip' => (int) $jumlah->arsip,
        ];
    }

    /** Angka ringkas untuk kartu statistik Monitoring. */
    public function ringkasan(BmnAkses $akses): array
    {
        $aktif = fn () => $akses->batasiSatker(BmnBarang::query())->aktif()->toBase();
        $perKategori = $aktif()->groupBy('kategori')->selectRaw('kategori, COUNT(*) AS total')->pluck('total', 'kategori');
        $perKondisi = $aktif()->groupBy('kondisi')->selectRaw('kondisi, COUNT(*) AS total')->pluck('total', 'kondisi');

        return [
            'total_barang' => (int) $perKategori->sum(),
            'total_tik' => (int) $perKategori->get('tik', 0),
            'total_non_tik' => (int) $perKategori->get('non_tik', 0),
            'per_kondisi' => collect(BmnReferensi::KONDISI)->mapWithKeys(fn ($k) => [$k => (int) $perKondisi->get($k, 0)]),
            'total_dihapuskan' => $akses->batasiSatker(BmnBarang::query())->where('terkunci', true)->count(),
            'lewat_sla' => BmnSla::idLewat($akses->satkerFilter)->count(),
        ];
    }

    /** Pilihan filter tipe: daftar baku ditambah tipe lain yang masuk lewat import. */
    public function tipe(BmnAkses $akses): array
    {
        $baku = (array) config('bmn.tipe_barang');
        $lain = $akses->batasiSatker(BmnBarang::query())->distinct()->whereNotIn('jenis_bmn', $baku)->orderBy('jenis_bmn')->pluck('jenis_bmn');

        return [...$baku, ...$lain];
    }

    /** Detail barang beserta seluruh historinya. */
    public function detail(int $id, BmnAkses $akses): array
    {
        $barang = BmnBarang::denganKonteks()->with('riwayats')->find($id) ?? throw BmnException::tidakDitemukan('Barang');
        $akses->pastikanSatker($barang->satuan_kerja_kode, 'Barang');

        return [
            ...BmnPresenter::barang($barang),
            'riwayats' => $barang->riwayats->map(fn ($r) => BmnPresenter::riwayat($r)),
        ];
    }

    /** Barang menurut urutan ID yang diminta; ID yang tidak dapat diakses dilewati. */
    public function menurutId(array $ids, BmnAkses $akses): Collection
    {
        $barangs = $akses->batasiSatker(BmnBarang::query())->denganKonteks()->whereIn('id', $ids)->get()->keyBy('id');

        return collect($ids)->map(fn ($id) => $barangs->get($id))->filter()->map(fn ($b) => BmnPresenter::barang($b))->values();
    }

    /** Pencarian lewat QR baru, QR lama, atau kode manual. */
    public function scan(string $kode, BmnAkses $akses): Collection
    {
        $kunci = BmnKodeScan::baca($kode);
        $hasil = $kunci ? $akses->batasiSatker(BmnBarang::query())
            ->when($kunci['qr_token'] ?? null, fn ($q, $token) => $q->where('qr_token', $token))
            ->when($kunci['kode_barang'] ?? null, fn ($q, $kodeBarang) => $q->where('kode_barang', $kodeBarang))
            ->when(isset($kunci['nup']), fn ($q) => $q->whereRaw('CAST(nup AS UNSIGNED) = ?', [$kunci['nup']]))
            ->denganKonteks()->orderBy('id')->limit(self::MAKS_HASIL_SCAN)->get() : collect();

        if ($hasil->isEmpty()) {
            throw new BmnException('Kode tidak dikenali atau barang belum terdaftar.', [], 404);
        }

        return $hasil->map(fn ($b) => BmnPresenter::barang($b));
    }

    /** NUP berikutnya untuk sebuah kode barang di satu satker. */
    public function nupBerikutnya(string $kodeBarang, string $satker): int
    {
        return 1 + (int) BmnBarang::where('satuan_kerja_kode', $satker)
            ->where('kode_barang', $kodeBarang)
            ->selectRaw('MAX(CAST(nup AS UNSIGNED)) AS maks')
            ->value('maks');
    }

    /**
     * Dari daftar `kode.nup`, mengembalikan yang sudah terdaftar. Dipakai pratinjau import.
     *
     * @param  array<int, string>  $kunci
     * @return array<int, string>
     */
    public function sudahTerdaftar(array $kunci, string $satker): array
    {
        $kode = array_unique(array_map(fn ($k) => strtok($k, '.'), $kunci));

        return BmnBarang::where('satuan_kerja_kode', $satker)->whereIn('kode_barang', $kode)
            ->toBase()->select(['kode_barang', 'nup'])->cursor()
            ->map(fn ($b) => $b->kode_barang.'.'.BmnPresenter::nup($b->nup))
            ->intersect($kunci)
            ->unique()
            ->values()
            ->all();
    }

    private function kueriDasar(array $filter, BmnAkses $akses): Builder
    {
        return $akses->batasiSatker(BmnBarang::query())
            ->when($filter['kondisi'] ?? null, fn ($q, $kondisi) => $q->where('kondisi', $kondisi))
            ->when($filter['tipe'] ?? null, fn ($q, $tipe) => $q->where('jenis_bmn', $tipe))
            ->when($filter['kunci'] ?? null, fn ($q, $kunci) => BmnKelompokService::saringKunci($q, $filter['kelompok'] ?? 'orang', $kunci))
            ->when(trim((string) ($filter['search'] ?? '')), fn ($q, $cari) => self::cari($q, $cari));
    }

    public static function cari(Builder $query, string $cari): Builder
    {
        $pola = '%'.addcslashes($cari, '%_\\').'%';

        return $query->where(function (Builder $q) use ($pola) {
            foreach (self::KOLOM_CARI as $kolom) {
                $q->orWhere($kolom, 'like', $pola);
            }
            $q->orWhereRaw("CONCAT(kode_barang, '.', nup) LIKE ?", [$pola]);
        });
    }
}
