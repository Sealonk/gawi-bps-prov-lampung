<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBarang;
use App\Models\BmnPerpindahan;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnLarangan;
use App\Support\Bmn\BmnPresenter;
use App\Support\Bmn\BmnReferensi;
use Closure;
use Illuminate\Support\Facades\DB;

/** Laporan perpindahan permanen (lebih dari 1 bulan). Pemegang barang tidak berubah di sini. */
class BmnPerpindahanService
{
    private const MAKS_DAFTAR = 200;

    public function __construct(
        private readonly BmnRuanganService $ruangan,
        private readonly BmnRiwayatService $riwayat,
    ) {}

    /** Laporan yang menunggu keputusan Admin BMN, paling lama lebih dulu. */
    public function menunggu(BmnAkses $akses): array
    {
        return BmnPerpindahan::where('status', BmnPerpindahan::MENUNGGU)
            ->whereHas('barang', fn ($q) => $akses->batasiSatker($q))
            ->with('barang')
            ->orderBy('id')->limit(self::MAKS_DAFTAR)->get()
            ->map(fn (BmnPerpindahan $p) => [...BmnPresenter::perpindahan($p), 'barang' => BmnPresenter::barangRingkas($p->barang)])
            ->all();
    }

    /**
     * Laporan pegawai dan Admin TI menunggu persetujuan, jadi lokasi belum berubah.
     * Bila dicatat Admin BMN sendiri, lokasi langsung berubah.
     */
    public function laporkan(int $barangId, array $isi, BmnAkses $akses): BmnPerpindahan
    {
        return DB::transaction(function () use ($barangId, $isi, $akses) {
            $barang = $this->kunciBarang($barangId, $akses);
            if ($alasan = BmnLarangan::alasan($barang, BmnReferensi::AKSI_PERPINDAHAN)) {
                throw new BmnException($alasan);
            }
            $tujuan = $this->ruangan->cariUntukSatker($isi['ruangan_id'], $barang->satuan_kerja_kode);
            if ($tujuan->id === $barang->ruangan_id) {
                throw BmnException::field('ruangan_id', 'Ruangan tujuan sama dengan lokasi sekarang. Pilih ruangan yang berbeda.');
            }

            $laporan = BmnPerpindahan::create([
                'bmn_barang_id' => $barang->id,
                'asal_ruangan_id' => $barang->ruangan_id,
                'tujuan_ruangan_id' => $tujuan->id,
                'asal' => $barang->lokasi_ruangan,
                'tujuan' => $tujuan->label,
                'catatan' => $isi['catatan'] ?? null,
                'metode' => $isi['metode'] ?? 'manual',
                'status' => BmnPerpindahan::MENUNGGU,
                'pelapor_nama' => $akses->nama,
                'pelapor_nip' => $akses->nip,
                'pelapor_id' => $akses->user->id,
                'dilaporkan_pada' => now(),
            ]);
            if ($akses->adminBmn) {
                $laporan->update($this->keputusan(BmnPerpindahan::DISETUJUI, $akses));
                $this->terapkan($barang, $laporan, $akses);
            }

            return $laporan;
        }, 3);
    }

    public function setujui(int $id, BmnAkses $akses): BmnPerpindahan
    {
        return $this->putuskan($id, BmnPerpindahan::DISETUJUI, $akses, function (BmnBarang $barang, BmnPerpindahan $laporan) use ($akses) {
            if ($alasan = BmnLarangan::alasan($barang, BmnReferensi::AKSI_PERPINDAHAN)) {
                throw new BmnException("{$alasan} Tolak laporan ini.");
            }
            $berubah = $barang->ruangan_id !== $laporan->asal_ruangan_id
                || ($barang->ruangan_id === null && $barang->lokasi_ruangan !== $laporan->asal);
            if ($berubah) {
                throw new BmnException('Lokasi barang sudah berubah sejak dilaporkan. Tolak laporan ini, lalu minta laporan baru.');
            }
            $this->terapkan($barang, $laporan, $akses);
        });
    }

    public function tolak(int $id, string $alasan, BmnAkses $akses): BmnPerpindahan
    {
        return $this->putuskan($id, BmnPerpindahan::DITOLAK, $akses, fn ($_, BmnPerpindahan $laporan) => $laporan->update(['alasan_tolak' => $alasan]));
    }

    private function putuskan(int $id, string $status, BmnAkses $akses, Closure $kerja): BmnPerpindahan
    {
        return DB::transaction(function () use ($id, $status, $akses, $kerja) {
            // Barang dikunci lebih dulu, sama seperti saat melapor, agar tidak saling menunggu
            $barangId = BmnPerpindahan::whereKey($id)->value('bmn_barang_id') ?? throw BmnException::tidakDitemukan('Laporan perpindahan');
            $this->kunciBarang($barangId, $akses);
            $laporan = BmnPerpindahan::lockForUpdate()->findOrFail($id);
            if ($laporan->status !== BmnPerpindahan::MENUNGGU) {
                throw new BmnException('Laporan ini sudah diputuskan.');
            }
            $laporan->update($this->keputusan($status, $akses));
            // Dimuat ulang supaya laporan ini tidak lagi terhitung menunggu
            $kerja($this->kunciBarang($barangId, $akses), $laporan);

            return $laporan;
        }, 3);
    }

    private function kunciBarang(int $id, BmnAkses $akses): BmnBarang
    {
        $barang = BmnBarang::denganKonteks()->lockForUpdate()->find($id) ?? throw BmnException::tidakDitemukan('Barang');
        $akses->pastikanSatker($barang->satuan_kerja_kode, 'Barang');

        return $barang;
    }

    private function keputusan(string $status, BmnAkses $akses): array
    {
        return ['status' => $status, 'diputuskan_oleh' => $akses->nama, 'diputuskan_pada' => now()];
    }

    private function terapkan(BmnBarang $barang, BmnPerpindahan $laporan, BmnAkses $akses): void
    {
        $tujuan = $this->ruangan->cariUntukSatker((int) $laporan->tujuan_ruangan_id, $barang->satuan_kerja_kode);
        $barang->update(['ruangan_id' => $tujuan->id, 'lokasi_ruangan' => $tujuan->label, 'updated_by' => $akses->user->email]);
        $this->riwayat->catat($barang, $akses, [
            'jenis_aktivitas' => 'perpindahan_lokasi',
            'metode_pencatatan' => $laporan->metode,
            'catatan' => trim('Pindah dari '.($laporan->asal ?? 'lokasi belum diisi')." ke {$tujuan->label}, dilaporkan {$laporan->pelapor_nama}. {$laporan->catatan}"),
        ]);
    }
}
