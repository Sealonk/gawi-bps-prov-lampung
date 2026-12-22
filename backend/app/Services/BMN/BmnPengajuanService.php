<?php

namespace App\Services\BMN;

use App\Models\BmnBarang;
use App\Models\BmnBarangRiwayat;
use App\Models\BmnPengajuan;
use App\Services\UploaderStorageService;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BmnPengajuanService
{
    public function __construct(
        private readonly UploaderStorageService $uploader
    ) {}

    /**
     * Buat permohonan BMN (peminjaman, penyerahan, pemeliharaan, pengadaan_baru, penghapusan).
     */
    public function createPengajuan(
        array $data,
        array $scope,
        ?UploadedFile $lampiran,
        ?string $actorEmail
    ): BmnPengajuan {
        $nowWib = Carbon::now('Asia/Jakarta');
        $tahun = $nowWib->format('Y');

        if (! $scope['can_filter'] && ! empty($scope['user_satker'])) {
            $data['satuan_kerja_kode'] = $scope['user_satker'];
        }

        $targetIds = $this->extractTargetIds($data);
        $this->validateSatkerOwnership($targetIds, $scope);

        if (($data['jenis_pengajuan'] ?? null) === 'penghapusan') {
            $this->validateAsetRusakBerat($data);
        }

        if (empty($data['bmn_barang_id']) && ! empty($targetIds)) {
            $data['bmn_barang_id'] = $targetIds[0];
        }
        if (empty($data['jumlah']) && ! empty($targetIds)) {
            $data['jumlah'] = count($targetIds);
        }

        $uploadedPaths = [];

        try {
            if ($lampiran) {
                $satkerKode = $data['satuan_kerja_kode'] ?? ($scope['user_satker'] ?: '0000');
                $data['file_lampiran'] = $this->uploader->upload(
                    $lampiran,
                    'bmn/pengajuan',
                    $satkerKode,
                    $tahun,
                    $this->buildSafeFilename('pengajuan', $nowWib, $lampiran)
                );
                $uploadedPaths[] = $data['file_lampiran'];
            }

            return DB::transaction(function () use ($data, $nowWib, $actorEmail) {
                $data['nomor_pengajuan'] = $this->generateNomorPengajuan($nowWib);
                $data['status'] = $data['status'] ?? 'menunggu_persetujuan';
                $data['created_by'] = $actorEmail;
                $data['updated_by'] = $actorEmail;

                if (! empty($data['bmn_barang_id'])) {
                    $barang = BmnBarang::find($data['bmn_barang_id']);
                    if ($barang) {
                        $data['kategori']  = $barang->kategori;
                        $data['jenis_bmn'] = ! empty($data['jenis_bmn']) ? $data['jenis_bmn'] : $barang->jenis_bmn;
                        $data['merk_tipe'] = ! empty($data['merk_tipe'])
                            ? $data['merk_tipe']
                            : trim(($barang->merk ?? '') . ' ' . ($barang->tipe ?? ''));
                        if (empty($data['satuan_kerja_kode'])) {
                            $data['satuan_kerja_kode'] = $barang->satuan_kerja_kode;
                        }
                    }
                }

                $pengajuan = BmnPengajuan::create($data);

                return $pengajuan->load(['barang', 'satuanKerja', 'pemohonPegawai']);
            });
        } catch (\Throwable $e) {
            $this->deleteFilesQuietly($uploadedPaths);
            throw $e;
        }
    }

    /**
     * Setujui pengajuan BMN serta sinkronkan status aset dan riwayat secara atomik.
     */
    public function approvePengajuan(
        BmnPengajuan $pengajuan,
        array $payload,
        ?UploadedFile $bastFile,
        ?string $actorEmail
    ): BmnPengajuan {
        $nowWib = Carbon::now('Asia/Jakarta');
        $oldBastFile = $pengajuan->bast_file;
        $uploadedPaths = [];
        $newBastUploaded = false;

        try {
            $bastFilePath = null;
            if ($bastFile) {
                $satkerKode = $pengajuan->satuan_kerja_kode ?? '0000';
                $bastFilePath = $this->uploader->upload(
                    $bastFile,
                    'bmn/bast',
                    $satkerKode,
                    $nowWib->format('Y'),
                    $this->buildSafeFilename('bast', $nowWib, $bastFile)
                );
                $uploadedPaths[] = $bastFilePath;
                $newBastUploaded = true;
            }

            $approved = DB::transaction(function () use ($pengajuan, $payload, $bastFilePath, $nowWib, $actorEmail) {
                $updateData = [
                    'status'               => 'disetujui',
                    'catatan_admin'        => $payload['catatan_admin'] ?? $pengajuan->catatan_admin,
                    'bast_nomor'           => $payload['bast_nomor'] ?? $pengajuan->bast_nomor,
                    'nomor_sk_penghapusan' => $payload['nomor_sk_penghapusan'] ?? $pengajuan->nomor_sk_penghapusan,
                    'tanggal_penghapusan'  => $payload['tanggal_penghapusan'] ?? $pengajuan->tanggal_penghapusan,
                    'disetujui_oleh'       => $actorEmail ?: 'admin',
                    'disetujui_pada'       => $nowWib,
                    'updated_by'           => $actorEmail,
                ];

                if ($bastFilePath !== null) {
                    $updateData['bast_file'] = $bastFilePath;
                }

                $targetIds = $this->resolveTargetBarangIds($pengajuan);

                if ($pengajuan->jenis_pengajuan === 'penghapusan' && ! empty($targetIds)) {
                    $this->validateAsetRusakBerat(['daftar_barang_ids' => $targetIds]);
                }

                $pengajuan->update($updateData);

                if (! empty($targetIds)) {
                    $barangs = BmnBarang::whereIn('id', $targetIds)->lockForUpdate()->get();
                    foreach ($barangs as $barang) {
                        $this->applyApprovalToBarang($pengajuan, $barang, $payload, $updateData, $nowWib, $actorEmail);
                    }
                } elseif ($pengajuan->jenis_pengajuan === 'pengadaan_baru') {
                    $this->registerNewBarangFromPengadaan($pengajuan, $updateData, $nowWib, $actorEmail);
                }

                return $pengajuan->fresh()->load(['barang', 'satuanKerja', 'pemohonPegawai']);
            });
        } catch (\Throwable $e) {
            $this->deleteFilesQuietly($uploadedPaths);
            throw $e;
        }

        // Hapus berkas BAST lama hanya jika tidak lagi dipakai di BmnBarang mana pun
        if ($newBastUploaded && $oldBastFile && $oldBastFile !== $bastFilePath) {
            $stillUsedByBarang = BmnBarang::where('bast_file', $oldBastFile)->exists();
            if (! $stillUsedByBarang) {
                $this->deleteFilesQuietly([$oldBastFile]);
            }
        }

        return $approved;
    }

    /**
     * Selesaikan pengajuan BMN (misal pengembalian barang pinjaman atau pemeliharaan selesai).
     */
    public function completePengajuan(BmnPengajuan $pengajuan, ?string $actorEmail): BmnPengajuan
    {
        return DB::transaction(function () use ($pengajuan, $actorEmail) {
            $nowWib = Carbon::now('Asia/Jakarta');

            $pengajuan->update([
                'status'     => 'selesai',
                'updated_by' => $actorEmail,
            ]);

            $targetIds = $this->resolveTargetBarangIds($pengajuan);
            foreach (BmnBarang::whereIn('id', $targetIds)->lockForUpdate()->get() as $barang) {
                $oldKondisi = $barang->kondisi;
                $oldStatus  = $barang->status_penggunaan;
                $oldNip     = $barang->pegawai_nip_baru;
                $oldNama    = $barang->nama_pengguna;

                if ($pengajuan->jenis_pengajuan === 'peminjaman') {
                    $barang->update([
                        'status_penggunaan' => 'Tersedia / Siap Pakai',
                        'nama_pengguna'     => null,
                        'pegawai_nip_baru'  => null,
                        'updated_by'        => $actorEmail,
                    ]);

                    BmnBarangRiwayat::create([
                        'bmn_barang_id'             => $barang->id,
                        'bmn_pengajuan_id'          => $pengajuan->id,
                        'jenis_aktivitas'           => 'pengembalian',
                        'kondisi_sebelum'           => $oldKondisi,
                        'kondisi_sesudah'           => $barang->kondisi,
                        'status_penggunaan_sebelum' => $oldStatus,
                        'status_penggunaan_sesudah' => 'Tersedia / Siap Pakai',
                        'pemegang_sebelum_nip'      => $oldNip,
                        'pemegang_sebelum_nama'     => $oldNama,
                        'lokasi_ruangan'            => $barang->lokasi_ruangan,
                        'metode_pencatatan'         => 'sistem',
                        'catatan'                   => "Pengembalian aset dari pengajuan {$pengajuan->nomor_pengajuan}.",
                        'tanggal_pencatatan'        => $nowWib,
                        'dicatat_oleh'              => $actorEmail,
                    ]);
                } elseif ($pengajuan->jenis_pengajuan === 'pemeliharaan') {
                    $barang->update([
                        'kondisi'           => 'Baik',
                        'status_penggunaan' => 'Tersedia / Siap Pakai',
                        'updated_by'        => $actorEmail,
                    ]);

                    BmnBarangRiwayat::create([
                        'bmn_barang_id'             => $barang->id,
                        'bmn_pengajuan_id'          => $pengajuan->id,
                        'jenis_aktivitas'           => 'pemeliharaan',
                        'kondisi_sebelum'           => $oldKondisi,
                        'kondisi_sesudah'           => 'Baik',
                        'status_penggunaan_sebelum' => $oldStatus,
                        'status_penggunaan_sesudah' => 'Tersedia / Siap Pakai',
                        'lokasi_ruangan'            => $barang->lokasi_ruangan,
                        'metode_pencatatan'         => 'sistem',
                        'catatan'                   => "Pemeliharaan selesai ({$pengajuan->nomor_pengajuan}).",
                        'tanggal_pencatatan'        => $nowWib,
                        'dicatat_oleh'              => $actorEmail,
                    ]);
                } elseif ($pengajuan->jenis_pengajuan === 'penghapusan') {
                    if (empty($barang->tanggal_penghapusan)) {
                        $barang->update([
                            'kondisi'             => 'Rusak Berat',
                            'status_penggunaan'   => 'Dihapuskan / Dimusnahkan',
                            'nama_pengguna'       => null,
                            'pegawai_nip_baru'    => null,
                            'tanggal_penghapusan' => $pengajuan->tanggal_penghapusan ?: $nowWib->toDateString(),
                            'updated_by'          => $actorEmail,
                        ]);
                    }

                    BmnBarangRiwayat::create([
                        'bmn_barang_id'             => $barang->id,
                        'bmn_pengajuan_id'          => $pengajuan->id,
                        'jenis_aktivitas'           => 'penghapusan',
                        'kondisi_sebelum'           => $oldKondisi,
                        'kondisi_sesudah'           => 'Rusak Berat',
                        'status_penggunaan_sebelum' => $oldStatus,
                        'status_penggunaan_sesudah' => 'Dihapuskan / Dimusnahkan',
                        'lokasi_ruangan'            => $barang->lokasi_ruangan,
                        'metode_pencatatan'         => 'sistem',
                        'catatan'                   => "Proses penghapusan / pemusnahan selesai ({$pengajuan->nomor_pengajuan}).",
                        'tanggal_pencatatan'        => $nowWib,
                        'dicatat_oleh'              => $actorEmail,
                    ]);
                }
            }

            return $pengajuan->fresh()->load(['barang', 'satuanKerja', 'pemohonPegawai']);
        });
    }

    private function validateSatkerOwnership(array $targetIds, array $scope): void
    {
        if (empty($targetIds) || $scope['can_filter'] || empty($scope['user_satker'])) {
            return;
        }

        $foreignCount = BmnBarang::whereIn('id', $targetIds)
            ->where('satuan_kerja_kode', '!=', $scope['user_satker'])
            ->count();

        if ($foreignCount > 0) {
            throw ValidationException::withMessages([
                'bmn_barang_id' => ['Anda tidak dapat mengajukan aset BMN milik satuan kerja lain.'],
            ]);
        }
    }

    private function validateAsetRusakBerat(array $data): void
    {
        $ids = $this->extractTargetIds($data);

        if (empty($ids)) {
            throw ValidationException::withMessages([
                'bmn_barang_id' => ['Pilih minimal satu aset BMN berstatus Rusak Berat untuk pengajuan penghapusan.'],
            ]);
        }

        $barangs = BmnBarang::whereIn('id', $ids)->get();
        if ($barangs->count() !== count($ids)) {
            throw ValidationException::withMessages([
                'bmn_barang_id' => ['Sebagian aset BMN yang dipilih tidak ditemukan.'],
            ]);
        }

        $nonRusakBerat = $barangs
            ->filter(fn (BmnBarang $b) => $b->kondisi !== 'Rusak Berat')
            ->pluck('nama_barang')
            ->all();

        if (! empty($nonRusakBerat)) {
            throw ValidationException::withMessages([
                'bmn_barang_id' => [
                    'Pengajuan penghapusan hanya diperbolehkan untuk aset dengan kondisi Rusak Berat. Aset tidak memenuhi syarat: '
                    . implode(', ', $nonRusakBerat),
                ],
            ]);
        }

        $alreadyDisposed = $barangs
            ->filter(fn (BmnBarang $b) => ! empty($b->tanggal_penghapusan))
            ->pluck('nama_barang')
            ->all();

        if (! empty($alreadyDisposed)) {
            throw ValidationException::withMessages([
                'bmn_barang_id' => [
                    'Aset berikut sudah berstatus dihapuskan/dimusnahkan: '
                    . implode(', ', $alreadyDisposed),
                ],
            ]);
        }
    }

    private function extractTargetIds(array $data): array
    {
        return array_values(array_unique(array_filter(array_merge(
            ! empty($data['bmn_barang_id']) ? [(int) $data['bmn_barang_id']] : [],
            is_array($data['daftar_barang_ids'] ?? null)
                ? array_map('intval', array_filter($data['daftar_barang_ids']))
                : []
        ))));
    }

    private function resolveTargetBarangIds(BmnPengajuan $pengajuan): array
    {
        return $this->extractTargetIds([
            'bmn_barang_id'     => $pengajuan->bmn_barang_id,
            'daftar_barang_ids' => is_array($pengajuan->daftar_barang_ids) ? $pengajuan->daftar_barang_ids : [],
        ]);
    }

    private function generateNomorPengajuan(Carbon $nowWib): string
    {
        $tahun = $nowWib->format('Y');
        $bulan = $nowWib->format('m');
        $prefix = "BMN/{$tahun}/";

        $query = BmnPengajuan::query();
        if (in_array(SoftDeletes::class, class_uses_recursive(BmnPengajuan::class), true)) {
            $query->withTrashed();
        }

        $existingNumbers = $query
            ->where('nomor_pengajuan', 'like', "{$prefix}%")
            ->lockForUpdate()
            ->pluck('nomor_pengajuan');

        $maxSeq = 0;
        foreach ($existingNumbers as $nomor) {
            if (preg_match('/(\d+)$/', (string) $nomor, $matches)) {
                $seq = (int) $matches[1];
                if ($seq > $maxSeq) {
                    $maxSeq = $seq;
                }
            }
        }

        return sprintf('BMN/%s/%s/%04d', $tahun, $bulan, $maxSeq + 1);
    }

    private function applyApprovalToBarang(
        BmnPengajuan $pengajuan,
        BmnBarang $barang,
        array $payload,
        array $updateData,
        Carbon $nowWib,
        ?string $actorEmail
    ): void {
        $oldKondisi = $barang->kondisi;
        $oldStatus  = $barang->status_penggunaan;
        $oldNip     = $barang->pegawai_nip_baru;
        $oldNama    = $barang->nama_pengguna;

        if ($pengajuan->jenis_pengajuan === 'peminjaman') {
            $barang->update([
                'status_penggunaan' => 'Sedang Dipinjam (' . $pengajuan->pemohon_nama . ')',
                'nama_pengguna'     => $pengajuan->pemohon_nama,
                'pegawai_nip_baru'  => $pengajuan->pemohon_nip_baru,
                'updated_by'        => $actorEmail,
            ]);
            $aktivitas = 'peminjaman';
        } elseif ($pengajuan->jenis_pengajuan === 'penyerahan') {
            $barang->update([
                'status_penggunaan' => 'Digunakan Sendiri untuk Operasional',
                'nama_pengguna'     => $pengajuan->pemohon_nama,
                'pegawai_nip_baru'  => $pengajuan->pemohon_nip_baru,
                'bast_nomor'        => $updateData['bast_nomor'] ?? $barang->bast_nomor,
                'bast_tanggal'      => $nowWib->toDateString(),
                'bast_file'         => $updateData['bast_file'] ?? $barang->bast_file,
                'updated_by'        => $actorEmail,
            ]);
            $aktivitas = 'mutasi_pemegang';
        } elseif ($pengajuan->jenis_pengajuan === 'pemeliharaan') {
            $barang->update([
                'status_penggunaan' => 'Dalam Proses Pemeliharaan / Perbaikan',
                'updated_by'        => $actorEmail,
            ]);
            $aktivitas = 'pemeliharaan';
        } elseif ($pengajuan->jenis_pengajuan === 'penghapusan') {
            $tglHapus = $updateData['tanggal_penghapusan'] ?: $nowWib->toDateString();
            $noSk = $updateData['nomor_sk_penghapusan'] ?: $pengajuan->nomor_pengajuan;
            $barang->update([
                'kondisi'              => 'Rusak Berat',
                'status_penggunaan'    => 'Dihapuskan / Dimusnahkan',
                'nama_pengguna'        => null,
                'pegawai_nip_baru'     => null,
                'tanggal_penghapusan'  => $tglHapus,
                'nomor_sk_penghapusan' => $noSk,
                'bast_nomor'           => $updateData['bast_nomor'] ?? $barang->bast_nomor,
                'bast_file'            => $updateData['bast_file'] ?? $barang->bast_file,
                'updated_by'           => $actorEmail,
            ]);
            $aktivitas = 'penghapusan';
        } else {
            return;
        }

        $catatan = "Persetujuan pengajuan {$pengajuan->nomor_pengajuan}.";
        if (! empty($payload['catatan_admin'])) {
            $catatan .= ' Catatan: ' . $payload['catatan_admin'];
        }

        BmnBarangRiwayat::create([
            'bmn_barang_id'             => $barang->id,
            'bmn_pengajuan_id'          => $pengajuan->id,
            'jenis_aktivitas'           => $aktivitas,
            'kondisi_sebelum'           => $oldKondisi,
            'kondisi_sesudah'           => $barang->kondisi,
            'status_penggunaan_sebelum' => $oldStatus,
            'status_penggunaan_sesudah' => $barang->status_penggunaan,
            'pemegang_sebelum_nip'      => $oldNip,
            'pemegang_sebelum_nama'     => $oldNama,
            'pemegang_sesudah_nip'      => $barang->pegawai_nip_baru,
            'pemegang_sesudah_nama'     => $barang->nama_pengguna,
            'lokasi_ruangan'            => $barang->lokasi_ruangan,
            'metode_pencatatan'         => 'sistem',
            'catatan'                   => $catatan,
            'tanggal_pencatatan'        => $nowWib,
            'dicatat_oleh'              => $actorEmail,
        ]);
    }

    private function registerNewBarangFromPengadaan(
        BmnPengajuan $pengajuan,
        array $updateData,
        Carbon $nowWib,
        ?string $actorEmail
    ): void {
        $jumlah = max(1, (int) ($pengajuan->jumlah ?? 1));
        $kodeBarang = $pengajuan->kategori === 'tik' ? '3.10.01.02.001' : '3.10.02.03.001';
        $satkerKode = $pengajuan->satuan_kerja_kode ?: '0000';

        // Cari nomor urut NUP numerik tertinggi per (satker, kode_barang) agar tidak bentrok pasca penghapusan
        $existingNups = BmnBarang::where('satuan_kerja_kode', $satkerKode)
            ->where('kode_barang', $kodeBarang)
            ->lockForUpdate()
            ->pluck('nup');

        $maxNup = 0;
        foreach ($existingNups as $nup) {
            if (preg_match('/(\d+)/', (string) $nup, $matches)) {
                $val = (int) $matches[1];
                if ($val > $maxNup) {
                    $maxNup = $val;
                }
            }
        }

        $createdIds = [];
        for ($i = 0; $i < $jumlah; $i++) {
            $nextNup = str_pad((string) ($maxNup + 1 + $i), 4, '0', STR_PAD_LEFT);

            $newBarang = BmnBarang::create([
                'kategori'          => $pengajuan->kategori,
                'jenis_bmn'         => $pengajuan->jenis_bmn ?: ($pengajuan->kategori === 'tik' ? 'Laptop' : 'Camera'),
                'satuan_kerja_kode' => $satkerKode,
                'kode_barang'       => $kodeBarang,
                'nup'               => $nextNup,
                'nama_barang'       => $pengajuan->nama_barang,
                'merk'              => $pengajuan->merk_tipe,
                'tipe'              => null,
                'kondisi'           => 'Baik',
                'tanggal_perolehan' => $nowWib->toDateString(),
                'status_penggunaan' => 'Digunakan Sendiri untuk Operasional',
                'nama_pengguna'     => $pengajuan->pemohon_nama,
                'pegawai_nip_baru'  => $pengajuan->pemohon_nip_baru,
                'bast_nomor'        => $updateData['bast_nomor'] ?: $pengajuan->nomor_pengajuan,
                'bast_tanggal'      => $nowWib->toDateString(),
                'bast_file'         => $updateData['bast_file'] ?? null,
                'catatan'           => $pengajuan->nomor_kontrak ? "Kontrak PBJ: {$pengajuan->nomor_kontrak}" : null,
                'created_by'        => $actorEmail,
                'updated_by'        => $actorEmail,
            ]);

            $createdIds[] = $newBarang->id;

            BmnBarangRiwayat::create([
                'bmn_barang_id'             => $newBarang->id,
                'bmn_pengajuan_id'          => $pengajuan->id,
                'jenis_aktivitas'           => 'registrasi_awal',
                'kondisi_sesudah'           => 'Baik',
                'status_penggunaan_sesudah' => 'Digunakan Sendiri untuk Operasional',
                'pemegang_sesudah_nip'      => $pengajuan->pemohon_nip_baru,
                'pemegang_sesudah_nama'     => $pengajuan->pemohon_nama,
                'metode_pencatatan'         => 'sistem',
                'catatan'                   => "Registrasi otomatis dari pengadaan {$pengajuan->nomor_pengajuan}.",
                'tanggal_pencatatan'        => $nowWib,
                'dicatat_oleh'              => $actorEmail,
            ]);
        }

        $pengajuan->update([
            'bmn_barang_id'     => $createdIds[0] ?? null,
            'daftar_barang_ids' => $createdIds,
        ]);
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