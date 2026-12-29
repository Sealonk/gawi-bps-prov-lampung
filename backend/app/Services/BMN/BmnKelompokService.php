<?php

namespace App\Services\BMN;

use App\Models\BmnBarang;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnReferensi;
use App\Support\Bmn\BmnSla;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Monitoring per orang atau per ruangan. Penghitungan dilakukan di database;
 * isi setiap kelompok dimuat terpisah lewat daftar barang dengan `kelompok` dan `kunci`.
 */
class BmnKelompokService
{
    /** Kunci kelompok barang yang belum punya pemegang atau lokasi. */
    private const KOSONG = '-';

    private const KUNCI = [
        'orang' => "COALESCE(CONCAT('nip:', pegawai_nip_baru), CONCAT('nama:', nama_pengguna), '-')",
        'ruangan' => "COALESCE(CONCAT('id:', ruangan_id), CONCAT('teks:', lokasi_ruangan), '-')",
    ];

    private const NAMA = [
        'orang' => ['kolom' => 'nama_pengguna', 'kosong' => 'Belum Ditetapkan'],
        'ruangan' => ['kolom' => 'lokasi_ruangan', 'kosong' => 'Lokasi belum diisi'],
    ];

    public function __construct(private readonly BmnBarangService $barang) {}

    /** @return array{data: LengthAwarePaginator, summary: array<string, int>} */
    public function daftar(string $kelompok, array $filter, BmnAkses $akses): array
    {
        $kunci = self::KUNCI[$kelompok];
        ['kolom' => $kolomNama, 'kosong' => $namaKosong] = self::NAMA[$kelompok];
        $kueri = fn () => $this->barang->kueri($filter, $akses);

        $hitungKondisi = implode(', ', array_map(fn ($i) => "SUM(kondisi = ?) AS k{$i}", array_keys(BmnReferensi::KONDISI)));
        $paginator = $kueri()->toBase()
            ->selectRaw("{$kunci} AS kunci, MAX({$kolomNama}) AS nama, MAX(ruangan_id) AS ruangan_id, COUNT(*) AS total, {$hitungKondisi}", BmnReferensi::KONDISI)
            ->groupByRaw($kunci)
            ->orderByRaw("MAX({$kolomNama}) IS NULL, MAX({$kolomNama})")
            ->paginate($filter['per_page'] ?? 10);

        $lewat = $this->kunciLewat($kunci, $akses);
        $paginator->through(fn ($g) => [
            'kunci' => $g->kunci,
            'nama' => $g->nama ?: $namaKosong,
            'ruangan_id' => $kelompok === 'ruangan' && $g->ruangan_id ? (int) $g->ruangan_id : null,
            'total' => (int) $g->total,
            'per_kondisi' => array_map(
                fn ($i, $kondisi) => ['kondisi' => $kondisi, 'jumlah' => (int) $g->{"k{$i}"}],
                array_keys(BmnReferensi::KONDISI),
                BmnReferensi::KONDISI
            ),
            'lewat_sla' => isset($lewat[$g->kunci]),
        ]);

        return ['data' => $paginator, 'summary' => $this->barang->jumlahPill($filter, $akses)];
    }

    /** Membatasi daftar barang ke satu kelompok. */
    public static function saringKunci(Builder $query, string $kelompok, string $kunci): Builder
    {
        [$kolomId, $kolomTeks] = $kelompok === 'ruangan' ? ['ruangan_id', 'lokasi_ruangan'] : ['pegawai_nip_baru', 'nama_pengguna'];
        if ($kunci === self::KOSONG) {
            return $query->whereNull($kolomId)->whereNull($kolomTeks);
        }
        [$jenis, $nilai] = array_pad(explode(':', $kunci, 2), 2, '');

        return in_array($jenis, ['nip', 'id'], true)
            ? $query->where($kolomId, $nilai)
            : $query->whereNull($kolomId)->where($kolomTeks, $nilai);
    }

    /** @return array<string, int> Kunci kelompok yang memiliki pengajuan lewat batas hari kerja */
    private function kunciLewat(string $kunci, BmnAkses $akses): array
    {
        $tiket = BmnSla::idLewat($akses->satkerFilter);
        if ($tiket->isEmpty()) {
            return [];
        }
        $barangIds = DB::table('bmn_pengajuan_barangs')->whereIn('bmn_pengajuan_id', $tiket)->pluck('bmn_barang_id');

        return BmnBarang::whereIn('id', $barangIds)->toBase()->distinct()->selectRaw("{$kunci} AS kunci")->pluck('kunci')->flip()->all();
    }
}
