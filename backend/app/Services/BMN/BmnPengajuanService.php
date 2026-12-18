<?php

namespace App\Services\BMN;

use App\Models\BmnBarang;
use App\Models\BmnBarangRiwayat;
use App\Models\BmnPengajuan;
use App\Services\UploaderStorageService;
use Carbon\Carbon;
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
        return DB::transaction(function () use ($data, $scope, $lampiran, $actorEmail) {
            if (! $scope['can_filter'] && $scope['user_satker']) {
                $data['satuan_kerja_kode'] = $scope['user_satker'];
            }

            $nowWib = Carbon::now('Asia/Jakarta');
            $tahun = $nowWib->format('Y');
            $bulan = $nowWib->format('m');

            // Validasi khusus penghapusan: aset wajib berstatus Rusak Berat
            if ($data['jenis_pengajuan'] === 'penghapusan') {
                $this->validateAsetRusakBerat($data);
            }

            $count = BmnPengajuan::whereYear('created_at', $tahun)->lockForUpdate()->count() + 1;
            $data['nomor_pengajuan'] = sprintf('BMN/%s/%s/%04d', $tahun, $bulan, $count);

            if ($lampiran) {
                $satkerKode = $data['satuan_kerja_kode'] ?? ($scope['user_satker'] ?: '0000');
                $data['file_lampiran'] = $this->uploader->upload(
                    $lampiran,
                    'bmn/pengajuan',
                    $satkerKode,
                    $tahun,
                    'pengajuan-' . $nowWib->timestamp . '-' . $lampiran->getClientOriginalName()
                );
            }

            $data['status'] = $data['status'] ?? 'menunggu_persetujuan';
            $data['created_by'] = $actorEmail;
            $data['updated_by'] = $actorEmail;

            if (! empty($data['bmn_barang_id'])) {
                $barang = BmnBarang::find($data['bmn_barang_id']);
                if ($barang) {
                    $data['kategori']  = $barang->kategori;
                    $data['jenis_bmn'] = $data['jenis_bmn'] ?: $barang->jenis_bmn;
                    $data['merk_tipe'] = $data['merk_tipe'] ?: trim(($barang->merk ?? '') . ' ' . ($barang->tipe ?? ''));
                }
            }

            $pengajuan = BmnPengajuan::create($data);

            return $pengajuan->load(['barang', 'satuanKerja', 'pemohonPegawai']);
        });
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
        return DB::transaction(function () use ($pengajuan, $payload, $bastFile, $actorEmail) {
            $nowWib = Carbon::now('Asia/Jakarta');

            $updateData = [
                'status'               => 'disetujui',
                'catatan_admin'        => $payload['catatan_admin'] ?? $pengajuan->catatan_admin,
                'nomor_sk_penghapusan' => $payload['nomor_sk_penghapusan'] ?? $pengajuan->nomor_sk_penghapusan,
                'tanggal_penghapusan'  => $payload['tanggal_penghapusan'] ?? $pengajuan->tanggal_penghapusan,
                'disetujui_oleh'       => $actorEmail ?: 'admin',
                'disetujui_pada'       => $nowWib,
                'updated_by'           => $actorEmail,
            ];

            if ($bastFile) {
                $satkerKode = $pengajuan->satuan_kerja_kode ?? '0000';
                $updateData['bast_file'] = $this->uploader->upload(
                    $bastFile,
                    'bmn/bast',
                    $satkerKode,
                    $nowWib->format('Y'),
                    'bast-' . $nowWib->timestamp . '-' . $bastFile->getClientOriginalName()
                );
            }

            $pengajuan->update($updateData);
            $targetIds = $this->resolveTargetBarangIds($pengajuan);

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
                        'metode_pencatatan'         => 'sistem',
                        'catatan'                   => "Pemeliharaan selesai ({$pengajuan->nomor_pengajuan}).",
                        'tanggal_pencatatan'        => $nowWib,
                        'dicatat_oleh'              => $actorEmail,
                    ]);
                }
            }

            return $pengajuan->fresh()->load(['barang', 'satuanKerja', 'pemohonPegawai']);
        });
    }

    private function validateAsetRusakBerat(array $data): void
    {
        $ids = array_filter(array_merge(
            ! empty($data['bmn_barang_id']) ? [$data['bmn_barang_id']] : [],
            is_array($data['daftar_barang_ids'] ?? null) ? $data['daftar_barang_ids'] : []
        ));

        if (empty($ids)) {
            throw ValidationException::withMessages([
                'bmn_barang_id' => ['Pilih minimal satu aset BMN berstatus Rusak Berat untuk pengajuan penghapusan.'],
            ]);
        }

        $nonRusakBerat = BmnBarang::whereIn('id', $ids)
            ->where('kondisi', '!=', 'Rusak Berat')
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
    }

    private function resolveTargetBarangIds(BmnPengajuan $pengajuan): array
    {
        return array_values(array_unique(array_filter(array_merge(
            $pengajuan->bmn_barang_id ? [$pengajuan->bmn_barang_id] : [],
            is_array($pengajuan->daftar_barang_ids) ? $pengajuan->daftar_barang_ids : []
        ))));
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
                'bast_nomor'        => $payload['bast_nomor'] ?? $barang->bast_nomor,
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
            $tglHapus = $payload['tanggal_penghapusan'] ?? $nowWib->toDateString();
            $noSk = $payload['nomor_sk_penghapusan'] ?? $pengajuan->nomor_pengajuan;
            $barang->update([
                'kondisi'              => 'Rusak Berat',
                'status_penggunaan'    => 'Dihapuskan / Dimusnahkan',
                'nama_pengguna'        => null,
                'pegawai_nip_baru'     => null,
                'tanggal_penghapusan'  => $tglHapus,
                'nomor_sk_penghapusan' => $noSk,
                'updated_by'           => $actorEmail,
            ]);
            $aktivitas = 'penghapusan';
        } else {
            return;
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
            'metode_pencatatan'         => 'sistem',
            'catatan'                   => "Persetujuan pengajuan {$pengajuan->nomor_pengajuan}.",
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
        $createdIds = [];

        for ($i = 0; $i < $jumlah; $i++) {
            $lastNup = BmnBarang::where('satuan_kerja_kode', $pengajuan->satuan_kerja_kode)
                ->where('kategori', $pengajuan->kategori)
                ->count() + 1;

            $newBarang = BmnBarang::create([
                'kategori'          => $pengajuan->kategori,
                'jenis_bmn'         => $pengajuan->jenis_bmn ?: ($pengajuan->kategori === 'tik' ? 'Laptop' : 'Camera'),
                'satuan_kerja_kode' => $pengajuan->satuan_kerja_kode,
                'kode_barang'       => $kodeBarang,
                'nup'               => str_pad((string) $lastNup, 4, '0', STR_PAD_LEFT),
                'nama_barang'       => $pengajuan->nama_barang,
                'merk'              => $pengajuan->merk_tipe,
                'tipe'              => $pengajuan->merk_tipe,
                'kondisi'           => 'Baik',
                'tanggal_perolehan' => $nowWib->toDateString(),
                'status_penggunaan' => 'Digunakan Sendiri untuk Operasional',
                'nama_pengguna'     => $pengajuan->pemohon_nama,
                'pegawai_nip_baru'  => $pengajuan->pemohon_nip_baru,
                'bast_nomor'        => $pengajuan->nomor_pengajuan,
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
}