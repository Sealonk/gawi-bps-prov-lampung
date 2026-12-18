<?php

namespace App\Services\BMN;

use App\Models\BmnBarang;
use App\Models\BmnBarangRiwayat;
use App\Models\BmnPengajuan;
use App\Models\Pegawai;
use App\Services\UploaderStorageService;
use Carbon\Carbon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

class BmnBarangService
{
    public function __construct(
        private readonly UploaderStorageService $uploader
    ) {}

    /**
     * Query paginasi daftar inventaris BMN dengan filter dan pengurutan aman.
     */
    public function paginateBarang(array $filters, array $scope): LengthAwarePaginator
    {
        $query = BmnBarang::with(['satuanKerja', 'pegawai']);

        if (empty($filters['sertakan_dihapus'])) {
            $query->aktif();
        }

        if (! empty($filters['kategori']) && in_array($filters['kategori'], ['tik', 'non_tik'], true)) {
            $query->where('kategori', $filters['kategori']);
        }

        if (! empty($filters['jenis_bmn'])) {
            $query->where('jenis_bmn', $filters['jenis_bmn']);
        }

        if (! empty($scope['effective_satker'])) {
            $query->where('satuan_kerja_kode', $scope['effective_satker']);
        }

        if (! empty($filters['kondisi'])) {
            $query->where('kondisi', $filters['kondisi']);
        }

        if (! empty($filters['status_penggunaan'])) {
            $query->where('status_penggunaan', 'like', "%{$filters['status_penggunaan']}%");
        }

        if (! empty($filters['tahun'])) {
            $query->whereYear('tanggal_perolehan', $filters['tahun']);
        }

        if (! empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where(function ($q) use ($search) {
                $q->where('nama_barang', 'like', "%{$search}%")
                  ->orWhere('kode_barang', 'like', "%{$search}%")
                  ->orWhere('nup', 'like', "%{$search}%")
                  ->orWhere('qr_token', 'like', "%{$search}%")
                  ->orWhere('merk', 'like', "%{$search}%")
                  ->orWhere('tipe', 'like', "%{$search}%")
                  ->orWhere('nama_pengguna', 'like', "%{$search}%")
                  ->orWhere('no_psp', 'like', "%{$search}%")
                  ->orWhere('bast_nomor', 'like', "%{$search}%")
                  ->orWhereHas('satuanKerja', function ($sq) use ($search) {
                      $sq->where('nama', 'like', "%{$search}%")
                         ->orWhere('kode', 'like', "%{$search}%");
                  });
            });
        }

        $allowedSorts = [
            'id', 'kategori', 'jenis_bmn', 'kode_barang', 'nup',
            'nama_barang', 'merk', 'tipe', 'kondisi', 'tanggal_perolehan',
            'nilai_perolehan', 'satuan_kerja_kode', 'created_at',
        ];

        $requestedSortBy = $filters['sort_by'] ?? 'id';
        $sortBy = in_array($requestedSortBy, $allowedSorts, true) ? $requestedSortBy : 'id';

        $rawSortOrder = $filters['sort_order'] ?? $filters['sort_dir'] ?? 'desc';
        $sortOrder = strtolower((string) $rawSortOrder) === 'asc' ? 'asc' : 'desc';

        $perPage = max(1, min(100, (int) ($filters['per_page'] ?? 10)));

        return $query->orderBy($sortBy, $sortOrder)->paginate($perPage);
    }

    /**
     * Hitung ringkasan statistik aset & kesiapan operasional (device readiness).
     */
    public function getSummary(array $scope, array $filters = []): array
    {
        $base = BmnBarang::query()->aktif();
        if (! empty($scope['effective_satker'])) {
            $base->where('satuan_kerja_kode', $scope['effective_satker']);
        }
        if (! empty($filters['tahun'])) {
            $base->whereYear('tanggal_perolehan', $filters['tahun']);
        }

        $totalBarang   = (clone $base)->count();
        $totalTik      = (clone $base)->where('kategori', 'tik')->count();
        $totalNonTik   = (clone $base)->where('kategori', 'non_tik')->count();
        $kondisiBaik   = (clone $base)->where('kondisi', 'Baik')->count();
        $kondisiRingan = (clone $base)->where('kondisi', 'Rusak Ringan')->count();
        $kondisiBerat  = (clone $base)->where('kondisi', 'Rusak Berat')->count();

        $totalDihapuskan = BmnBarang::query()
            ->when(! empty($scope['effective_satker']), fn ($q) => $q->where('satuan_kerja_kode', $scope['effective_satker']))
            ->when(! empty($filters['tahun']), fn ($q) => $q->whereYear('tanggal_perolehan', $filters['tahun']))
            ->where('status_penggunaan', 'like', '%Dihapuskan%')
            ->count();

        $tersedia = (clone $base)->where('kondisi', '!=', 'Rusak Berat')
            ->where(function ($q) {
                $q->whereNull('nama_pengguna')
                  ->orWhere('nama_pengguna', '')
                  ->orWhere('status_penggunaan', 'like', '%tersedia%')
                  ->orWhere('status_penggunaan', 'like', '%ready%');
            })
            ->where('status_penggunaan', 'not like', '%pinjam%')
            ->where('status_penggunaan', 'not like', '%rusak%')
            ->where('status_penggunaan', 'not like', '%pelihara%')
            ->count();

        $sedangDipinjam = (clone $base)->where('status_penggunaan', 'like', '%pinjam%')->count();
        $dalamPerbaikan = (clone $base)->where(function ($q) {
            $q->where('kondisi', 'Rusak Berat')
              ->orWhere('status_penggunaan', 'like', '%pelihara%')
              ->orWhere('status_penggunaan', 'like', '%perbaikan%')
              ->orWhere('status_penggunaan', 'like', '%servis%');
        })->count();
        $dipakaiTetap = max(0, $totalBarang - ($tersedia + $sedangDipinjam + $dalamPerbaikan));

        $jenisList = (clone $base)
            ->select('jenis_bmn', 'kategori', DB::raw('COUNT(*) as total'))
            ->groupBy('jenis_bmn', 'kategori')
            ->orderBy('jenis_bmn')
            ->get();

        return [
            'total_barang'         => $totalBarang,
            'total_tik'            => $totalTik,
            'total_non_tik'        => $totalNonTik,
            'kondisi_baik'         => $kondisiBaik,
            'kondisi_rusak_ringan' => $kondisiRingan,
            'kondisi_rusak_berat'  => $kondisiBerat,
            'total_dihapuskan'     => $totalDihapuskan,
            'total_nilai'          => (float) (clone $base)->sum('nilai_perolehan'),
            'total_nilai_tik'      => (float) (clone $base)->where('kategori', 'tik')->sum('nilai_perolehan'),
            'total_nilai_non_tik'  => (float) (clone $base)->where('kategori', 'non_tik')->sum('nilai_perolehan'),
            'jenis_list'           => $jenisList,
            'readiness'            => [
                'tersedia'        => $tersedia,
                'dipakai_tetap'   => $dipakaiTetap,
                'sedang_dipinjam' => $sedangDipinjam,
                'dalam_perbaikan' => $dalamPerbaikan,
            ],
            'meta'                 => [
                'user_satker'       => $scope['user_satker'],
                'is_provinsi'       => $scope['is_provinsi'],
                'can_filter_satker' => $scope['can_filter'],
            ],
        ];
    }

    /**
     * Registrasi aset BMN baru beserta pencatatan riwayat awal dalam satu transaksi.
     */
    public function createBarang(
        array $data,
        array $scope,
        ?UploadedFile $bastFile,
        ?UploadedFile $fotoBarang,
        ?string $actorEmail
    ): BmnBarang {
        return DB::transaction(function () use ($data, $scope, $bastFile, $fotoBarang, $actorEmail) {
            if (! $scope['can_filter'] && $scope['user_satker']) {
                $data['satuan_kerja_kode'] = $scope['user_satker'];
            }

            $nowWib = Carbon::now('Asia/Jakarta');
            $satkerKode = $data['satuan_kerja_kode'] ?? ($scope['user_satker'] ?: '0000');
            $tahun = $nowWib->format('Y');

            if ($bastFile) {
                $data['bast_file'] = $this->uploader->upload(
                    $bastFile, 'bmn/bast', $satkerKode, $tahun, 'bast-' . $nowWib->timestamp . '-' . $bastFile->getClientOriginalName()
                );
            }

            if ($fotoBarang) {
                $data['foto_barang'] = $this->uploader->upload(
                    $fotoBarang, 'bmn/foto', $satkerKode, $tahun, 'foto-' . $nowWib->timestamp . '-' . $fotoBarang->getClientOriginalName()
                );
            }

            $data['created_by'] = $actorEmail;
            $data['updated_by'] = $actorEmail;

            $barang = BmnBarang::create($data);

            BmnBarangRiwayat::create([
                'bmn_barang_id'             => $barang->id,
                'jenis_aktivitas'           => 'registrasi_awal',
                'kondisi_sesudah'           => $barang->kondisi,
                'status_penggunaan_sesudah' => $barang->status_penggunaan,
                'pemegang_sesudah_nip'      => $barang->pegawai_nip_baru,
                'pemegang_sesudah_nama'     => $barang->nama_pengguna,
                'lokasi_ruangan'            => $barang->lokasi_ruangan,
                'metode_pencatatan'         => 'manual',
                'foto_bukti'                => $barang->foto_barang,
                'catatan'                   => 'Registrasi aset BMN baru ke sistem inventaris.',
                'tanggal_pencatatan'        => $nowWib,
                'dicatat_oleh'              => $actorEmail,
            ]);

            return $barang->load(['satuanKerja', 'pegawai']);
        });
    }

    /**
     * Perbarui data BMN dan catat riwayat otomatis apabila terjadi perubahan kondisi/pemegang.
     */
    public function updateBarang(
        BmnBarang $barang,
        array $data,
        ?UploadedFile $bastFile,
        ?UploadedFile $fotoBarang,
        ?string $actorEmail
    ): BmnBarang {
        return DB::transaction(function () use ($barang, $data, $bastFile, $fotoBarang, $actorEmail) {
            $nowWib = Carbon::now('Asia/Jakarta');
            $satkerKode = $data['satuan_kerja_kode'] ?? $barang->satuan_kerja_kode ?? '0000';
            $tahun = $nowWib->format('Y');

            if ($bastFile) {
                if ($barang->bast_file) {
                    $this->uploader->delete($barang->bast_file);
                }
                $data['bast_file'] = $this->uploader->upload(
                    $bastFile, 'bmn/bast', $satkerKode, $tahun, 'bast-' . $nowWib->timestamp . '-' . $bastFile->getClientOriginalName()
                );
            }

            if ($fotoBarang) {
                if ($barang->foto_barang) {
                    $this->uploader->delete($barang->foto_barang);
                }
                $data['foto_barang'] = $this->uploader->upload(
                    $fotoBarang, 'bmn/foto', $satkerKode, $tahun, 'foto-' . $nowWib->timestamp . '-' . $fotoBarang->getClientOriginalName()
                );
            }

            $oldState = [
                'kondisi'           => $barang->kondisi,
                'status_penggunaan' => $barang->status_penggunaan,
                'nip'               => $barang->pegawai_nip_baru,
                'nama'              => $barang->nama_pengguna,
            ];

            $data['updated_by'] = $actorEmail;
            $barang->update($data);

            $isChanged = $oldState['kondisi'] !== $barang->kondisi
                || $oldState['nama'] !== $barang->nama_pengguna
                || $oldState['nip'] !== $barang->pegawai_nip_baru
                || $oldState['status_penggunaan'] !== $barang->status_penggunaan;

            if ($isChanged) {
                $aktivitas = ($oldState['nama'] !== $barang->nama_pengguna || $oldState['nip'] !== $barang->pegawai_nip_baru)
                    ? 'mutasi_pemegang'
                    : 'kondisi_berkala';

                BmnBarangRiwayat::create([
                    'bmn_barang_id'             => $barang->id,
                    'jenis_aktivitas'           => $aktivitas,
                    'kondisi_sebelum'           => $oldState['kondisi'],
                    'kondisi_sesudah'           => $barang->kondisi,
                    'status_penggunaan_sebelum' => $oldState['status_penggunaan'],
                    'status_penggunaan_sesudah' => $barang->status_penggunaan,
                    'pemegang_sebelum_nip'      => $oldState['nip'],
                    'pemegang_sebelum_nama'     => $oldState['nama'],
                    'pemegang_sesudah_nip'      => $barang->pegawai_nip_baru,
                    'pemegang_sesudah_nama'     => $barang->nama_pengguna,
                    'lokasi_ruangan'            => $barang->lokasi_ruangan,
                    'metode_pencatatan'         => 'manual',
                    'foto_bukti'                => $barang->foto_barang,
                    'catatan'                   => $data['catatan'] ?? 'Pembaruan status/kondisi/pemegang aset BMN.',
                    'tanggal_pencatatan'        => $nowWib,
                    'dicatat_oleh'              => $actorEmail,
                ]);
            }

            return $barang->fresh()->load(['satuanKerja', 'pegawai']);
        });
    }

    /**
     * Cek tanggungan BMN pegawai untuk bebas tanggungan mutasi/pensiun.
     */
    public function checkClearance(string $search): array
    {
        $pegawai = Pegawai::where('nip_baru', $search)
            ->orWhere('nip', $search)
            ->orWhere('nama_lengkap', 'like', "%{$search}%")
            ->first();

        $nip = $pegawai ? $pegawai->nip_baru : $search;

        $barangTetap = BmnBarang::with('satuanKerja')
            ->aktif()
            ->where(function ($q) use ($nip, $search, $pegawai) {
                if ($pegawai) {
                    $q->where('pegawai_nip_baru', $pegawai->nip_baru)
                      ->orWhere('nama_pengguna', 'like', "%{$pegawai->nama_lengkap}%");
                } else {
                    $q->where('pegawai_nip_baru', $nip)
                      ->orWhere('nama_pengguna', 'like', "%{$search}%");
                }
            })
            ->get();

        $peminjamanAktif = BmnPengajuan::with(['barang', 'satuanKerja'])
            ->where('status', 'disetujui')
            ->where('jenis_pengajuan', 'peminjaman')
            ->where(function ($q) use ($nip, $search, $pegawai) {
                if ($pegawai) {
                    $q->where('pemohon_nip_baru', $pegawai->nip_baru)
                      ->orWhere('pemohon_nama', 'like', "%{$pegawai->nama_lengkap}%");
                } else {
                    $q->where('pemohon_nip_baru', $nip)
                      ->orWhere('pemohon_nama', 'like', "%{$search}%");
                }
            })
            ->get();

        $totalTanggungan = $barangTetap->count() + $peminjamanAktif->count();
        $isClear = $totalTanggungan === 0;

        return [
            'pegawai'           => $pegawai,
            'is_clear'          => $isClear,
            'status_tanggungan' => $isClear ? 'BEBAS_TANGGUNGAN' : 'MEMILIKI_TANGGUNGAN',
            'total_tanggungan'  => $totalTanggungan,
            'barang_tetap'      => $barangTetap,
            'peminjaman_aktif'  => $peminjamanAktif,
        ];
    }
}