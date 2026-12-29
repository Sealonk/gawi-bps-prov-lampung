<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnPengajuan;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnReferensi;
use Closure;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Kerangka semua aksi petugas pada sebuah pengajuan. */
class BmnTiketService
{
    /**
     * Mengunci tiket dan barangnya, memastikan posisinya belum berubah, lalu menjalankan `$kerja`.
     * Dengan kunci ini dua petugas tidak dapat memproses tiket yang sama.
     *
     * @param  array<int, string>  $posisi  Posisi yang diizinkan
     * @param  Closure(BmnPengajuan): void  $kerja
     */
    public function proses(int $id, array $posisi, BmnAkses $akses, Closure $kerja): BmnPengajuan
    {
        return DB::transaction(function () use ($id, $posisi, $akses, $kerja) {
            $tiket = BmnPengajuan::lockForUpdate()->find($id) ?? throw BmnException::tidakDitemukan('Pengajuan');
            $akses->pastikanSatker($tiket->satuan_kerja_kode, 'Pengajuan');
            if (! in_array($tiket->posisi, $posisi, true)) {
                throw new BmnException('Posisi pengajuan sudah berubah. Muat ulang halaman.');
            }

            $tiket->setRelation('barangs', $tiket->barangs()->with(['ruangan', 'skDraft'])->lockForUpdate()->get());
            $tiket->updated_by = $akses->user->email;
            $kerja($tiket);
            $tiket->save();

            return $tiket;
        }, 3);
    }

    /** Mencatat perpindahan posisi beserta waktunya, sebagai dasar hitungan hari kerja. */
    public function pindahPosisi(BmnPengajuan $tiket, string $posisi, string $catatan, BmnAkses $akses, ?string $oleh = null): void
    {
        $tiket->posisi = $posisi;
        if ($posisi === BmnReferensi::SELESAI) {
            $tiket->selesai_pada = now();
            $tiket->status = $tiket->status === 'ditolak' ? 'ditolak' : 'selesai';
        }
        $tiket->save();
        $tiket->logs()->create([
            'posisi' => $posisi,
            'pada' => now(),
            'oleh' => Str::limit($oleh ?? $akses->nama, 150, ''),
            'oleh_id' => $akses->user->id,
            'catatan' => $catatan,
        ]);
    }
}
