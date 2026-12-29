<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBarang;
use App\Models\BmnBerkas;
use App\Models\BmnDbrSnapshot;
use App\Models\BmnRuangan;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnPeriode;
use App\Support\Bmn\BmnPresenter;
use App\Support\Bmn\BmnReferensi;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Daftar Barang Ruangan (DBR) real-time dan snapshot per periode.
 *
 * Halaman publik (tanpa login) memakai metode yang sama dengan `$publik` true: nama pemegang,
 * pembuat snapshot, dan ID barang dibuang di sini agar tidak pernah ikut terkirim.
 */
class BmnDbrService
{
    private const KOLOM_BARIS = ['id', 'nama_barang', 'jenis_bmn', 'merk', 'tipe', 'kode_barang', 'nup', 'kondisi', 'nama_pengguna'];

    public function __construct(
        private readonly BmnRuanganService $ruangan,
        private readonly BmnBerkasService $berkas,
    ) {}

    public function untukPengguna(int $ruanganId, BmnAkses $akses): array
    {
        return $this->dbr($this->ruangan->cari($ruanganId, $akses), false, $akses->adminBmn);
    }

    public function untukPublik(string $token): array
    {
        return $this->dbr($this->ruanganPublik($token), true);
    }

    public function snapshotUntukPengguna(int $id, BmnAkses $akses): array
    {
        return $this->isiSnapshot($this->cariSnapshot($id, $akses), false);
    }

    public function snapshotUntukPublik(string $token, int $id): array
    {
        return $this->isiSnapshot($this->snapshotPublik($token, $id), true);
    }

    /** PDF bertanda tangan sebuah snapshot milik ruangan pemilik token. */
    public function pdfPublik(string $token, int $id): BmnBerkas
    {
        return $this->snapshotPublik($token, $id)->pdf ?? throw BmnException::tidakDitemukan('PDF');
    }

    /** Mengunci daftar barang ruangan saat ini untuk satu periode. */
    public function buatSnapshot(int $ruanganId, string $periode, BmnAkses $akses): array
    {
        return DB::transaction(function () use ($ruanganId, $periode, $akses) {
            $ruangan = $this->ruangan->cari($ruanganId, $akses);
            BmnRuangan::whereKey($ruangan->id)->lockForUpdate()->first();

            if (BmnPeriode::awal($periode) > now()->format('Y-m')) {
                throw BmnException::field('periode', BmnPeriode::label($periode).' belum dimulai.');
            }
            if ($ruangan->snapshots()->where('periode', $periode)->exists()) {
                throw BmnException::field('periode', 'Snapshot untuk periode ini sudah ada.');
            }
            $baris = $this->barisSekarang($ruangan);
            if ($baris->isEmpty()) {
                throw new BmnException('Ruangan ini belum memiliki barang.');
            }

            return $this->ringkas($ruangan->snapshots()->create([
                'periode' => $periode,
                'total' => $baris->count(),
                'barangs' => $baris->all(),
                'dibuat_oleh' => $akses->nama,
                'dibuat_pada' => now(),
            ]), false);
        }, 3);
    }

    /** Menyimpan (atau mengganti) PDF bertanda tangan. Tautan pada QR pintu tidak berubah. */
    public function simpanPdf(int $id, ?string $berkasId, BmnAkses $akses): array
    {
        return DB::transaction(function () use ($id, $berkasId, $akses) {
            $snapshot = $this->cariSnapshot($id, $akses);
            $lama = $snapshot->pdf_berkas_id;
            $pdf = $this->berkas->lekatkan($berkasId, BmnBerkas::DBR, $akses, $snapshot->ruangan->satuan_kerja_kode, $lama);
            if ($pdf?->id !== $lama) {
                $snapshot->update(['pdf_berkas_id' => $pdf?->id, 'pdf_diunggah_pada' => $pdf ? now() : null]);
                $this->berkas->hapus([$lama]);
            }

            return $this->ringkas($snapshot->load('pdf'), false);
        });
    }

    private function ruanganPublik(string $token): BmnRuangan
    {
        return BmnRuangan::where('token_publik', $token)->where('aktif', true)->first()
            ?? throw new BmnException('Ruangan tidak ditemukan.', [], 404);
    }

    private function snapshotPublik(string $token, int $id): BmnDbrSnapshot
    {
        return $this->ruanganPublik($token)->snapshots()->with(['ruangan', 'pdf'])->find($id)
            ?? throw BmnException::tidakDitemukan('Snapshot DBR');
    }

    private function cariSnapshot(int $id, BmnAkses $akses): BmnDbrSnapshot
    {
        $snapshot = BmnDbrSnapshot::with(['ruangan', 'pdf'])->find($id) ?? throw BmnException::tidakDitemukan('Snapshot DBR');
        $akses->pastikanSatker($snapshot->ruangan->satuan_kerja_kode, 'Snapshot DBR');

        return $snapshot;
    }

    private function dbr(BmnRuangan $ruangan, bool $publik, bool $denganToken = false): array
    {
        $snapshots = $ruangan->snapshots()
            ->select(['id', 'ruangan_id', 'periode', 'total', 'pdf_berkas_id', 'pdf_diunggah_pada', 'dibuat_oleh', 'dibuat_pada'])
            ->with('pdf')->get()
            ->sortByDesc(fn (BmnDbrSnapshot $s) => BmnPeriode::urutan($s->periode))
            ->map(fn (BmnDbrSnapshot $s) => $this->ringkas($s, $publik))
            ->values();

        return [
            'ruangan' => $this->bentukRuangan($ruangan, $publik, $denganToken),
            ...$this->susun($this->barisSekarang($ruangan), $publik),
            'snapshots' => $snapshots,
            'pdf_terbaru' => $snapshots->first(fn (array $s) => $s['pdf'] !== null),
        ];
    }

    /** Isi snapshot tidak berubah; keadaan sekarang hanya ditempelkan sebagai keterangan. */
    private function isiSnapshot(BmnDbrSnapshot $snapshot, bool $publik): array
    {
        $terkini = ! $publik || config('bmn.dbr_publik_info_terkini');
        $baris = collect($snapshot->barangs);

        return [
            ...$this->ringkas($snapshot, $publik),
            'ruangan' => $this->bentukRuangan($snapshot->ruangan, $publik),
            'info_terkini' => (bool) $terkini,
            ...$this->susun($terkini ? $this->tempelTerkini($baris, $snapshot->ruangan) : $baris, $publik),
        ];
    }

    private function bentukRuangan(BmnRuangan $ruangan, bool $publik, bool $denganToken = false): array
    {
        $lengkap = BmnPresenter::ruangan($ruangan, $denganToken);

        return $publik ? array_intersect_key($lengkap, array_flip(['kode', 'nama', 'lantai', 'label', 'penanggung_jawab_nama'])) : $lengkap;
    }

    /** @return Collection<int, array<string, mixed>> */
    private function barisSekarang(BmnRuangan $ruangan): Collection
    {
        return BmnBarang::where('ruangan_id', $ruangan->id)->aktif()->toBase()->get(self::KOLOM_BARIS)
            ->map(fn ($b) => [...(array) $b, 'nup' => BmnPresenter::nup($b->nup)]);
    }

    private function susun(Collection $baris, bool $publik): array
    {
        $urut = $baris->sortBy([['jenis_bmn', 'asc'], ['nup', 'asc'], ['id', 'asc']])->values();
        $rekap = $urut->countBy('jenis_bmn')->map(fn ($total, $tipe) => ['tipe' => $tipe, 'total' => $total])
            ->sortBy([['total', 'desc'], ['tipe', 'asc']])->values();

        return [
            'barangs' => $publik
                ? $urut->map(fn (array $b, int $i) => [...collect($b)->except(['nama_pengguna'])->all(), 'id' => $i + 1])
                : $urut,
            'rekap' => $rekap,
        ];
    }

    private function ringkas(BmnDbrSnapshot $s, bool $publik): array
    {
        $pdf = $s->pdf ? [
            ...($publik ? ['nama' => $s->pdf->nama, 'ukuran' => $s->pdf->ukuran, 'tipe' => $s->pdf->tipe] : $s->pdf->ringkas()),
            'diunggah_pada' => $s->pdf_diunggah_pada?->toIso8601String(),
        ] : null;

        return [
            'id' => $s->id,
            'periode' => $s->periode,
            'total' => $s->total,
            'dibuat_pada' => $s->dibuat_pada->toIso8601String(),
            'pdf' => $pdf,
            ...($publik ? [] : ['ruangan_id' => $s->ruangan_id, 'dibuat_oleh' => $s->dibuat_oleh]),
        ];
    }

    private function tempelTerkini(Collection $baris, BmnRuangan $ruangan): Collection
    {
        $sekarang = BmnBarang::whereIn('id', $baris->pluck('id'))
            ->select(['id', 'kondisi', 'terkunci', 'ruangan_id', 'lokasi_ruangan'])
            ->with(['tiketAktif:bmn_pengajuans.id,posisi', 'ruangan:id,nama,lantai'])
            ->get()->keyBy('id');

        return $baris->map(function (array $b) use ($sekarang, $ruangan) {
            $barang = $sekarang->get($b['id']);

            return [...$b, 'terkini' => $barang ? [
                'kondisi' => $barang->kondisi,
                'kondisi_berubah' => $barang->kondisi !== $b['kondisi'],
                'keberadaan' => $this->keberadaan($barang, $ruangan),
            ] : null];
        });
    }

    /** Keberadaan barang sekarang dibanding ruangan snapshot. Nama peminjam sengaja tidak disertakan. */
    private function keberadaan(BmnBarang $barang, BmnRuangan $ruangan): array
    {
        $posisi = $barang->tiketAktif->first()?->posisi;

        return match (true) {
            $barang->terkunci => ['jenis' => 'dihapuskan', 'teks' => 'Sudah dihapuskan'],
            $posisi === BmnReferensi::DIPINJAM => ['jenis' => 'dipinjam', 'teks' => 'Sedang dipinjam'],
            $posisi === BmnReferensi::REKANAN => ['jenis' => 'rekanan', 'teks' => 'Sedang di rekanan'],
            $barang->ruangan_id !== $ruangan->id => ['jenis' => 'berpindah', 'teks' => 'Berpindah ke '.($barang->ruangan?->label ?? $barang->lokasi_ruangan ?? 'lokasi belum diisi')],
            default => ['jenis' => 'di_ruangan', 'teks' => 'Di ruangan ini'],
        };
    }
}
