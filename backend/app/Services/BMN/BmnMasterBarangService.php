<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBarang;
use App\Models\BmnBarangRiwayat;
use App\Models\BmnBerkas;
use App\Models\BmnPengajuan;
use App\Models\BmnPerpindahan;
use App\Models\BmnRuangan;
use App\Models\Pegawai;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnReferensi;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Penambahan, perubahan, dan penghapusan data master barang oleh Admin BMN. */
class BmnMasterBarangService
{
    private const FIELD_UBAH = [
        'kategori', 'jenis_bmn', 'nama_barang', 'merk', 'tipe', 'tanggal_perolehan', 'nilai_perolehan', 'software', 'spesifikasi', 'nama_lain',
    ];

    private const UKURAN_POTONGAN = 200;

    public function __construct(
        private readonly BmnRiwayatService $riwayat,
        private readonly BmnBerkasService $berkas,
        private readonly BmnRuanganService $ruangan,
    ) {}

    /**
     * Menambah banyak barang sekaligus. Dipakai tambah satuan, bulk, import, dan usulan pengadaan.
     * Bila satu barang gagal, tidak ada yang tersimpan.
     *
     * @param  array<int, array<string, mixed>>  $daftar
     * @return int Jumlah barang yang ditambahkan
     */
    public function tambah(array $daftar, string $metode, ?int $pengajuanId, ?string $satker, BmnAkses $akses): int
    {
        return DB::transaction(function () use ($daftar, $metode, $pengajuanId, $satker, $akses) {
            $usulan = $pengajuanId ? $this->kunciUsulan($pengajuanId, $akses) : null;
            $satker = $usulan?->satuan_kerja_kode ?? $akses->satkerTulis($satker);
            $this->pastikanBelumTerdaftar($daftar, $satker);

            $rujukan = $this->muatRujukan($daftar, $satker, $akses);
            $umum = [
                'satuan_kerja_kode' => $satker,
                'asal_pengajuan_id' => $usulan?->id,
                'created_by' => $akses->user->email,
                'created_at' => now(),
                'updated_at' => now(),
            ];
            $catatan = $usulan ? "Barang didaftarkan dari usulan {$usulan->nomor_pengajuan}." : 'Barang didaftarkan ke data master.';

            foreach (array_chunk($daftar, self::UKURAN_POTONGAN) as $potongan) {
                $baris = array_map(fn ($isi) => [...$this->susunBaris($isi, $rujukan), ...$umum], $potongan);
                $this->simpanPotongan($baris, $rujukan['berkas'], $metode, $catatan, $akses);
            }

            return count($daftar);
        }, 3);
    }

    public function ubah(int $id, array $isi, BmnAkses $akses): BmnBarang
    {
        return DB::transaction(function () use ($id, $isi, $akses) {
            $barang = $this->kunci($id, $akses);
            if ($barang->terkunci) {
                throw new BmnException('Barang sudah dihapuskan dan terkunci.');
            }

            $satker = $barang->satuan_kerja_kode;
            $foto = $this->berkas->lekatkan($isi['foto_id'] ?? null, BmnBerkas::FOTO_BARANG, $akses, $satker, $barang->foto_berkas_id);
            $nota = $this->berkas->lekatkan($isi['nota_pembelian_id'] ?? null, BmnBerkas::NOTA_PEMBELIAN, $akses, $satker, $barang->nota_berkas_id);
            $riwayat = [
                'metode_pencatatan' => 'manual',
                'catatan' => 'Data master barang diperbarui.',
                'lampiran' => BmnRiwayatService::lampiran([
                    'Foto barang' => $foto?->id !== $barang->foto_berkas_id ? $foto : null,
                    'Nota pembelian' => $nota?->id !== $barang->nota_berkas_id ? $nota : null,
                ]),
            ];

            $barang->fill([
                ...array_intersect_key($isi, array_flip(self::FIELD_UBAH)),
                ...$this->lokasiBaru($barang, $isi['ruangan_id'] ?? null),
                'foto_berkas_id' => $foto?->id,
                'nota_berkas_id' => $nota?->id,
                'updated_by' => $akses->user->email,
            ])->save();

            if ($isi['kondisi'] !== $barang->kondisi) {
                $this->riwayat->gantiKondisiAdmin($barang, $isi['kondisi'], $akses, $riwayat);
            } else {
                $this->riwayat->catat($barang, $akses, ['jenis_aktivitas' => 'data_master', ...$riwayat]);
            }

            return $barang;
        }, 3);
    }

    /** Hanya untuk barang salah input. Barang yang sudah punya proses dihapuskan lewat SK. */
    public function hapus(int $id, BmnAkses $akses): void
    {
        DB::transaction(function () use ($id, $akses) {
            $barang = $this->kunci($id, $akses);
            $berjejak = $barang->terkunci
                || $barang->pengajuans()->exists()
                || BmnPerpindahan::where('bmn_barang_id', $id)->exists()
                || DB::table('bmn_sk_penghapusan_barangs')->where('bmn_barang_id', $id)->exists();

            if ($berjejak) {
                throw new BmnException('Barang sudah punya riwayat pengajuan atau perpindahan, jadi tidak dapat dihapus. Gunakan menu Penghapusan BMN.');
            }
            $barang->update(['updated_by' => $akses->user->email]);
            $barang->delete();
        });
    }

    private function kunci(int $id, BmnAkses $akses): BmnBarang
    {
        $barang = BmnBarang::lockForUpdate()->find($id) ?? throw BmnException::tidakDitemukan('Barang');
        $akses->pastikanSatker($barang->satuan_kerja_kode, 'Barang');

        return $barang;
    }

    private function kunciUsulan(int $id, BmnAkses $akses): BmnPengajuan
    {
        $usulan = BmnPengajuan::lockForUpdate()->find($id) ?? throw BmnException::tidakDitemukan('Usulan');
        $akses->pastikanSatker($usulan->satuan_kerja_kode, 'Usulan');
        if (! $usulan->bisaDidaftarkan()) {
            throw new BmnException('Barang dari usulan ini sudah didaftarkan atau usulannya belum diterima.');
        }

        return $usulan;
    }

    /** Mengunci semua NUP pada kode yang sama, sehingga dua admin tidak dapat memakai NUP yang sama. */
    private function pastikanBelumTerdaftar(array $daftar, string $satker): void
    {
        $terpakai = BmnBarang::where('satuan_kerja_kode', $satker)
            ->whereIn('kode_barang', array_unique(array_column($daftar, 'kode_barang')))
            ->lockForUpdate()->toBase()->get(['kode_barang', 'nup'])
            ->mapWithKeys(fn ($b) => [$b->kode_barang.'.'.(int) $b->nup => true])
            ->all();

        foreach ($daftar as $isi) {
            $kunci = $isi['kode_barang'].'.'.(int) $isi['nup'];
            if (isset($terpakai[$kunci])) {
                throw new BmnException("Kode {$isi['kode_barang']} NUP {$isi['nup']} sudah terdaftar.", ['nup' => ['NUP sudah terdaftar.']]);
            }
            $terpakai[$kunci] = true;
        }
    }

    /** Memuat pegawai, ruangan, dan berkas sekali untuk semua baris. */
    private function muatRujukan(array $daftar, string $satker, BmnAkses $akses): array
    {
        $nips = array_unique(array_filter(array_column($daftar, 'pegawai_nip_baru')));
        $pegawai = $nips ? Pegawai::whereIn('nip_baru', $nips)->pluck('nama', 'nip_baru') : collect();
        if ($pegawai->count() < count($nips)) {
            throw BmnException::field('pegawai_nip_baru', 'Pegawai pemegang tidak ditemukan.');
        }

        $berkas = collect();
        foreach (['foto_id' => BmnBerkas::FOTO_BARANG, 'nota_pembelian_id' => BmnBerkas::NOTA_PEMBELIAN] as $field => $konteks) {
            // Pada tambah bulk, satu foto atau nota dipakai bersama oleh semua unit
            foreach (array_unique(array_filter(array_column($daftar, $field))) as $id) {
                $berkas[$id] = $this->berkas->lekatkan($id, $konteks, $akses, $satker);
            }
        }
        $ruangan = BmnRuangan::where('satuan_kerja_kode', $satker)->where('aktif', true)->get();

        return [
            'pegawai' => $pegawai,
            'berkas' => $berkas,
            'ruangan' => $ruangan->keyBy('id'),
            'ruangan_nama' => $ruangan->keyBy(fn ($r) => Str::lower($r->label)),
        ];
    }

    private function susunBaris(array $isi, array $rujukan): array
    {
        $nip = $isi['pegawai_nip_baru'] ?? null;
        $lokasi = trim((string) ($isi['lokasi_ruangan'] ?? ''));
        $ruangan = empty($isi['ruangan_id']) ? $rujukan['ruangan_nama']->get(Str::lower($lokasi)) : $rujukan['ruangan']->get((int) $isi['ruangan_id']);
        if (! empty($isi['ruangan_id']) && ! $ruangan) {
            throw BmnException::field('ruangan_id', 'Ruangan tidak ditemukan atau sudah nonaktif di satker ini.');
        }

        return [
            'qr_token' => 'BMN-'.strtoupper(Str::random(10)),
            'kategori' => $isi['kategori'],
            'jenis_bmn' => $isi['jenis_bmn'],
            'kode_barang' => $isi['kode_barang'],
            'nup' => (string) (int) $isi['nup'],
            'nama_barang' => $isi['nama_barang'],
            'merk' => $isi['merk'] ?? null,
            'tipe' => $isi['tipe'] ?? null,
            'spesifikasi' => $isi['spesifikasi'] ?? null,
            'nama_lain' => $isi['nama_lain'] ?? null,
            'software' => json_encode($isi['software'] ?? []),
            'kondisi' => $isi['kondisi'] ?? BmnReferensi::BAIK,
            'tanggal_perolehan' => $isi['tanggal_perolehan'] ?? null,
            'nilai_perolehan' => $isi['nilai_perolehan'] ?? 0,
            'ruangan_id' => $ruangan?->id,
            'lokasi_ruangan' => $ruangan?->label ?? ($lokasi ?: null),
            'pegawai_nip_baru' => $nip,
            'nama_pengguna' => $nip ? $rujukan['pegawai'][$nip] : null,
            'status_penggunaan' => $nip ? BmnReferensi::DIGUNAKAN : BmnReferensi::TERSEDIA,
            'foto_berkas_id' => $isi['foto_id'] ?? null,
            'nota_berkas_id' => $isi['nota_pembelian_id'] ?? null,
        ];
    }

    /** Barang dan histori pendaftarannya disimpan dengan dua INSERT per potongan, bukan per barang. */
    private function simpanPotongan(array $baris, Collection $berkas, string $metode, string $catatan, BmnAkses $akses): void
    {
        BmnBarang::insert($baris);
        $ids = BmnBarang::whereIn('qr_token', array_column($baris, 'qr_token'))->pluck('id', 'qr_token');

        BmnBarangRiwayat::insert(array_map(function (array $b) use ($ids, $berkas, $metode, $catatan, $akses) {
            $lampiran = BmnRiwayatService::lampiran([
                'Foto barang' => $berkas->get($b['foto_berkas_id'] ?? ''),
                'Nota pembelian' => $berkas->get($b['nota_berkas_id'] ?? ''),
            ]);

            return [
                'bmn_barang_id' => $ids[$b['qr_token']],
                'jenis_aktivitas' => 'registrasi_awal',
                'kondisi_sesudah' => $b['kondisi'],
                'status_penggunaan_sesudah' => $b['status_penggunaan'],
                'pemegang_sesudah_nip' => $b['pegawai_nip_baru'],
                'pemegang_sesudah_nama' => $b['nama_pengguna'],
                'lokasi_ruangan' => $b['lokasi_ruangan'],
                'metode_pencatatan' => $metode,
                'lampiran' => $lampiran ? json_encode($lampiran) : null,
                'catatan' => $catatan,
                'tanggal_pencatatan' => now(),
                'dicatat_oleh' => Str::limit($akses->nama, 100, ''),
                'created_at' => now(),
                'updated_at' => now(),
            ];
        }, $baris));
    }

    /** Lokasi berupa teks dari import tidak ikut terhapus bila ruangan dibiarkan kosong. */
    private function lokasiBaru(BmnBarang $barang, ?int $ruanganId): array
    {
        if ($ruanganId === $barang->ruangan_id) {
            return [];
        }
        $ruangan = $ruanganId ? $this->ruangan->cariUntukSatker($ruanganId, $barang->satuan_kerja_kode) : null;

        return ['ruangan_id' => $ruangan?->id, 'lokasi_ruangan' => $ruangan?->label];
    }
}
