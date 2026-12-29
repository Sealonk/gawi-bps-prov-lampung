<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBarang;
use App\Models\BmnBerkas;
use App\Models\BmnSkPenghapusan;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnLarangan;
use App\Support\Bmn\BmnPresenter;
use App\Support\Bmn\BmnReferensi;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

/** SK penghapusan kolektif: satu SK dapat memuat banyak barang yang sudah diusulkan. */
class BmnSkPenghapusanService
{
    public function __construct(
        private readonly BmnBerkasService $berkas,
        private readonly BmnRiwayatService $riwayat,
    ) {}

    /** @return array{data: LengthAwarePaginator, summary: array<string, int>} */
    public function daftar(array $filter, BmnAkses $akses): array
    {
        $dasar = $akses->batasiSatker(BmnSkPenghapusan::query());
        $cari = trim((string) ($filter['search'] ?? ''));
        if ($cari !== '') {
            $pola = '%'.addcslashes($cari, '%_\\').'%';
            $dasar->where(fn ($q) => $q->where('nomor_sk', 'like', $pola)->orWhereHas('barangs', fn ($b) => $b->where('nama_barang', 'like', $pola)));
        }
        $jumlah = (clone $dasar)->toBase()->groupBy('status')->selectRaw('status, COUNT(*) AS total')->pluck('total', 'status');
        $status = $filter['status'] ?? 'semua';

        return [
            'data' => $dasar->when($status !== 'semua', fn ($q) => $q->where('status', $status))
                ->with(['barangs', 'dokumen'])->orderByDesc('id')
                ->paginate($filter['per_page'] ?? 10)
                ->through(fn (BmnSkPenghapusan $sk) => $this->bentuk($sk)),
            'summary' => [
                'semua' => (int) $jumlah->sum(),
                'draf' => (int) $jumlah->get('draf', 0),
                'selesai' => (int) $jumlah->get('selesai', 0),
            ],
        ];
    }

    /** Barang yang boleh masuk SK: sudah diusulkan dan belum ada di draft SK lain. */
    public function kandidat(?int $skId, BmnAkses $akses): array
    {
        return $akses->batasiSatker(BmnBarang::query())->aktif()
            ->whereNotNull('usulan_penghapusan_pada')
            ->where('kondisi', BmnReferensi::RUSAK_BERAT)
            ->denganKonteks()->orderBy('id')->get()
            ->filter(fn (BmnBarang $b) => $this->bolehMasuk($b, $skId))
            ->map(fn (BmnBarang $b) => BmnPresenter::barangRingkas($b))
            ->values()->all();
    }

    public function simpan(?int $id, array $isi, BmnAkses $akses): array
    {
        return DB::transaction(function () use ($id, $isi, $akses) {
            $sk = $id ? $this->kunci($id, $akses, 'SK sudah selesai dan tidak dapat diubah.') : new BmnSkPenghapusan([
                'status' => BmnSkPenghapusan::DRAF,
                'dibuat_oleh' => $akses->nama,
            ]);
            if (BmnSkPenghapusan::where('nomor_sk', $isi['nomor_sk'])->when($id, fn ($q) => $q->whereKeyNot($id))->exists()) {
                throw BmnException::field('nomor_sk', 'Nomor SK sudah dipakai.');
            }

            $barangs = $this->muatBarang($isi['barang_ids'], $akses);
            $ditolak = $barangs->first(fn (BmnBarang $b) => ! $this->bolehMasuk($b, $id));
            if ($ditolak) {
                throw BmnException::field('barang_ids', "{$ditolak->sebutan} belum diusulkan atau sudah ada di SK lain.");
            }

            $satker = $barangs->first()->satuan_kerja_kode;
            $dokumen = $this->berkas->lekatkan($isi['dokumen_id'] ?? null, BmnBerkas::SK, $akses, $satker, $sk->dokumen_berkas_id);
            $lama = $sk->dokumen_berkas_id;
            $sk->fill([
                'satuan_kerja_kode' => $satker,
                'nomor_sk' => $isi['nomor_sk'],
                'tanggal_sk' => $isi['tanggal_sk'],
                'dokumen_berkas_id' => $dokumen?->id,
            ])->save();
            $sk->barangs()->sync($barangs->pluck('id'));
            if ($lama && $lama !== $dokumen?->id) {
                $this->berkas->hapus([$lama]);
            }

            return $this->bentuk($sk->load(['barangs', 'dokumen']));
        }, 3);
    }

    /** Barang pada draft yang dihapus tetap berstatus Diusulkan. */
    public function hapus(int $id, BmnAkses $akses): void
    {
        DB::transaction(function () use ($id, $akses) {
            $sk = $this->kunci($id, $akses, 'Hanya draft yang dapat dihapus.');
            $dokumen = $sk->dokumen_berkas_id;
            $sk->delete();
            $this->berkas->hapus([$dokumen]);
        });
    }

    /** Menyelesaikan SK: semua barangnya terkunci. Bila satu barang gagal, tidak ada yang berubah. */
    public function selesaikan(int $id, BmnAkses $akses): array
    {
        return DB::transaction(function () use ($id, $akses) {
            $sk = $this->kunci($id, $akses, 'SK sudah selesai.');
            foreach ($this->muatBarang($sk->barangs()->pluck('bmn_barangs.id')->all(), $akses) as $barang) {
                if (! $this->bolehMasuk($barang, $sk->id)) {
                    throw new BmnException("{$barang->sebutan} tidak lagi memenuhi syarat penghapusan.");
                }
                $this->hapuskanBarang($barang, $sk, $akses);
            }
            $sk->update([
                'status' => BmnSkPenghapusan::SELESAI,
                'diselesaikan_oleh' => $akses->nama,
                'diselesaikan_pada' => now(),
            ]);

            return $this->bentuk($sk->load(['barangs', 'dokumen']));
        }, 3);
    }

    private function hapuskanBarang(BmnBarang $barang, BmnSkPenghapusan $sk, BmnAkses $akses): void
    {
        $sebelum = ['pemegang_sebelum_nama' => $barang->nama_pengguna, 'pemegang_sebelum_nip' => $barang->pegawai_nip_baru];
        $barang->update([
            'status_penggunaan' => BmnReferensi::DIHAPUSKAN,
            'nama_pengguna' => null,
            'pegawai_nip_baru' => null,
            'nomor_sk_penghapusan' => $sk->nomor_sk,
            'tanggal_penghapusan' => $sk->tanggal_sk,
            'terkunci' => true,
            'updated_by' => $akses->user->email,
        ]);
        $this->riwayat->catat($barang, $akses, [
            'jenis_aktivitas' => 'penghapusan',
            ...$sebelum,
            'catatan' => "Dihapuskan dengan SK nomor {$sk->nomor_sk}.",
        ]);
    }

    private function bolehMasuk(BmnBarang $barang, ?int $skId): bool
    {
        return $barang->usulan_penghapusan_pada !== null
            && BmnLarangan::alasan($barang, BmnReferensi::AKSI_PENGHAPUSAN) === null
            && $barang->skDraft->every(fn (BmnSkPenghapusan $sk) => $sk->id === $skId);
    }

    /** @return Collection<int, BmnBarang> */
    private function muatBarang(array $ids, BmnAkses $akses): Collection
    {
        $ids = array_unique($ids);
        $barangs = $akses->batasiSatker(BmnBarang::query())->denganKonteks()->whereIn('id', $ids)->orderBy('id')->lockForUpdate()->get();
        if ($barangs->isEmpty() || $barangs->count() < count($ids)) {
            throw BmnException::tidakDitemukan('Barang');
        }
        if ($barangs->unique('satuan_kerja_kode')->count() > 1) {
            throw BmnException::field('barang_ids', 'Barang dalam satu SK harus berasal dari satker yang sama.');
        }

        return $barangs;
    }

    private function kunci(int $id, BmnAkses $akses, string $pesan): BmnSkPenghapusan
    {
        $sk = BmnSkPenghapusan::lockForUpdate()->find($id) ?? throw BmnException::tidakDitemukan('SK penghapusan');
        $akses->pastikanSatker($sk->satuan_kerja_kode, 'SK penghapusan');
        if ($sk->status !== BmnSkPenghapusan::DRAF) {
            throw new BmnException($pesan);
        }

        return $sk;
    }

    private function bentuk(BmnSkPenghapusan $sk): array
    {
        return [
            ...$sk->only(['id', 'satuan_kerja_kode', 'nomor_sk', 'status', 'dibuat_oleh', 'diselesaikan_oleh']),
            'tanggal_sk' => $sk->tanggal_sk->toDateString(),
            'diselesaikan_pada' => $sk->diselesaikan_pada?->toIso8601String(),
            'dokumen' => BmnPresenter::berkas($sk->dokumen),
            'barang_ids' => $sk->barangs->pluck('id'),
            'barangs' => $sk->barangs->map(fn (BmnBarang $b) => BmnPresenter::barangRingkas($b)),
        ];
    }
}
