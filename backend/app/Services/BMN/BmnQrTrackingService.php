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

            $newKondisi = $payload['kondisi'] ?? $oldKondisi;
            $newStatus  = $payload['status_penggunaan'] ?? $oldStatus;
            $newNip     = array_key_exists('pegawai_nip_baru', $payload) ? $payload['pegawai_nip_baru'] : $oldNip;
            $newNama    = array_key_exists('nama_pengguna', $payload) ? $payload['nama_pengguna'] : $oldNama;
            $newLokasi  = $payload['lokasi_ruangan'] ?? $barang->lokasi_ruangan;

            $jenisAktivitas = $payload['jenis_aktivitas'] ?? (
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
                'metode_pencatatan'         => $payload['metode_pencatatan'] ?? 'qr_scan',
                'foto_bukti'                => $fotoPath,
                'catatan'                   => $payload['catatan'] ?? null,
                'tanggal_pencatatan'        => $nowWib,
                'dicatat_oleh'              => $actorEmail,
            ]);
        });
    }

    /**
     * Siapkan data label QR Code (satuan atau batch) untuk dicetak.
     */
    public function getBatchQrLabels(array $ids, array $scope): array
    {
        $query = BmnBarang::with('satuanKerja')->aktif();

        if (! empty($scope['effective_satker'])) {
            $query->where('satuan_kerja_kode', $scope['effective_satker']);
        }

        if (! empty($ids)) {
            $query->whereIn('id', $ids);
        }

        return $query->orderBy('kode_barang')
            ->orderBy('nup')
            ->limit(200)
            ->get()
            ->map(function (BmnBarang $item) {
                if (empty($item->qr_token)) {
                    $item->update(['qr_token' => BmnBarang::generateUniqueQrToken()]);
                }

                return [
                    'id'              => $item->id,
                    'qr_token'        => $item->qr_token,
                    'qr_scan_url'     => $item->qr_scan_url,
                    'kode_barang'     => $item->kode_barang,
                    'nup'             => $item->nup,
                    'nama_barang'     => $item->nama_barang,
                    'merk_tipe'       => trim(($item->merk ?? '') . ' ' . ($item->tipe ?? '')),
                    'tahun_perolehan' => $item->tanggal_perolehan?->format('Y'),
                    'kode_satker'     => $item->satuan_kerja_kode,
                    'nama_satker'     => $item->nama_satker,
                ];
            })
            ->all();
    }
}