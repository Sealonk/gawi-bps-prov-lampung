<?php

namespace App\Services\BMN;

use App\Models\BmnBarang;
use App\Models\BmnBarangRiwayat;
use App\Models\BmnPengajuan;
use App\Services\UploaderStorageService;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

class BmnBastDocumentService
{
    public function __construct(
        private readonly UploaderStorageService $uploader
    ) {}

    /**
     * Generate dokumen BAST / BHST PDF dinamis dan simpan otomatis ke storage.
     */
    public function generateDokumen(array $payload, ?string $actorEmail): array
    {
        return DB::transaction(function () use ($payload, $actorEmail) {
            $nowWib = Carbon::now('Asia/Jakarta');
            $jenisDokumen = strtoupper($payload['jenis_dokumen'] ?? 'BAST'); // BAST atau BHST
            $nomorSurat = $payload['nomor_surat'] ?? sprintf(
                '%s/%s/%s/%04d',
                $jenisDokumen,
                $payload['satuan_kerja_kode'] ?? '1800',
                $nowWib->format('Y'),
                random_int(100, 9999)
            );

            $barangIds = $payload['barang_ids'] ?? [];
            if (! empty($payload['bmn_barang_id'])) {
                $barangIds[] = $payload['bmn_barang_id'];
            }
            $barangs = BmnBarang::with('satuanKerja')
                ->whereIn('id', array_unique($barangIds))
                ->get();

            $html = $this->buildHtmlTemplate([
                'jenis_dokumen'         => $jenisDokumen,
                'nomor_surat'           => $nomorSurat,
                'tanggal_surat'         => isset($payload['tanggal_surat'])
                    ? Carbon::parse($payload['tanggal_surat'], 'Asia/Jakarta')->translatedFormat('d F Y')
                    : $nowWib->translatedFormat('d F Y'),
                'pihak_pertama_nama'    => $payload['pihak_pertama_nama'],
                'pihak_pertama_nip'     => $payload['pihak_pertama_nip'] ?? '-',
                'pihak_pertama_jabatan' => $payload['pihak_pertama_jabatan'] ?? 'Pengelola Barang Milik Negara',
                'pihak_kedua_nama'      => $payload['pihak_kedua_nama'],
                'pihak_kedua_nip'       => $payload['pihak_kedua_nip'] ?? '-',
                'pihak_kedua_jabatan'   => $payload['pihak_kedua_jabatan'] ?? 'Pegawai Pemegang / Penerima BMN',
                'keperluan'             => $payload['keperluan'] ?? 'Pelaksanaan tugas kedinasan dan operasional BPS',
                'barangs'               => $barangs,
            ]);

            $pdfBinary = Pdf::loadHTML($html)->setPaper('a4', 'portrait')->output();
            $tempPath = tempnam(sys_get_temp_dir(), 'bmn_bast_');
            file_put_contents($tempPath, $pdfBinary);

            $safeNomor = preg_replace('/[^A-Za-z0-9\-_]/', '-', $nomorSurat);
            $filename = strtolower($jenisDokumen) . '-' . $safeNomor . '-' . $nowWib->timestamp . '.pdf';
            $uploadedFile = new UploadedFile($tempPath, $filename, 'application/pdf', null, true);

            $satkerKode = $payload['satuan_kerja_kode'] ?? ($barangs->first()?->satuan_kerja_kode ?: '1800');
            $storedPath = $this->uploader->upload(
                $uploadedFile,
                'bmn/bast',
                $satkerKode,
                $nowWib->format('Y'),
                $filename
            );
            @unlink($tempPath);

            // Tautkan hasil BAST/BHST ke aset BMN dan catat riwayat
            foreach ($barangs as $barang) {
                $oldNama = $barang->nama_pengguna;
                $oldNip  = $barang->pegawai_nip_baru;

                $barang->update([
                    'bast_nomor'        => $nomorSurat,
                    'bast_tanggal'      => $nowWib->toDateString(),
                    'bast_file'         => $storedPath,
                    'nama_pengguna'     => $payload['pihak_kedua_nama'],
                    'pegawai_nip_baru'  => $payload['pihak_kedua_nip'] ?? $barang->pegawai_nip_baru,
                    'status_penggunaan' => 'Digunakan Sendiri untuk Operasional',
                    'updated_by'        => $actorEmail,
                ]);

                BmnBarangRiwayat::create([
                    'bmn_barang_id'             => $barang->id,
                    'bmn_pengajuan_id'          => $payload['bmn_pengajuan_id'] ?? null,
                    'jenis_aktivitas'           => 'mutasi_pemegang',
                    'kondisi_sebelum'           => $barang->kondisi,
                    'kondisi_sesudah'           => $barang->kondisi,
                    'status_penggunaan_sesudah' => 'Digunakan Sendiri untuk Operasional',
                    'pemegang_sebelum_nip'      => $oldNip,
                    'pemegang_sebelum_nama'     => $oldNama,
                    'pemegang_sesudah_nip'      => $payload['pihak_kedua_nip'] ?? null,
                    'pemegang_sesudah_nama'     => $payload['pihak_kedua_nama'],
                    'metode_pencatatan'         => 'sistem',
                    'catatan'                   => "Penerbitan otomatis {$jenisDokumen} nomor {$nomorSurat}.",
                    'tanggal_pencatatan'        => $nowWib,
                    'dicatat_oleh'              => $actorEmail,
                ]);
            }

            if (! empty($payload['bmn_pengajuan_id'])) {
                BmnPengajuan::where('id', $payload['bmn_pengajuan_id'])->update([
                    'bast_file'  => $storedPath,
                    'updated_by' => $actorEmail,
                ]);
            }

            return [
                'jenis_dokumen' => $jenisDokumen,
                'nomor_surat'   => $nomorSurat,
                'file_path'     => $storedPath,
                'file_url'      => $this->uploader->fileUrl($storedPath),
                'jumlah_aset'   => $barangs->count(),
            ];
        });
    }

    private function buildHtmlTemplate(array $d): string
    {
        $judul = $d['jenis_dokumen'] === 'BHST'
            ? 'BERITA ACARA HASIL SERAH TERIMA (BHST) BARANG MILIK NEGARA'
            : 'BERITA ACARA SERAH TERIMA (BAST) BARANG MILIK NEGARA';

        $rows = '';
        foreach ($d['barangs'] as $idx => $item) {
            $no = $idx + 1;
            $merkTipe = e(trim(($item->merk ?? '') . ' ' . ($item->tipe ?? '')));
            $rows .= "<tr>
                <td style='text-align:center'>{$no}</td>
                <td>" . e($item->kode_barang) . "</td>
                <td style='text-align:center'>" . e($item->nup) . "</td>
                <td>" . e($item->nama_barang) . "<br><small>{$merkTipe}</small></td>
                <td style='text-align:center'>" . e($item->kondisi) . "</td>
                <td style='text-align:center'>" . e($item->qr_token ?? '-') . "</td>
            </tr>";
        }

        return "<!DOCTYPE html>
        <html lang='id'>
        <head><meta charset='UTF-8'><style>
            body { font-family: DejaVu Sans, sans-serif; font-size: 11px; line-height: 1.5; color: #111; }
            .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 14px; }
            .title { font-weight: bold; font-size: 13px; text-decoration: underline; text-align: center; margin-top: 10px; }
            .nomor { text-align: center; margin-bottom: 14px; }
            table.aset { width: 100%; border-collapse: collapse; margin: 12px 0; }
            table.aset th, table.aset td { border: 1px solid #333; padding: 6px; font-size: 10px; }
            table.aset th { background-color: #f0f4f8; }
            table.ttd { width: 100%; margin-top: 28px; text-align: center; }
        </style></head>
        <body>
            <div class='header'>
                <strong>BADAN PUSAT STATISTIK PROVINSI LAMPUNG</strong><br>
                <small>Sistem Informasi Pengelolaan Barang Milik Negara (GAWI App)</small>
            </div>
            <div class='title'>{$judul}</div>
            <div class='nomor'>Nomor: " . e($d['nomor_surat']) . "</div>
            <p>Pada hari ini tanggal <strong>" . e($d['tanggal_surat']) . "</strong>, kami yang bertanda tangan di bawah ini:</p>
            <p>1. <strong>" . e($d['pihak_pertama_nama']) . "</strong> (NIP. " . e($d['pihak_pertama_nip']) . "), jabatan <em>" . e($d['pihak_pertama_jabatan']) . "</em>, selanjutnya disebut sebagai <strong>PIHAK PERTAMA</strong>.<br>
            2. <strong>" . e($d['pihak_kedua_nama']) . "</strong> (NIP. " . e($d['pihak_kedua_nip']) . "), jabatan <em>" . e($d['pihak_kedua_jabatan']) . "</em>, selanjutnya disebut sebagai <strong>PIHAK KEDUA</strong>.</p>
            <p>PIHAK PERTAMA menyerahkan kepada PIHAK KEDUA Barang Milik Negara untuk keperluan: <em>" . e($d['keperluan']) . "</em>, dengan rincian sebagai berikut:</p>
            <table class='aset'>
                <thead><tr>
                    <th>No</th><th>Kode Barang</th><th>NUP</th><th>Nama Barang / Merk & Tipe</th><th>Kondisi</th><th>Kode QR</th>
                </tr></thead>
                <tbody>{$rows}</tbody>
            </table>
            <p>PIHAK KEDUA bertanggung jawab penuh atas pemeliharaan, keamanan, dan penggunaan aset sesuai ketentuan pengelolaan BMN yang berlaku.</p>
            <table class='ttd'><tr>
                <td width='50%'>PIHAK KEDUA,<br>Yang Menerima<br><br><br><br><strong>" . e($d['pihak_kedua_nama']) . "</strong><br>NIP. " . e($d['pihak_kedua_nip']) . "</td>
                <td width='50%'>PIHAK PERTAMA,<br>Yang Menyerahkan<br><br><br><br><strong>" . e($d['pihak_pertama_nama']) . "</strong><br>NIP. " . e($d['pihak_pertama_nip']) . "</td>
            </tr></table>
        </body></html>";
    }
}