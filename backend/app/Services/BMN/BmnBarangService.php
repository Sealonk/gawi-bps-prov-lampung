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

        $sertakanDihapus = filter_var($filters['sertakan_dihapus'] ?? false, FILTER_VALIDATE_BOOLEAN);
        if (! $sertakanDihapus) {
            $query->aktif();
        }

        if (! empty($filters['kategori']) && in_array($filters['kategori'], ['tik', 'non_tik'], true)) {
            $query->where('kategori', $filters['kategori']);
        }

        if (! empty($filters['jenis_bmn'])) {
            $query->where('jenis_bmn', trim((string) $filters['jenis_bmn']));
        }

        if (! empty($scope['effective_satker'])) {
            $query->where('satuan_kerja_kode', $scope['effective_satker']);
        }

        if (! empty($filters['kondisi']) && in_array($filters['kondisi'], ['Baik', 'Rusak Ringan', 'Rusak Berat'], true)) {
            $query->where('kondisi', $filters['kondisi']);
        }

        if (! empty($filters['status_penggunaan'])) {
            $status = trim((string) $filters['status_penggunaan']);
            $query->where('status_penggunaan', 'like', "%{$status}%");
        }

        if (! empty($filters['tahun']) && is_numeric($filters['tahun'])) {
            $query->whereYear('tanggal_perolehan', (int) $filters['tahun']);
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
                    ->orWhere('lokasi_ruangan', 'like', "%{$search}%")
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
            'nilai_perolehan', 'nama_pengguna', 'lokasi_ruangan',
            'status_penggunaan', 'bast_tanggal', 'satuan_kerja_kode', 'created_at',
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
        $satkerTahunBase = BmnBarang::query()->aktif();
        if (! empty($scope['effective_satker'])) {
            $satkerTahunBase->where('satuan_kerja_kode', $scope['effective_satker']);
        }
        if (! empty($filters['tahun']) && is_numeric($filters['tahun'])) {
            $satkerTahunBase->whereYear('tanggal_perolehan', (int) $filters['tahun']);
        }

        $kategoriFilter = (! empty($filters['kategori']) && in_array($filters['kategori'], ['tik', 'non_tik'], true))
            ? $filters['kategori']
            : null;
        $kondisiFilter = (! empty($filters['kondisi']) && in_array($filters['kondisi'], ['Baik', 'Rusak Ringan', 'Rusak Berat'], true))
            ? $filters['kondisi']
            : null;

        $kategoriBase = (clone $satkerTahunBase)
            ->when($kategoriFilter, fn ($q) => $q->where('kategori', $kategoriFilter));

        $filteredBase = (clone $kategoriBase)
            ->when($kondisiFilter, fn ($q) => $q->where('kondisi', $kondisiFilter));

        // Counter kategori selalu mengikuti cakupan satker + tahun agar badge tab tetap akurat
        $totalTik         = (clone $satkerTahunBase)->where('kategori', 'tik')->count();
        $totalNonTik      = (clone $satkerTahunBase)->where('kategori', 'non_tik')->count();
        $totalNilaiTik    = (float) (clone $satkerTahunBase)->where('kategori', 'tik')->sum('nilai_perolehan');
        $totalNilaiNonTik = (float) (clone $satkerTahunBase)->where('kategori', 'non_tik')->sum('nilai_perolehan');

        // Breakdown kondisi mengikuti satker + tahun + kategori (jika dipilih)
        $kondisiBaik   = (clone $kategoriBase)->where('kondisi', 'Baik')->count();
        $kondisiRingan = (clone $kategoriBase)->where('kondisi', 'Rusak Ringan')->count();
        $kondisiBerat  = (clone $kategoriBase)->where('kondisi', 'Rusak Berat')->count();

        // Total, nilai, jenis_list, dan readiness mengikuti seluruh filter aktif
        $totalBarang = (clone $filteredBase)->count();
        $totalNilai  = (float) (clone $filteredBase)->sum('nilai_perolehan');

        $totalDihapuskan = BmnBarang::query()
            ->when(! empty($scope['effective_satker']), fn ($q) => $q->where('satuan_kerja_kode', $scope['effective_satker']))
            ->when(! empty($filters['tahun']) && is_numeric($filters['tahun']), fn ($q) => $q->whereYear('tanggal_perolehan', (int) $filters['tahun']))
            ->when($kategoriFilter, fn ($q) => $q->where('kategori', $kategoriFilter))
            ->where(function ($q) {
                $q->whereNotNull('tanggal_penghapusan')
                    ->orWhere('status_penggunaan', 'like', '%Dihapuskan%')
                    ->orWhere('status_penggunaan', 'like', '%Dimusnahkan%');
            })
            ->count();

        // Klasifikasi readiness saling eksklusif dan aman terhadap nilai NULL
        $readinessRow = (clone $filteredBase)
            ->selectRaw("
                SUM(CASE
                    WHEN COALESCE(kondisi, '') = 'Rusak Berat'
                      OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%pelihara%'
                      OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%perbaikan%'
                      OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%servis%'
                      OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%rusak%'
                    THEN 1 ELSE 0
                END) as dalam_perbaikan,
                SUM(CASE
                    WHEN NOT (
                        COALESCE(kondisi, '') = 'Rusak Berat'
                        OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%pelihara%'
                        OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%perbaikan%'
                        OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%servis%'
                        OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%rusak%'
                    )
                    AND LOWER(COALESCE(status_penggunaan, '')) LIKE '%pinjam%'
                    THEN 1 ELSE 0
                END) as sedang_dipinjam,
                SUM(CASE
                    WHEN NOT (
                        COALESCE(kondisi, '') = 'Rusak Berat'
                        OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%pelihara%'
                        OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%perbaikan%'
                        OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%servis%'
                        OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%rusak%'
                        OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%pinjam%'
                    )
                    AND (
                        nama_pengguna IS NULL
                        OR TRIM(nama_pengguna) = ''
                        OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%tersedia%'
                        OR LOWER(COALESCE(status_penggunaan, '')) LIKE '%ready%'
                    )
                    THEN 1 ELSE 0
                END) as tersedia
            ")
            ->first();

        $dalamPerbaikan = (int) ($readinessRow->dalam_perbaikan ?? 0);
        $sedangDipinjam = (int) ($readinessRow->sedang_dipinjam ?? 0);
        $tersedia       = (int) ($readinessRow->tersedia ?? 0);
        $dipakaiTetap   = max(0, $totalBarang - ($tersedia + $sedangDipinjam + $dalamPerbaikan));

        $jenisList = (clone $filteredBase)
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
            'total_nilai'          => $totalNilai,
            'total_nilai_tik'      => $totalNilaiTik,
            'total_nilai_non_tik'  => $totalNilaiNonTik,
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
        $nowWib = Carbon::now('Asia/Jakarta');
        if (! $scope['can_filter'] && ! empty($scope['user_satker'])) {
            $data['satuan_kerja_kode'] = $scope['user_satker'];
        }

        $satkerKode = $data['satuan_kerja_kode'] ?? ($scope['user_satker'] ?: '0000');
        $tahun = $nowWib->format('Y');
        $uploadedPaths = [];

        try {
            if ($bastFile) {
                $data['bast_file'] = $this->uploader->upload(
                    $bastFile,
                    'bmn/bast',
                    $satkerKode,
                    $tahun,
                    $this->buildSafeFilename('bast', $nowWib, $bastFile)
                );
                $uploadedPaths[] = $data['bast_file'];
            }

            if ($fotoBarang) {
                $data['foto_barang'] = $this->uploader->upload(
                    $fotoBarang,
                    'bmn/foto',
                    $satkerKode,
                    $tahun,
                    $this->buildSafeFilename('foto', $nowWib, $fotoBarang)
                );
                $uploadedPaths[] = $data['foto_barang'];
            }

            return DB::transaction(function () use ($data, $nowWib, $actorEmail) {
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
        } catch (\Throwable $e) {
            $this->deleteFilesQuietly($uploadedPaths);
            throw $e;
        }
    }

    /**
     * Perbarui data BMN dan catat riwayat otomatis apabila terjadi perubahan kondisi/pemegang/lokasi.
     */
    public function updateBarang(
        BmnBarang $barang,
        array $data,
        ?UploadedFile $bastFile,
        ?UploadedFile $fotoBarang,
        ?string $actorEmail
    ): BmnBarang {
        $nowWib = Carbon::now('Asia/Jakarta');
        $satkerKode = $data['satuan_kerja_kode'] ?? $barang->satuan_kerja_kode ?? '0000';
        $tahun = $nowWib->format('Y');

        $oldBastFile = $barang->bast_file;
        $oldFotoBarang = $barang->foto_barang;
        $uploadedPaths = [];
        $oldFilesToDelete = [];

        try {
            if ($bastFile) {
                $data['bast_file'] = $this->uploader->upload(
                    $bastFile,
                    'bmn/bast',
                    $satkerKode,
                    $tahun,
                    $this->buildSafeFilename('bast', $nowWib, $bastFile)
                );
                $uploadedPaths[] = $data['bast_file'];
                if ($oldBastFile) {
                    $oldFilesToDelete[] = $oldBastFile;
                }
            }

            if ($fotoBarang) {
                $data['foto_barang'] = $this->uploader->upload(
                    $fotoBarang,
                    'bmn/foto',
                    $satkerKode,
                    $tahun,
                    $this->buildSafeFilename('foto', $nowWib, $fotoBarang)
                );
                $uploadedPaths[] = $data['foto_barang'];
                if ($oldFotoBarang) {
                    $oldFilesToDelete[] = $oldFotoBarang;
                }
            }

            $updated = DB::transaction(function () use ($barang, $data, $nowWib, $actorEmail) {
                $oldState = [
                    'kondisi'           => $barang->kondisi,
                    'status_penggunaan' => $barang->status_penggunaan,
                    'nip'               => $barang->pegawai_nip_baru,
                    'nama'              => $barang->nama_pengguna,
                    'lokasi_ruangan'    => $barang->lokasi_ruangan,
                ];

                $data['updated_by'] = $actorEmail;
                $barang->update($data);

                $pemegangChanged = $oldState['nama'] !== $barang->nama_pengguna
                    || $oldState['nip'] !== $barang->pegawai_nip_baru;
                $lokasiChanged = $oldState['lokasi_ruangan'] !== $barang->lokasi_ruangan;
                $isChanged = $oldState['kondisi'] !== $barang->kondisi
                    || $pemegangChanged
                    || $lokasiChanged
                    || $oldState['status_penggunaan'] !== $barang->status_penggunaan;

                if ($isChanged) {
                    $aktivitas = ($pemegangChanged || $lokasiChanged)
                        ? 'mutasi_pemegang'
                        : 'kondisi_berkala';

                    $catatan = ! empty($data['catatan'])
                        ? $data['catatan']
                        : 'Pembaruan status/kondisi/lokasi/pemegang aset BMN.';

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
                        'catatan'                   => $catatan,
                        'tanggal_pencatatan'        => $nowWib,
                        'dicatat_oleh'              => $actorEmail,
                    ]);
                }

                return $barang->fresh()->load(['satuanKerja', 'pegawai']);
            });
        } catch (\Throwable $e) {
            $this->deleteFilesQuietly($uploadedPaths);
            throw $e;
        }

        // Hapus berkas lama hanya setelah transaksi DB sukses
        $this->deleteFilesQuietly($oldFilesToDelete);

        return $updated;
    }

    /**
     * Cek tanggungan BMN pegawai untuk bebas tanggungan mutasi/pensiun.
     */
    public function checkClearance(string $search): array
    {
        $term = trim($search);

        // Prioritaskan pencocokan NIP eksak sebelum pencarian nama parsial
        $pegawai = Pegawai::with('satuanKerja')
            ->where('nip_baru', $term)
            ->orWhere('nip', $term)
            ->first();

        if (! $pegawai && $term !== '') {
            $pegawai = Pegawai::with('satuanKerja')
                ->where('nama_lengkap', 'like', "%{$term}%")
                ->first();
        }

        $nip = $pegawai?->nip_baru ?: $term;
        $nama = $pegawai?->nama_lengkap ?: '';

        $barangTetap = BmnBarang::with('satuanKerja')
            ->aktif()
            ->where(function ($q) use ($nip, $nama, $term, $pegawai) {
                if ($pegawai) {
                    $hasCondition = false;
                    if (! empty($pegawai->nip_baru)) {
                        $q->where('pegawai_nip_baru', $pegawai->nip_baru);
                        $hasCondition = true;
                    }
                    if (! empty($nama)) {
                        $hasCondition
                            ? $q->orWhere('nama_pengguna', 'like', "%{$nama}%")
                            : $q->where('nama_pengguna', 'like', "%{$nama}%");
                        $hasCondition = true;
                    }
                    if (! $hasCondition) {
                        $q->whereRaw('1 = 0');
                    }
                } else {
                    $q->where('pegawai_nip_baru', $nip)
                        ->orWhere('nama_pengguna', 'like', "%{$term}%");
                }
            })
            ->get();

        $peminjamanAktif = BmnPengajuan::with(['barang', 'satuanKerja'])
            ->where('status', 'disetujui')
            ->where('jenis_pengajuan', 'peminjaman')
            ->where(function ($q) use ($nip, $nama, $term, $pegawai) {
                if ($pegawai) {
                    $hasCondition = false;
                    if (! empty($pegawai->nip_baru)) {
                        $q->where('pemohon_nip_baru', $pegawai->nip_baru);
                        $hasCondition = true;
                    }
                    if (! empty($nama)) {
                        $hasCondition
                            ? $q->orWhere('pemohon_nama', 'like', "%{$nama}%")
                            : $q->where('pemohon_nama', 'like', "%{$nama}%");
                        $hasCondition = true;
                    }
                    if (! $hasCondition) {
                        $q->whereRaw('1 = 0');
                    }
                } else {
                    $q->where('pemohon_nip_baru', $nip)
                        ->orWhere('pemohon_nama', 'like', "%{$term}%");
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

    private function buildSafeFilename(string $prefix, Carbon $nowWib, UploadedFile $file): string
    {
        $ext = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'bin');
        $base = pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME);
        $safeBase = preg_replace('/[^A-Za-z0-9_-]+/', '-', $base) ?: 'file';
        $safeBase = substr(trim($safeBase, '-'), 0, 80) ?: 'file';

        return "{$prefix}-{$nowWib->timestamp}-{$safeBase}.{$ext}";
    }

    private function deleteFilesQuietly(array $paths): void
    {
        foreach (array_unique(array_filter($paths)) as $path) {
            try {
                $this->uploader->delete($path);
            } catch (\Throwable) {
                // Abaikan gagal hapus berkas fisik agar operasi utama tetap bersih
            }
        }
    }
}