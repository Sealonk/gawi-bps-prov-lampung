<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBarang;
use App\Models\BmnPerpindahan;
use App\Models\BmnRuangan;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnPresenter;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

/** Master ruangan: dasar pilihan lokasi, DBR, dan QR pintu. */
class BmnRuanganService
{
    /** @return array{data: LengthAwarePaginator, summary: array<string, int>} */
    public function daftar(array $filter, BmnAkses $akses): array
    {
        $dasar = $akses->batasiSatker(BmnRuangan::query())
            ->when($filter['search'] ?? null, fn ($q, $cari) => $q->where(fn ($w) => $w
                ->where('nama', 'like', "%{$cari}%")
                ->orWhere('kode', 'like', "%{$cari}%")
                ->orWhere('penanggung_jawab_nama', 'like', "%{$cari}%")));

        $jumlah = (clone $dasar)->toBase()->selectRaw('COUNT(*) AS semua, COALESCE(SUM(aktif), 0) AS aktif')->first();

        $data = $dasar
            ->when(($filter['status'] ?? 'semua') !== 'semua', fn ($q) => $q->where('aktif', $filter['status'] === 'aktif'))
            ->withCount(['barangs' => fn ($q) => $q->aktif()])
            ->orderBy('satuan_kerja_kode')->orderByRaw('lantai IS NULL')->orderBy('lantai')->orderBy('nama')
            ->paginate($filter['per_page'] ?? 10)
            ->through(fn (BmnRuangan $r) => [
                ...BmnPresenter::ruangan($r, $akses->adminBmn),
                'jumlah_barang' => $r->barangs_count,
            ]);

        return ['data' => $data, 'summary' => [
            'semua' => (int) $jumlah->semua,
            'aktif' => (int) $jumlah->aktif,
            'nonaktif' => (int) $jumlah->semua - (int) $jumlah->aktif,
        ]];
    }

    /** Pilihan ruangan aktif sebuah satker untuk form barang, penyerahan, dan perpindahan. */
    public function pilihan(string $satker): array
    {
        return BmnRuangan::where('satuan_kerja_kode', $satker)->where('aktif', true)
            ->orderByRaw('lantai IS NULL')->orderBy('lantai')->orderBy('nama')
            ->get()
            ->map(fn (BmnRuangan $r) => BmnPresenter::ruangan($r))
            ->all();
    }

    public function simpan(?int $id, array $isi, BmnAkses $akses): BmnRuangan
    {
        return DB::transaction(function () use ($id, $isi, $akses) {
            $ruangan = $id ? $this->cari($id, $akses) : new BmnRuangan([
                'satuan_kerja_kode' => $akses->satkerTulis($isi['satuan_kerja_kode'] ?? null),
                'created_by' => $akses->user->email,
            ]);
            // Satker tidak dapat dipindah karena barang di dalamnya ikut satker asal
            unset($isi['satuan_kerja_kode']);
            $this->pastikanUnik($ruangan, $isi);

            $ruangan->fill([...$isi, 'updated_by' => $akses->user->email])->save();
            $this->selaraskanBarang($ruangan);

            return $ruangan;
        });
    }

    public function hapus(int $id, BmnAkses $akses): void
    {
        $ruangan = $this->cari($id, $akses);
        $dipakai = BmnBarang::withTrashed()->where('ruangan_id', $id)->exists()
            || $ruangan->snapshots()->exists()
            || BmnPerpindahan::where('asal_ruangan_id', $id)->orWhere('tujuan_ruangan_id', $id)->exists();

        if ($dipakai) {
            throw new BmnException('Ruangan sudah pernah dipakai, jadi tidak dapat dihapus. Nonaktifkan saja.');
        }
        $ruangan->delete();
    }

    /** QR pintu lama langsung tidak berlaku, misalnya bila tautannya tersebar. */
    public function gantiToken(int $id, BmnAkses $akses): BmnRuangan
    {
        $ruangan = $this->cari($id, $akses);
        $ruangan->update(['token_publik' => BmnRuangan::tokenBaru(), 'updated_by' => $akses->user->email]);

        return $ruangan;
    }

    public function cari(int $id, BmnAkses $akses): BmnRuangan
    {
        $ruangan = BmnRuangan::find($id) ?? throw BmnException::tidakDitemukan('Ruangan');
        $akses->pastikanSatker($ruangan->satuan_kerja_kode, 'Ruangan');

        return $ruangan;
    }

    /** Ruangan tujuan yang masih aktif di satker barang. */
    public function cariUntukSatker(int $id, string $satker, string $field = 'ruangan_id'): BmnRuangan
    {
        return BmnRuangan::where('satuan_kerja_kode', $satker)->where('aktif', true)->find($id)
            ?? throw BmnException::field($field, 'Ruangan tidak ditemukan atau sudah nonaktif di satker ini.');
    }

    private function pastikanUnik(BmnRuangan $ruangan, array $isi): void
    {
        $lain = fn () => BmnRuangan::where('satuan_kerja_kode', $ruangan->satuan_kerja_kode)
            ->when($ruangan->exists, fn ($q) => $q->whereKeyNot($ruangan->id));

        if ($lain()->where('kode', $isi['kode'])->exists()) {
            throw BmnException::field('kode', 'Kode ruangan sudah dipakai di satker ini.');
        }
        // Nama lokasi pada import dan histori dicocokkan lewat nama dan lantai
        if ($lain()->where('nama', $isi['nama'])->where('lantai', $isi['lantai'] ?? null)->exists()) {
            throw BmnException::field('nama', 'Ruangan dengan nama dan lantai ini sudah ada.');
        }
    }

    /**
     * Nama lokasi pada barang mengikuti nama ruangan. Barang hasil import yang lokasinya
     * masih berupa teks ikut ditautkan bila namanya cocok.
     */
    private function selaraskanBarang(BmnRuangan $ruangan): void
    {
        $barang = fn () => BmnBarang::where('satuan_kerja_kode', $ruangan->satuan_kerja_kode);
        $barang()->whereNull('ruangan_id')->where('lokasi_ruangan', $ruangan->label)->toBase()->update(['ruangan_id' => $ruangan->id]);

        if ($ruangan->wasChanged(['nama', 'lantai'])) {
            $barang()->where('ruangan_id', $ruangan->id)->toBase()->update(['lokasi_ruangan' => $ruangan->label]);
        }
    }
}
