<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBarang;
use App\Models\BmnPengajuan;
use App\Models\BmnSkPenghapusan;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnPresenter;
use Illuminate\Support\Facades\DB;

/** Penyamaan kondisi barang dengan file dari SAKTI. */
class BmnKondisiService
{
    public function __construct(private readonly BmnRiwayatService $riwayat) {}

    /** Data ringkas semua barang satu satker untuk dibandingkan dengan file import. */
    public function sekarang(string $satker): array
    {
        $adaTiket = DB::table('bmn_pengajuan_barangs')
            ->whereNull('dikembalikan_pada')
            ->whereIn('bmn_pengajuan_id', BmnPengajuan::berjalan()->where('satuan_kerja_kode', $satker)->select('id'))
            ->pluck('bmn_barang_id')->flip();
        $draftSk = DB::table('bmn_sk_penghapusan_barangs')
            ->whereIn('sk_penghapusan_id', BmnSkPenghapusan::where('status', BmnSkPenghapusan::DRAF)->select('id'))
            ->pluck('bmn_barang_id')->flip();

        return BmnBarang::where('satuan_kerja_kode', $satker)
            ->toBase()->select(['id', 'kode_barang', 'nup', 'nama_barang', 'kondisi', 'terkunci'])
            ->orderBy('kode_barang')->orderByRaw('CAST(nup AS UNSIGNED)')
            ->cursor()
            ->map(fn ($b) => [
                'id' => $b->id,
                'kunci' => $b->kode_barang.'.'.BmnPresenter::nup($b->nup),
                'nama_barang' => $b->nama_barang,
                'kondisi' => $b->kondisi,
                'terkunci' => (bool) $b->terkunci,
                'ada_tiket' => $adaTiket->has($b->id),
                'draft_sk' => $draftSk->has($b->id),
            ])->values()->all();
    }

    /**
     * Hanya kolom kondisi yang berubah; pemegang dan lokasi tetap. Bila satu barang gagal,
     * tidak ada yang tersimpan.
     *
     * @param  array<int, array{id: int, kondisi: string}>  $perubahan
     */
    public function terapkan(array $perubahan, BmnAkses $akses): int
    {
        return DB::transaction(function () use ($perubahan, $akses) {
            $barangs = $akses->batasiSatker(BmnBarang::query())->with('skDraft')
                ->whereIn('id', array_column($perubahan, 'id'))->orderBy('id')->lockForUpdate()->get()->keyBy('id');

            foreach ($perubahan as ['id' => $id, 'kondisi' => $kondisi]) {
                $barang = $barangs->get($id) ?? throw BmnException::tidakDitemukan('Barang');
                if ($barang->terkunci) {
                    throw new BmnException("{$barang->sebutan} sudah dihapuskan dan terkunci.");
                }
                $this->riwayat->gantiKondisiAdmin($barang, $kondisi, $akses, [
                    'metode_pencatatan' => 'import',
                    'catatan' => 'Kondisi disinkronkan dari file Excel.',
                ]);
            }

            return count($perubahan);
        }, 3);
    }
}
