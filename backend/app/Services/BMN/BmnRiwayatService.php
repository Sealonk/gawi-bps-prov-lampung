<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBarang;
use App\Models\BmnBarangRiwayat;
use App\Models\BmnBerkas;
use App\Models\BmnRuangan;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnReferensi;
use Illuminate\Support\Str;

/**
 * Satu-satunya jalan mengubah kondisi, pemegang, dan lokasi barang,
 * supaya setiap perubahan selalu tercatat di histori.
 */
class BmnRiwayatService
{
    /** Menambah catatan histori. `$isi` menimpa nilai bawaan yang diambil dari keadaan barang sekarang. */
    public function catat(BmnBarang $barang, BmnAkses $akses, array $isi): BmnBarangRiwayat
    {
        return BmnBarangRiwayat::create([
            'bmn_barang_id' => $barang->id,
            'metode_pencatatan' => 'sistem',
            'lokasi_ruangan' => $barang->lokasi_ruangan,
            'status_penggunaan_sesudah' => $barang->status_penggunaan,
            'tanggal_pencatatan' => now(),
            'dicatat_oleh' => Str::limit($akses->nama, 100, ''),
            ...$isi,
        ]);
    }

    public function ubahKondisi(BmnBarang $barang, string $kondisi, BmnAkses $akses, array $riwayat = []): void
    {
        $sebelum = $barang->kondisi;
        $barang->update(['kondisi' => $kondisi, 'updated_by' => $akses->user->email]);
        $this->catat($barang, $akses, [
            'jenis_aktivitas' => 'kondisi_berkala',
            'kondisi_sebelum' => $sebelum,
            'kondisi_sesudah' => $kondisi,
            ...$riwayat,
        ]);
    }

    /**
     * Perubahan kondisi langsung oleh Admin BMN (edit data master atau import).
     * Usulan penghapusan gugur bila barang tidak lagi Rusak Berat.
     */
    public function gantiKondisiAdmin(BmnBarang $barang, string $kondisi, BmnAkses $akses, array $riwayat): void
    {
        if ($kondisi !== BmnReferensi::RUSAK_BERAT) {
            if ($barang->skDraft->isNotEmpty()) {
                throw new BmnException("{$barang->sebutan} ada di draft SK penghapusan. Keluarkan dari SK dulu.");
            }
            $barang->fill(['usulan_penghapusan_oleh' => null, 'usulan_penghapusan_pada' => null]);
        }
        $this->ubahKondisi($barang, $kondisi, $akses, $riwayat);
    }

    /** Memindahkan pemegang ke Admin BMN yang memproses, dan lokasi ke gudang satker. */
    public function pindahKeGudang(BmnBarang $barang, string $catatan, BmnAkses $akses, array $riwayat = []): void
    {
        $sebelum = ['pemegang_sebelum_nama' => $barang->nama_pengguna, 'pemegang_sebelum_nip' => $barang->pegawai_nip_baru];
        $gudang = BmnRuangan::gudang($barang->satuan_kerja_kode);

        $barang->update([
            'nama_pengguna' => $akses->nama,
            'pegawai_nip_baru' => $akses->nip,
            'ruangan_id' => $gudang->id,
            'lokasi_ruangan' => $gudang->label,
            'status_penggunaan' => BmnReferensi::DISIMPAN,
            'updated_by' => $akses->user->email,
        ]);
        $this->catat($barang, $akses, [
            'jenis_aktivitas' => 'mutasi_pemegang',
            ...$sebelum,
            'pemegang_sesudah_nama' => $akses->nama,
            'pemegang_sesudah_nip' => $akses->nip,
            'catatan' => $catatan,
            ...$riwayat,
        ]);
    }

    /** Status pemakaian setelah sebuah proses selesai. */
    public function statusPemakaian(BmnBarang $barang): string
    {
        if ($barang->kondisi === BmnReferensi::RUSAK_BERAT && $barang->ruangan?->is_gudang) {
            return BmnReferensi::DISIMPAN;
        }

        return $barang->nama_pengguna ? BmnReferensi::DIGUNAKAN : BmnReferensi::TERSEDIA;
    }

    /**
     * Lampiran histori dari pasangan label dan berkas; berkas kosong dilewati.
     *
     * @param  array<string, BmnBerkas|null>  $isi
     */
    public static function lampiran(array $isi): ?array
    {
        $ada = array_filter($isi);

        return $ada ? array_map(
            fn (string $label, BmnBerkas $berkas) => ['label' => $label, 'berkas' => $berkas->ringkas()],
            array_keys($ada),
            $ada
        ) : null;
    }
}
