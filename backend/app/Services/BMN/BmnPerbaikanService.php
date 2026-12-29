<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBarang;
use App\Models\BmnBerkas;
use App\Models\BmnPengajuan;
use App\Models\BmnRekanan;
use App\Models\BmnRuangan;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnReferensi as Ref;
use Closure;

/** Alur perbaikan: rekomendasi Tim TI, rekanan, penundaan, penyelesaian, dan serah kembali. */
class BmnPerbaikanService
{
    public function __construct(
        private readonly BmnTiketService $tiket,
        private readonly BmnRiwayatService $riwayat,
        private readonly BmnBerkasService $berkas,
    ) {}

    /** Nama pengisi dan waktu ikut disimpan sebagai jejak audit. */
    public function isiRekomendasi(int $id, string $rekomendasi, BmnAkses $akses): BmnPengajuan
    {
        return $this->tiket->proses($id, [Ref::ADMIN_TI], $akses, function (BmnPengajuan $tiket) use ($rekomendasi, $akses) {
            $tiket->fill([
                'rekomendasi_tim_ti' => $rekomendasi,
                'rekomendasi_ti_oleh' => $akses->nama,
                'rekomendasi_ti_nip' => $akses->nip,
                'rekomendasi_ti_pada' => now(),
            ]);
            $this->tiket->pindahPosisi($tiket, Ref::ADMIN_BMN, "Rekomendasi diisi {$akses->nama} dan diteruskan ke Admin BMN.", $akses);
            $this->riwayat->catat($tiket->barangs->first(), $akses, [
                'bmn_pengajuan_id' => $tiket->id,
                'jenis_aktivitas' => 'rekomendasi_ti',
                'catatan' => "Rekomendasi Tim TI oleh {$akses->nama}: {$rekomendasi} Diteruskan ke Admin BMN ({$tiket->nomor_pengajuan}).",
            ]);
        });
    }

    /** Meneruskan ke rekanan pertama, atau melanjutkan tiket yang ditunda. */
    public function teruskan(int $id, int $rekananId, ?string $catatan, BmnAkses $akses): BmnPengajuan
    {
        return $this->aksi($id, [Ref::ADMIN_BMN, Ref::DITUNDA], $akses, function ($tiket, $barang) use ($rekananId, $catatan, $akses) {
            $rekanan = $this->mulaiRekanan($tiket, $barang, $rekananId, $akses);
            $this->tiket->pindahPosisi($tiket, Ref::REKANAN, trim("Diteruskan ke {$rekanan->nama}. {$catatan}"), $akses);
        });
    }

    public function gantiRekanan(int $id, int $rekananId, string $alasan, BmnAkses $akses): BmnPengajuan
    {
        return $this->aksi($id, [Ref::REKANAN], $akses, function ($tiket, $barang) use ($rekananId, $alasan, $akses) {
            if ($rekananId === $tiket->rekanan_id) {
                throw BmnException::field('rekanan_id', 'Pilih rekanan yang berbeda dari sebelumnya.');
            }
            $this->tutupRekanan($tiket, 'Tidak sanggup', $alasan);
            $rekanan = $this->mulaiRekanan($tiket, $barang, $rekananId, $akses);
            $this->tiket->pindahPosisi($tiket, Ref::REKANAN, "Pindah ke {$rekanan->nama}. Alasan: {$alasan}", $akses);
        });
    }

    /** Menunda karena dana, teknisi, rekanan, atau suku cadang. `$tutup` mengakhiri tiket tanpa menunggu. */
    public function tunda(int $id, string $alasan, bool $tutup, BmnAkses $akses): BmnPengajuan
    {
        $posisi = $tutup ? [Ref::REKANAN] : [Ref::ADMIN_BMN, Ref::REKANAN];

        return $this->aksi($id, $posisi, $akses, function ($tiket, $barang) use ($alasan, $tutup, $akses) {
            $this->tutupRekanan($tiket, 'Belum bisa diperbaiki', $alasan);
            $this->ubahKondisi($tiket, $barang, Ref::kondisiTanpaPerbaikan($tiket->kondisi_awal, Ref::TIDAK_BISA), "Belum bisa diperbaiki: {$alasan}", $akses);
            $tiket->catatan_admin = $alasan;
            if ($tutup) {
                $tiket->hasil = 'ditutup_belum_bisa';
                $barang->update(['status_penggunaan' => $this->riwayat->statusPemakaian($barang)]);
            }
            $this->tiket->pindahPosisi($tiket, $tutup ? Ref::SELESAI : Ref::DITUNDA, ($tutup ? 'Ditutup' : 'Ditunda').": {$alasan}", $akses);
        });
    }

    /**
     * Admin BMN menutup tiket sendiri tanpa rekanan. Barang tidak pergi ke mana pun, jadi tidak ada
     * langkah serah kembali. Kondisi akhir mengikuti pilihan `$hasil`, tidak otomatis Baik.
     */
    public function selesaikanLangsung(int $id, string $hasil, string $catatan, ?string $notaId, BmnAkses $akses): BmnPengajuan
    {
        return $this->aksi($id, [Ref::ADMIN_BMN, Ref::DITUNDA], $akses, function ($tiket, $barang) use ($hasil, $catatan, $notaId, $akses) {
            ['label' => $label, 'kondisi' => $kondisi] = Ref::PENYELESAIAN[$hasil];
            if ($kondisi !== Ref::BAIK) {
                $kondisi = Ref::kondisiTanpaPerbaikan($tiket->kondisi_awal, $kondisi);
            }
            $nota = $this->nota($tiket, $notaId, $akses);
            $this->ubahKondisi($tiket, $barang, $kondisi, "{$label}: {$catatan}", $akses, ['lampiran' => BmnRiwayatService::lampiran(['Nota perbaikan' => $nota])]);
            $tiket->fill(['hasil' => $hasil, 'catatan_admin' => $catatan, 'nota_berkas_id' => $nota?->id]);
            $barang->update(['status_penggunaan' => $this->riwayat->statusPemakaian($barang)]);
            $this->tiket->pindahPosisi($tiket, Ref::SELESAI, "{$label}: {$catatan}", $akses);
        });
    }

    /** Barang kembali ke Admin BMN dulu, belum ke pemegang. Nota tanpa nominal biaya. */
    public function selesaikan(int $id, ?string $catatan, ?string $notaId, BmnAkses $akses): BmnPengajuan
    {
        return $this->aksi($id, [Ref::REKANAN], $akses, function ($tiket, $barang) use ($catatan, $notaId, $akses) {
            $nota = $this->nota($tiket, $notaId, $akses);
            $this->tutupRekanan($tiket, 'Selesai');
            $tiket->fill(['hasil' => 'selesai', 'nota_berkas_id' => $nota?->id]);
            $this->catat($tiket, $barang, 'Perbaikan selesai, barang di Admin BMN', $akses, $nota);
            $this->tiket->pindahPosisi($tiket, Ref::SERAH_KEMBALI, $catatan ?: 'Perbaikan selesai, menunggu penyerahan kembali.', $akses);
        });
    }

    /** Menambahkan atau melepas nota yang menyusul selama barang belum diserahkan kembali. */
    public function simpanNota(int $id, ?string $notaId, BmnAkses $akses): BmnPengajuan
    {
        return $this->aksi($id, [Ref::SERAH_KEMBALI], $akses, function ($tiket, $barang) use ($notaId, $akses) {
            $lama = $tiket->nota_berkas_id;
            $nota = $this->nota($tiket, $notaId, $akses);
            $tiket->nota_berkas_id = $nota?->id;
            if ($nota && $nota->id !== $lama) {
                $this->catat($tiket, $barang, 'Nota perbaikan diunggah', $akses, $nota);
            }
        });
    }

    /** Menyerahkan kembali barang ke pemegangnya. Cukup tercatat di riwayat, tanpa BAST baru. */
    public function serahkanKembali(int $id, ?string $catatan, BmnAkses $akses): BmnPengajuan
    {
        return $this->aksi($id, [Ref::SERAH_KEMBALI], $akses, function ($tiket, $barang) use ($catatan, $akses) {
            $penerima = $barang->nama_pengguna;
            if (! $penerima) {
                $gudang = BmnRuangan::gudang($barang->satuan_kerja_kode);
                $barang->fill(['ruangan_id' => $gudang->id, 'lokasi_ruangan' => $gudang->label]);
            }
            $barang->fill(['status_penggunaan' => $penerima ? Ref::DIGUNAKAN : Ref::TERSEDIA]);
            $teks = trim(($penerima ? "Diserahkan kembali ke {$penerima}." : 'Disimpan di Gudang BMN.')." {$catatan}");
            $this->ubahKondisi($tiket, $barang, Ref::BAIK, $teks, $akses, ['jenis_aktivitas' => 'serah_kembali']);
            $this->tiket->pindahPosisi($tiket, Ref::SELESAI, $teks, $akses);
        });
    }

    /** Barang menjadi Rusak Berat, pindah ke Gudang BMN, dan muncul di Penampungan penghapusan. */
    public function tidakBisaDiperbaiki(int $id, string $alasan, BmnAkses $akses): BmnPengajuan
    {
        return $this->aksi($id, [Ref::ADMIN_BMN, Ref::REKANAN, Ref::DITUNDA], $akses, function ($tiket, $barang) use ($alasan, $akses) {
            $this->tutupRekanan($tiket, 'Tidak bisa diperbaiki', $alasan);
            $this->ubahKondisi($tiket, $barang, Ref::RUSAK_BERAT, "Tidak bisa diperbaiki: {$alasan}", $akses);
            $this->riwayat->pindahKeGudang($barang, "Ditarik ke Gudang BMN karena rusak berat ({$tiket->nomor_pengajuan}).", $akses, ['bmn_pengajuan_id' => $tiket->id]);
            $tiket->fill(['hasil' => 'tidak_bisa_diperbaiki', 'catatan_admin' => $alasan]);
            $this->tiket->pindahPosisi($tiket, Ref::SELESAI, "Tidak bisa diperbaiki: {$alasan}", $akses);
        });
    }

    /** Kerangka aksi perbaikan oleh Admin BMN. Pelaksana terakhir dicatat untuk rekap SPIP. */
    private function aksi(int $id, array $posisi, BmnAkses $akses, Closure $kerja): BmnPengajuan
    {
        return $this->tiket->proses($id, $posisi, $akses, function (BmnPengajuan $tiket) use ($akses, $kerja) {
            if (! $tiket->perbaikan()) {
                throw new BmnException('Aksi ini hanya untuk perbaikan.');
            }
            $tiket->eksekutor = $akses->nama;
            $kerja($tiket, $tiket->barangs->first());
        });
    }

    private function mulaiRekanan(BmnPengajuan $tiket, BmnBarang $barang, int $rekananId, BmnAkses $akses): BmnRekanan
    {
        $rekanan = BmnRekanan::where('satuan_kerja_kode', $tiket->satuan_kerja_kode)->where('aktif', true)->find($rekananId)
            ?? throw BmnException::field('rekanan_id', 'Rekanan tidak ditemukan atau sudah nonaktif.');

        $tiket->fill(['rekanan_id' => $rekanan->id, 'status' => 'disetujui']);
        $tiket->riwayatRekanan()->create(['rekanan_id' => $rekanan->id, 'nama' => $rekanan->nama, 'mulai' => now()]);
        $barang->update(['status_penggunaan' => Ref::PEMELIHARAAN_BERJALAN]);
        $this->catat($tiket, $barang, "Diteruskan ke {$rekanan->nama}", $akses);

        return $rekanan;
    }

    private function tutupRekanan(BmnPengajuan $tiket, string $hasil, ?string $alasan = null): void
    {
        $tiket->riwayatRekanan()->whereNull('selesai')->update(['selesai' => now(), 'hasil' => $hasil, 'alasan' => $alasan]);
    }

    private function nota(BmnPengajuan $tiket, ?string $notaId, BmnAkses $akses): ?BmnBerkas
    {
        return $this->berkas->lekatkan($notaId, BmnBerkas::NOTA_PERBAIKAN, $akses, $tiket->satuan_kerja_kode, $tiket->nota_berkas_id);
    }

    private function ubahKondisi(BmnPengajuan $tiket, BmnBarang $barang, string $kondisi, string $catatan, BmnAkses $akses, array $riwayat = []): void
    {
        $this->riwayat->ubahKondisi($barang, $kondisi, $akses, [
            'bmn_pengajuan_id' => $tiket->id,
            'jenis_aktivitas' => 'pemeliharaan',
            'catatan' => "{$catatan} ({$tiket->nomor_pengajuan})",
            ...$riwayat,
        ]);
    }

    private function catat(BmnPengajuan $tiket, BmnBarang $barang, string $catatan, BmnAkses $akses, ?BmnBerkas $nota = null): void
    {
        $this->riwayat->catat($barang, $akses, [
            'bmn_pengajuan_id' => $tiket->id,
            'jenis_aktivitas' => 'pemeliharaan',
            'catatan' => "{$catatan} ({$tiket->nomor_pengajuan}).",
            'lampiran' => BmnRiwayatService::lampiran(['Nota perbaikan' => $nota]),
        ]);
    }
}
