<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBerkas;
use App\Models\BmnPengajuan;
use App\Services\UploaderStorageService;
use App\Support\Bmn\BmnAkses;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Foto dan dokumen BMN. Berkas diunggah lebih dulu, lalu dilekatkan saat form disimpan.
 */
class BmnBerkasService
{
    /** Berkas yang tidak pernah dilekatkan dibersihkan setelah sekian jam. */
    private const UMUR_SISA_JAM = 24;

    private const EKSTENSI = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'application/pdf' => 'pdf'];

    public function __construct(private readonly UploaderStorageService $uploader) {}

    public function simpan(UploadedFile $file, BmnAkses $akses): BmnBerkas
    {
        $this->bersihkanSisa($akses);

        // Tipe dibaca dari isi berkas, bukan dari nama atau header kiriman browser
        $tipe = (string) $file->getMimeType();
        $ukuran = (int) $file->getSize();
        $satker = $akses->satkerTulis();
        $path = $this->unggah($file, $satker, Str::uuid().'.'.self::EKSTENSI[$tipe]);

        return BmnBerkas::create([
            'path' => $path,
            'nama' => Str::limit(basename($file->getClientOriginalName()), 250, ''),
            'tipe' => $tipe,
            'ukuran' => $ukuran,
            'satuan_kerja_kode' => $satker,
            'diunggah_oleh_id' => $akses->user->id,
        ]);
    }

    /** Gangguan layanan penyimpanan dicatat di log; pengguna mendapat pesan yang dapat dipahami. */
    private function unggah(UploadedFile $file, string $satker, string $nama): string
    {
        try {
            return $this->uploader->upload($file, 'bmn/berkas', $satker, now()->year, $nama);
        } catch (ConnectionException|\RuntimeException $e) {
            report($e);
            throw new BmnException('Berkas gagal disimpan karena layanan penyimpanan sedang bermasalah. Coba lagi beberapa saat.', [], 502);
        }
    }

    /**
     * Melekatkan berkas yang baru diunggah ke sebuah data. Berkas yang sudah melekat di tempat
     * yang sama (`$lamaId`) dibiarkan; berkas milik orang lain atau milik data lain ditolak.
     */
    public function lekatkan(?string $id, string $konteks, BmnAkses $akses, string $satker, ?string $lamaId = null): ?BmnBerkas
    {
        if (! $id) {
            return null;
        }
        if ($id === $lamaId) {
            return BmnBerkas::find($id);
        }

        $berkas = BmnBerkas::whereNull('konteks')->where('diunggah_oleh_id', $akses->user->id)->lockForUpdate()->find($id);
        if (! $berkas) {
            throw new BmnException('Berkas tidak ditemukan atau sudah dipakai. Unggah ulang berkasnya.');
        }
        if (in_array($konteks, BmnBerkas::KHUSUS_GAMBAR, true) && ! str_starts_with($berkas->tipe, 'image/')) {
            throw new BmnException('Foto harus berformat JPG atau PNG.');
        }
        if ($konteks === BmnBerkas::DBR && $berkas->tipe !== 'application/pdf') {
            throw new BmnException('Dokumen DBR harus berformat PDF.');
        }
        $berkas->update(['konteks' => $konteks, 'satuan_kerja_kode' => $satker]);

        return $berkas;
    }

    /** Berkas yang boleh dibuka pengguna. Yang tidak boleh diperlakukan seperti tidak ada. */
    public function cari(string $id, BmnAkses $akses): BmnBerkas
    {
        $berkas = BmnBerkas::find($id);
        if (! $berkas || ! $this->bolehBaca($berkas, $akses)) {
            throw BmnException::tidakDitemukan('Berkas');
        }

        return $berkas;
    }

    public function tampilkan(BmnBerkas $berkas)
    {
        $nama = Str::ascii(str_replace(['"', '/', '\\'], '-', $berkas->nama));

        return $this->uploader->readResponse($berkas->path, $nama);
    }

    /**
     * Menghapus berkas yang tidak dirujuk data lain. Isi file baru dihapus setelah transaksi berhasil.
     *
     * @param  array<int, string|null>  $ids
     */
    public function hapus(array $ids): void
    {
        $berkas = BmnBerkas::whereIn('id', array_filter($ids))->get();
        BmnBerkas::whereIn('id', $berkas->pluck('id'))->delete();

        DB::afterCommit(fn () => $berkas->each(function (BmnBerkas $b) {
            if (! $this->uploader->delete($b->path)) {
                Log::warning('Isi berkas BMN gagal dihapus dari penyimpanan', ['berkas_id' => $b->id]);
            }
        }));
    }

    private function bolehBaca(BmnBerkas $berkas, BmnAkses $akses): bool
    {
        if ($berkas->diunggah_oleh_id === $akses->user->id) {
            return true;
        }
        if ($berkas->konteks === null || ! $akses->bolehSatker($berkas->satuan_kerja_kode)) {
            return false;
        }

        return $akses->adminBmn
            || in_array($berkas->konteks, BmnBerkas::TERBUKA_SATKER, true)
            || ($berkas->konteks === BmnBerkas::LAMPIRAN && $this->lampiranMilik($berkas, $akses));
    }

    /** Lampiran boleh dibuka pemohonnya, dan Admin TI bila pengajuannya perbaikan barang TIK. */
    private function lampiranMilik(BmnBerkas $berkas, BmnAkses $akses): bool
    {
        return BmnPengajuan::where('lampiran_berkas_id', $berkas->id)->terlihatOleh($akses)->exists();
    }

    private function bersihkanSisa(BmnAkses $akses): void
    {
        $sisa = BmnBerkas::whereNull('konteks')
            ->where('diunggah_oleh_id', $akses->user->id)
            ->where('created_at', '<', now()->subHours(self::UMUR_SISA_JAM))
            ->limit(20)
            ->pluck('id');

        if ($sisa->isNotEmpty()) {
            $this->hapus($sisa->all());
        }
    }
}
