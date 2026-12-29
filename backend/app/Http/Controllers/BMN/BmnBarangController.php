<?php

namespace App\Http\Controllers\BMN;

use App\Exports\BmnBarangExport;
use App\Http\Requests\BMN\CekNupRequest;
use App\Http\Requests\BMN\FilterBmnRequest;
use App\Http\Requests\BMN\SimpanBarangRequest;
use App\Http\Requests\BMN\TambahBarangRequest;
use App\Http\Requests\BMN\UpdateKondisiRequest;
use App\Services\BMN\BmnBarangService;
use App\Services\BMN\BmnKelompokService;
use App\Services\BMN\BmnKondisiService;
use App\Services\BMN\BmnMasterBarangService;
use App\Support\Bmn\BmnPresenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/** Data barang: monitoring untuk semua pegawai, data master khusus Admin BMN. */
class BmnBarangController extends BmnController
{
    public function __construct(
        private readonly BmnBarangService $barang,
        private readonly BmnMasterBarangService $master,
    ) {}

    public function index(FilterBmnRequest $request): JsonResponse
    {
        return $this->daftar($this->barang->daftar($request->validated(), $request->akses()));
    }

    public function kelompok(FilterBmnRequest $request, BmnKelompokService $kelompok, string $jenis): JsonResponse
    {
        return $this->daftar($kelompok->daftar($jenis, $request->validated(), $request->akses()));
    }

    public function summary(Request $request): JsonResponse
    {
        return $this->sukses($this->barang->ringkasan($this->akses($request)));
    }

    public function tipe(Request $request): JsonResponse
    {
        return $this->sukses($this->barang->tipe($this->akses($request)));
    }

    public function show(Request $request, int $id): JsonResponse
    {
        return $this->sukses($this->barang->detail($id, $this->akses($request)));
    }

    /** Beberapa barang sekaligus, untuk formulir pengajuan yang dibuka dari hasil scan. */
    public function terpilih(Request $request): JsonResponse
    {
        $ids = array_slice(array_map('intval', (array) $request->query('ids', [])), 0, 100);

        return $this->sukses($this->barang->menurutId($ids, $this->akses($request)));
    }

    public function scan(Request $request): JsonResponse
    {
        $kode = mb_substr(trim((string) $request->string('kode')), 0, 500);

        return $this->sukses($this->barang->scan($kode, $this->akses($request)));
    }

    public function nupBerikutnya(CekNupRequest $request): JsonResponse
    {
        $satker = $request->akses()->satkerTulis($request->validated('satuan_kerja_kode'));

        return $this->sukses(['nup' => $this->barang->nupBerikutnya($request->validated('kode_barang'), $satker)]);
    }

    public function cekNup(CekNupRequest $request): JsonResponse
    {
        $satker = $request->akses()->satkerTulis($request->validated('satuan_kerja_kode'));

        return $this->sukses($this->barang->sudahTerdaftar($request->validated('kunci'), $satker));
    }

    /** Satu barang, bulk, import, dan usulan pengadaan memakai jalur yang sama. */
    public function store(TambahBarangRequest $request): JsonResponse
    {
        $isi = $request->validated();
        $jumlah = $this->master->tambah(
            $isi['barangs'],
            $isi['metode'] ?? 'manual',
            $isi['pengajuan_id'] ?? null,
            $isi['satuan_kerja_kode'] ?? null,
            $request->akses()
        );

        return $this->sukses(['jumlah' => $jumlah], "{$jumlah} barang berhasil ditambahkan.", status: 201);
    }

    public function update(SimpanBarangRequest $request, int $id): JsonResponse
    {
        $barang = $this->master->ubah($id, $request->validated(), $request->akses());

        return $this->sukses(BmnPresenter::barangRingkas($barang), 'Data barang berhasil diperbarui.');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->master->hapus($id, $this->aksesAdmin($request));

        return $this->sukses(message: 'Barang berhasil dihapus dari data master.');
    }

    public function kondisi(Request $request, BmnKondisiService $kondisi): JsonResponse
    {
        $akses = $this->aksesAdmin($request);

        return $this->sukses($kondisi->sekarang($akses->satkerTulis($request->query('satuan_kerja_kode'))));
    }

    public function updateKondisi(UpdateKondisiRequest $request, BmnKondisiService $kondisi): JsonResponse
    {
        $jumlah = $kondisi->terapkan($request->validated('perubahan'), $request->akses());

        return $this->sukses(['jumlah' => $jumlah], "Kondisi {$jumlah} barang berhasil diperbarui.");
    }

    public function export(FilterBmnRequest $request): BinaryFileResponse
    {
        $request->akses()->wajibAdminBmn();

        return Excel::download(
            new BmnBarangExport($this->barang->kueri($request->validated(), $request->akses())),
            'master-barang-bmn-'.now()->format('Y-m-d').'.xlsx'
        );
    }
}
