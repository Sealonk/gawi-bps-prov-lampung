<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBarang;
use App\Models\BmnPengajuan;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnNomor;
use App\Support\Bmn\BmnPresenter;
use App\Support\Bmn\BmnReferensi;
use App\Support\Bmn\BmnSla;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Str;

/** Antrean petugas serta keputusan setuju dan tolak. Alur perbaikan ada di `BmnPerbaikanService`. */
class BmnTindakLanjutService
{
    public function __construct(
        private readonly BmnTiketService $tiket,
        private readonly BmnRiwayatService $riwayat,
    ) {}

    /** @return array{data: LengthAwarePaginator, summary: array<string, int>} */
    public function daftar(array $filter, BmnAkses $akses): array
    {
        $lewat = BmnSla::idLewat($akses->satkerFilter);
        $dasar = BmnPengajuan::antrean($akses)
            ->when($filter['jenis'] ?? null, fn ($q, $jenis) => $q->where('jenis_pengajuan', $jenis))
            ->when($filter['hanya_lewat'] ?? false, fn ($q) => $q->whereIn('id', $lewat));
        BmnPengajuanService::cari($dasar, $filter['search'] ?? null);

        $jumlah = (clone $dasar)->toBase()->groupBy('posisi')->selectRaw('posisi, COUNT(*) AS total')->pluck('total', 'posisi');
        $posisi = $filter['posisi'] ?? 'semua';

        return [
            'data' => $dasar
                ->when($posisi !== 'semua', fn ($q) => $q->where('posisi', $posisi))
                ->denganRelasi()
                ->when($lewat->isNotEmpty(), fn ($q) => $q->orderByRaw(
                    'id IN ('.implode(',', array_fill(0, $lewat->count(), '?')).') DESC',
                    $lewat->all()
                ))
                ->orderByDesc('id')
                ->paginate($filter['per_page'] ?? 10)
                ->through(fn (BmnPengajuan $p) => BmnPresenter::pengajuan($p)),
            'summary' => ['semua' => (int) $jumlah->sum(), ...$jumlah->map(fn ($n) => (int) $n)->all()],
        ];
    }

    public function setujui(int $id, array $isi, BmnAkses $akses): BmnPengajuan
    {
        return $this->tiket->proses($id, [BmnReferensi::ADMIN_BMN], $akses, function (BmnPengajuan $tiket) use ($isi, $akses) {
            $tiket->fill(['disetujui_oleh' => Str::limit($akses->nama, 100, ''), 'disetujui_nip' => $akses->nip, 'disetujui_pada' => now()]);
            if (in_array($tiket->jenis_pengajuan, BmnReferensi::JENIS_BERBAST, true)) {
                $tiket->fill([
                    'bast_nomor' => BmnNomor::bast($tiket->satuan_kerja_kode, $isi['bast_nomor'] ?? null),
                    'bast_tanggal' => today(),
                ]);
                // Kondisi pada BAST tidak ikut berubah bila dokumennya dibuka lagi di kemudian hari
                foreach ($tiket->barangs as $barang) {
                    $tiket->barangs()->updateExistingPivot($barang->id, ['kondisi_serah' => $barang->pivot->kondisi_kembali ?? $barang->kondisi]);
                }
            }

            match ($tiket->jenis_pengajuan) {
                BmnReferensi::PEMINJAMAN => $this->pinjamkan($tiket, $akses),
                BmnReferensi::PENGEMBALIAN => $this->terimaKembali($tiket, $akses),
                BmnReferensi::PENYERAHAN => $this->serahkan($tiket, $akses),
                BmnReferensi::PENGADAAN => null,
                default => throw new BmnException('Perbaikan diproses lewat langkah perbaikan.'),
            };

            [$posisi, $catatan] = match ($tiket->jenis_pengajuan) {
                BmnReferensi::PEMINJAMAN => [BmnReferensi::DIPINJAM, 'Disetujui dan barang diserahkan.'],
                BmnReferensi::PENGEMBALIAN => [BmnReferensi::SELESAI, 'Barang diterima kembali.'],
                BmnReferensi::PENYERAHAN => [BmnReferensi::SELESAI, 'Disetujui dan diserahkan.'],
                default => [BmnReferensi::SELESAI, 'Usulan diterima untuk rencana pengadaan.'],
            };
            $this->tiket->pindahPosisi($tiket, $posisi, ($isi['catatan'] ?? null) ?: $catatan, $akses);
        });
    }

    public function tolak(int $id, string $alasan, BmnAkses $akses): BmnPengajuan
    {
        return $this->tiket->proses($id, [BmnReferensi::ADMIN_BMN], $akses, function (BmnPengajuan $tiket) use ($alasan, $akses) {
            $tiket->fill(['status' => 'ditolak', 'catatan_admin' => $alasan]);
            $barang = $tiket->barangs->first();
            // Kondisi yang berubah otomatis saat perbaikan diajukan dikembalikan ke semula
            if ($tiket->perbaikan() && $tiket->kondisi_awal === BmnReferensi::BAIK && $barang->kondisi === BmnReferensi::KENDALA) {
                $this->riwayat->ubahKondisi($barang, BmnReferensi::BAIK, $akses, [
                    'bmn_pengajuan_id' => $tiket->id,
                    'catatan' => "Pengajuan perbaikan ditolak ({$tiket->nomor_pengajuan}).",
                ]);
            }
            $this->tiket->pindahPosisi($tiket, BmnReferensi::SELESAI, "Ditolak: {$alasan}", $akses);
        });
    }

    private function pinjamkan(BmnPengajuan $tiket, BmnAkses $akses): void
    {
        $tiket->status = 'disetujui';
        foreach ($tiket->barangs as $barang) {
            $this->gantiPemegang($barang, $tiket, $akses, 'peminjaman', "Dipinjam ({$tiket->nomor_pengajuan}).", [
                'status_penggunaan' => Str::limit("Sedang Dipinjam ({$tiket->pemohon_nama}", 99, '').')',
                'nama_pengguna' => $tiket->pemohon_nama,
                'pegawai_nip_baru' => $tiket->pemohon_nip_baru,
            ]);
        }
    }

    private function terimaKembali(BmnPengajuan $tiket, BmnAkses $akses): void
    {
        foreach ($tiket->barangs as $barang) {
            $kondisi = $barang->pivot->kondisi_kembali;
            if (! in_array($kondisi, BmnReferensi::KONDISI_KEMBALI, true)) {
                throw new BmnException('Kondisi pengembalian tidak valid.');
            }
            $pemegang = ['pemegang_sebelum_nama' => $barang->nama_pengguna, 'pemegang_sebelum_nip' => $barang->pegawai_nip_baru];
            $barang->fill(['status_penggunaan' => BmnReferensi::TERSEDIA, 'nama_pengguna' => null, 'pegawai_nip_baru' => null]);
            $this->riwayat->ubahKondisi($barang, $kondisi, $akses, [
                'bmn_pengajuan_id' => $tiket->id,
                'jenis_aktivitas' => 'pengembalian',
                'catatan' => "Dikembalikan ({$tiket->nomor_pengajuan}).",
                ...$pemegang,
            ]);
            $this->tutupPinjaman($barang, $akses);
        }
    }

    /** Peminjaman selesai setelah semua barangnya kembali; sebagian boleh dikembalikan lebih dulu. */
    private function tutupPinjaman(BmnBarang $barang, BmnAkses $akses): void
    {
        $pinjaman = BmnPengajuan::where('jenis_pengajuan', BmnReferensi::PEMINJAMAN)
            ->where('posisi', BmnReferensi::DIPINJAM)
            ->whereHas('barangs', fn ($q) => $q->whereKey($barang->id)->whereNull('bmn_pengajuan_barangs.dikembalikan_pada'))
            ->lockForUpdate()->first();
        if (! $pinjaman) {
            return;
        }
        $pinjaman->barangs()->updateExistingPivot($barang->id, ['dikembalikan_pada' => now()]);
        if (! $pinjaman->barangs()->wherePivotNull('dikembalikan_pada')->exists()) {
            $this->tiket->pindahPosisi($pinjaman, BmnReferensi::SELESAI, 'Semua barang sudah dikembalikan.', $akses);
        }
    }

    private function serahkan(BmnPengajuan $tiket, BmnAkses $akses): void
    {
        $ruangan = $tiket->targetRuangan;
        foreach ($tiket->barangs as $barang) {
            $this->gantiPemegang($barang, $tiket, $akses, 'mutasi_pemegang', "Penyerahan permanen ({$tiket->nomor_pengajuan}).", [
                'status_penggunaan' => BmnReferensi::DIGUNAKAN,
                'nama_pengguna' => $tiket->target_pemegang_nama,
                'pegawai_nip_baru' => $tiket->target_pemegang_nip,
                ...($ruangan ? ['ruangan_id' => $ruangan->id, 'lokasi_ruangan' => $ruangan->label] : []),
            ]);
        }
    }

    private function gantiPemegang(BmnBarang $barang, BmnPengajuan $tiket, BmnAkses $akses, string $jenis, string $catatan, array $isi): void
    {
        $sebelum = ['pemegang_sebelum_nama' => $barang->nama_pengguna, 'pemegang_sebelum_nip' => $barang->pegawai_nip_baru];
        $barang->update([
            ...$isi,
            'bast_nomor' => $tiket->bast_nomor,
            'bast_tanggal' => $tiket->bast_tanggal,
            'updated_by' => $akses->user->email,
        ]);
        $this->riwayat->catat($barang, $akses, [
            'bmn_pengajuan_id' => $tiket->id,
            'jenis_aktivitas' => $jenis,
            ...$sebelum,
            'pemegang_sesudah_nama' => $barang->nama_pengguna,
            'pemegang_sesudah_nip' => $barang->pegawai_nip_baru,
            'catatan' => $catatan,
        ]);
    }
}
