<?php

namespace App\Services\BMN;

use App\Models\BmnBarang;
use App\Models\BmnBarangRiwayat;
use App\Services\UploaderStorageService;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

class BmnQrTrackingService
{
    public function __construct(
        private readonly UploaderStorageService $uploader
    ) {}

    /**
     * Ambil profil lengkap aset beserta riwayat kondisi/mutasi dari hasil scan QR.
     */
    public function getDetailByQrToken(string $qrToken): ?BmnBarang
    {
        return BmnBarang::with([
            'satuanKerja',
            'pegawai',
            'riwayats' => fn ($q) => $q->limit(25),
            'pengajuans' => fn ($q) => $q->latest()->limit(10),
        ])->where('qr_token', trim($qrToken))->first();
    }

    /**
     * Catat pelacakan kondisi berkala atau mutasi pemegang langsung dari pemindaian QR.
     */
    public function catatTracking(
        BmnBarang $barang,
        array $payload,
        ?UploadedFile $fotoBukti,
        ?string $actorEmail
    ): BmnBarangRiwayat {
        return DB::transaction(function () use ($barang, $payload, $fotoBukti, $actorEmail) {
            $nowWib = Carbon::now('Asia/Jakarta');
            $tanggalPencatatan = ! empty($payload['tanggal_pencatatan'])
                ? Carbon::parse($payload['tanggal_pencatatan'], 'Asia/Jakarta')
                : $nowWib;

            $satkerKode = $barang->satuan_kerja_kode ?? '0000';
            $fotoPath = null;

            if ($fotoBukti) {
                $fotoPath = $this->uploader->upload(
                    $fotoBukti,
                    'bmn/tracking',
                    $satkerKode,
                    $nowWib->format('Y'),
                    'track-' . $nowWib->timestamp . '-' . $fotoBukti->getClientOriginalName()
                );
            }

            $oldKondisi = $barang->kondisi;
            $oldStatus  = $barang->status_penggunaan;
            $oldNip     = $barang->pegawai_nip_baru;
            $oldNama    = $barang->nama_pengguna;
            $oldLokasi  = $barang->lokasi_ruangan;

            $newKondisi = ! empty($payload['kondisi']) ? $payload['kondisi'] : $oldKondisi;
            $newStatus  = ! empty($payload['status_penggunaan']) ? $payload['status_penggunaan'] : $oldStatus;
            $newLokasi  = ! empty($payload['lokasi_ruangan']) ? $payload['lokasi_ruangan'] : $oldLokasi;

            $rawAktivitas = $payload['jenis_aktivitas'] ?? null;
            $isMutasi = $rawAktivitas === 'mutasi_pemegang';

            if ($isMutasi) {
                $newNip  = array_key_exists('pegawai_nip_baru', $payload) ? $payload['pegawai_nip_baru'] : $oldNip;
                $newNama = array_key_exists('nama_pengguna', $payload) ? $payload['nama_pengguna'] : $oldNama;
            } else {
                $newNip  = ! empty($payload['pegawai_nip_baru']) ? $payload['pegawai_nip_baru'] : $oldNip;
                $newNama = ! empty($payload['nama_pengguna']) ? $payload['nama_pengguna'] : $oldNama;
            }

            $jenisAktivitas = $rawAktivitas ?: (
                ($oldNama !== $newNama || $oldNip !== $newNip) ? 'mutasi_pemegang' : 'kondisi_berkala'
            );

            $barang->update([
                'kondisi'           => $newKondisi,
                'status_penggunaan' => $newStatus,
                'pegawai_nip_baru'  => $newNip,
                'nama_pengguna'     => $newNama,
                'lokasi_ruangan'    => $newLokasi,
                'foto_barang'       => $fotoPath ?: $barang->foto_barang,
                'updated_by'        => $actorEmail,
            ]);

            return BmnBarangRiwayat::create([
                'bmn_barang_id'             => $barang->id,
                'jenis_aktivitas'           => $jenisAktivitas,
                'kondisi_sebelum'           => $oldKondisi,
                'kondisi_sesudah'           => $newKondisi,
                'status_penggunaan_sebelum' => $oldStatus,
                'status_penggunaan_sesudah' => $newStatus,
                'pemegang_sebelum_nip'      => $oldNip,
                'pemegang_sebelum_nama'     => $oldNama,
                'pemegang_sesudah_nip'      => $newNip,
                'pemegang_sesudah_nama'     => $newNama,
                'lokasi_ruangan'            => $newLokasi,
                'metode_pencatatan'         => ! empty($payload['metode_pencatatan']) ? $payload['metode_pencatatan'] : 'qr_scan',
                'foto_bukti'                => $fotoPath,
                'catatan'                   => $payload['catatan'] ?? null,
                'tanggal_pencatatan'        => $tanggalPencatatan,
                'dicatat_oleh'              => $actorEmail,
            ]);
        });
    }

    /**
     * Siapkan data label QR Code (satuan, terpilih, atau semua) untuk dicetak.
     */
    public function getBatchQrLabels(array $ids, array $scope, array $filters = []): array
    {
        $query = BmnBarang::with(['satuanKerja', 'pegawai'])->aktif();

        if (! empty($scope['effective_satker'])) {
            $query->where('satuan_kerja_kode', $scope['effective_satker']);
        } elseif (! empty($scope['can_filter']) && ! empty($filters['satuan_kerja_kode'])) {
            $query->where('satuan_kerja_kode', trim((string) $filters['satuan_kerja_kode']));
        } elseif (empty($scope['can_filter']) && ! empty($scope['user_satker'])) {
            $query->where('satuan_kerja_kode', $scope['user_satker']);
        }

        if (! empty($ids)) {
            $query->whereIn('id', $ids);
        } else {
            if (! empty($filters['kategori']) && in_array($filters['kategori'], ['tik', 'non_tik'], true)) {
                $query->where('kategori', $filters['kategori']);
            }
            if (! empty($filters['kondisi'])) {
                $query->where('kondisi', $filters['kondisi']);
            }
            if (! empty($filters['tahun'])) {
                $query->whereYear('tanggal_perolehan', (int) $filters['tahun']);
            }
            if (! empty($filters['search'])) {
                $search = trim((string) $filters['search']);
                $query->where(function ($q) use ($search) {
                    $q->where('nama_barang', 'like', "%{$search}%")
                        ->orWhere('kode_barang', 'like', "%{$search}%")
                        ->orWhere('nup', 'like', "%{$search}%")
                        ->orWhere('merk', 'like', "%{$search}%")
                        ->orWhere('tipe', 'like', "%{$search}%")
                        ->orWhere('nama_pengguna', 'like', "%{$search}%");
                });
            }
        }

        return $query->orderBy('kode_barang')
            ->orderBy('nup')
            ->get()
            ->map(function (BmnBarang $item) {
                if (empty($item->qr_token)) {
                    $item->update(['qr_token' => BmnBarang::generateUniqueQrToken()]);
                }

                $scanUrl = $item->qr_scan_url;

                return [
                    'id'                => $item->id,
                    'kategori'          => $item->kategori,
                    'qr_token'          => $item->qr_token,
                    'qr_scan_url'       => $scanUrl,
                    'qr_url'            => $scanUrl,
                    'kode_barang'       => $item->kode_barang,
                    'nup'               => $item->nup,
                    'nama_barang'       => $item->nama_barang,
                    'merk'              => $item->merk,
                    'tipe'              => $item->tipe,
                    'merk_tipe'         => trim(($item->merk ?? '') . ' ' . ($item->tipe ?? '')),
                    'tahun_perolehan'   => $item->tanggal_perolehan?->format('Y'),
                    'satuan_kerja_kode' => $item->satuan_kerja_kode,
                    'kode_satker'       => $item->satuan_kerja_kode,
                    'nama_satker'       => $item->nama_satker,
                    'nama_pengguna'     => $item->nama_pengguna,
                    'nama_pemegang'     => $item->nama_pemegang,
                ];
            })
            ->all();
    }
}