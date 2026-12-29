<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnRekanan;
use App\Support\Bmn\BmnAkses;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

/** Master rekanan yang mengerjakan perbaikan. */
class BmnRekananService
{
    private const KOLOM = ['id', 'satuan_kerja_kode', 'nama', 'bidang', 'kontak', 'telepon', 'alamat', 'aktif'];

    /** @return array{data: LengthAwarePaginator, summary: array<string, int>} */
    public function daftar(array $filter, BmnAkses $akses): array
    {
        $dasar = $akses->batasiSatker(BmnRekanan::query())
            ->when($filter['search'] ?? null, fn ($q, $cari) => $q->where(fn ($w) => $w
                ->where('nama', 'like', "%{$cari}%")
                ->orWhere('bidang', 'like', "%{$cari}%")
                ->orWhere('kontak', 'like', "%{$cari}%")));

        $jumlah = (clone $dasar)->toBase()->selectRaw('COUNT(*) AS semua, COALESCE(SUM(aktif), 0) AS aktif')->first();

        return [
            'data' => $dasar->select(self::KOLOM)
                ->when(($filter['status'] ?? 'semua') !== 'semua', fn ($q) => $q->where('aktif', $filter['status'] === 'aktif'))
                ->orderBy('nama')
                ->paginate($filter['per_page'] ?? 10),
            'summary' => [
                'semua' => (int) $jumlah->semua,
                'aktif' => (int) $jumlah->aktif,
                'nonaktif' => (int) $jumlah->semua - (int) $jumlah->aktif,
            ],
        ];
    }

    public function simpan(?int $id, array $isi, BmnAkses $akses): array
    {
        $rekanan = $id ? $this->cari($id, $akses) : new BmnRekanan([
            'satuan_kerja_kode' => $akses->satkerTulis($isi['satuan_kerja_kode'] ?? null),
            'created_by' => $akses->user->email,
        ]);
        unset($isi['satuan_kerja_kode']);

        $kembar = BmnRekanan::where('satuan_kerja_kode', $rekanan->satuan_kerja_kode)
            ->where('nama', $isi['nama'])
            ->when($rekanan->exists, fn ($q) => $q->whereKeyNot($rekanan->id))
            ->exists();
        if ($kembar) {
            throw BmnException::field('nama', 'Nama rekanan sudah terdaftar.');
        }

        $rekanan->fill([...$isi, 'updated_by' => $akses->user->email])->save();

        return $rekanan->only(self::KOLOM);
    }

    public function hapus(int $id, BmnAkses $akses): void
    {
        $rekanan = $this->cari($id, $akses);
        if ($rekanan->penugasans()->exists()) {
            throw new BmnException('Rekanan pernah menangani perbaikan, jadi tidak dapat dihapus. Nonaktifkan saja.');
        }
        $rekanan->delete();
    }

    private function cari(int $id, BmnAkses $akses): BmnRekanan
    {
        $rekanan = BmnRekanan::find($id) ?? throw BmnException::tidakDitemukan('Rekanan');
        $akses->pastikanSatker($rekanan->satuan_kerja_kode, 'Rekanan');

        return $rekanan;
    }
}
