<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBarang;
use App\Models\BmnPengajuan;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnPresenter;
use App\Support\Bmn\BmnReferensi;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

/** Pembacaan pengajuan: daftar milik pegawai, detail, draft, dan pinjaman aktif. */
class BmnPengajuanService
{
    /** Kelompok tab pada daftar pengajuan. */
    private const KELOMPOK_SQL = "CASE
        WHEN status = 'draf' THEN 'draf'
        WHEN status = 'ditolak' THEN 'ditolak'
        WHEN posisi IN ('dipinjam', 'selesai') THEN posisi
        ELSE 'proses' END";

    private const KELOMPOK = ['draf', 'proses', 'dipinjam', 'selesai', 'ditolak'];

    /** @return array{data: LengthAwarePaginator, summary: array<string, int>} */
    public function daftar(array $filter, BmnAkses $akses): array
    {
        // Antrean Admin TI ada di Tindak Lanjut, jadi di sini hanya pengajuannya sendiri
        $dasar = BmnPengajuan::query()
            ->when($akses->adminBmn, fn ($q) => $q->terlihatOleh($akses), fn ($q) => $q->milik($akses))
            ->when($filter['jenis'] ?? null, fn ($q, $jenis) => $q->where('jenis_pengajuan', $jenis));
        self::cari($dasar, $filter['search'] ?? null);

        $jumlah = (clone $dasar)->toBase()->selectRaw(self::KELOMPOK_SQL.' AS kelompok, COUNT(*) AS total')
            ->groupByRaw(self::KELOMPOK_SQL)->pluck('total', 'kelompok');
        $kelompok = $filter['kelompok'] ?? 'semua';

        return [
            'data' => $dasar
                ->when($kelompok !== 'semua', fn ($q) => $q->whereRaw('('.self::KELOMPOK_SQL.') = ?', [$kelompok]))
                ->denganRelasi()
                ->orderByDesc('id')
                ->paginate($filter['per_page'] ?? 10)
                ->through(fn (BmnPengajuan $p) => BmnPresenter::pengajuan($p)),
            'summary' => [
                'semua' => (int) $jumlah->sum(),
                ...collect(self::KELOMPOK)->mapWithKeys(fn ($k) => [$k => (int) $jumlah->get($k, 0)])->all(),
            ],
        ];
    }

    public static function cari(Builder $query, ?string $cari): Builder
    {
        $cari = trim((string) $cari);
        if ($cari === '') {
            return $query;
        }
        $pola = '%'.addcslashes($cari, '%_\\').'%';

        return $query->where(fn (Builder $q) => $q
            ->where('nomor_pengajuan', 'like', $pola)
            ->orWhere('nama_barang', 'like', $pola)
            ->orWhere('pemohon_nama', 'like', $pola)
            ->orWhereHas('rekanan', fn ($r) => $r->where('nama', 'like', $pola)));
    }

    public function detail(int $id, BmnAkses $akses): array
    {
        $pengajuan = BmnPengajuan::terlihatOleh($akses)->denganRelasi()->find($id)
            ?? throw BmnException::tidakDitemukan('Pengajuan');

        return BmnPresenter::pengajuan($pengajuan);
    }

    /** Draft hanya dapat dilanjutkan oleh pembuatnya. */
    public function draft(int $id, BmnAkses $akses): array
    {
        $draft = BmnPengajuan::milik($akses)->denganRelasi()->find($id) ?? throw BmnException::tidakDitemukan('Draft');
        if ($draft->status !== 'draf') {
            throw new BmnException('Pengajuan ini sudah dikirim.');
        }

        return BmnPresenter::pengajuan($draft);
    }

    /** Barang yang sedang dipinjam seorang pegawai dan belum dikembalikan. */
    public function pinjamanAktif(?string $nip, BmnAkses $akses): array
    {
        $nip = $akses->adminBmn && $nip ? $nip : $akses->nip;

        return self::pinjaman($akses->batasiSatker(BmnPengajuan::query()), $nip, $akses->user->id)
            ->with(['barangs' => fn ($q) => $q->wherePivotNull('dikembalikan_pada')])
            ->orderBy('id')->get()
            ->flatMap(fn (BmnPengajuan $p) => $p->barangs->map(fn (BmnBarang $b) => [
                ...BmnPresenter::barangRingkas($b),
                'nomor_pinjaman' => $p->nomor_pengajuan,
                'dipinjam_sejak' => ($p->disetujui_pada ?? $p->tanggal_mulai)?->toDateString(),
            ]))
            ->values()->all();
    }

    /** Peminjaman berjalan milik seorang pegawai; pemohon tanpa NIP dicocokkan lewat akun pembuatnya. */
    public static function pinjaman(Builder $query, ?string $nip, ?int $userId): Builder
    {
        $query->where('jenis_pengajuan', BmnReferensi::PEMINJAMAN)->where('posisi', BmnReferensi::DIPINJAM);

        return $nip
            ? $query->where('pemohon_nip_baru', $nip)
            : $query->whereNull('pemohon_nip_baru')->where('dibuat_oleh_id', $userId);
    }
}
