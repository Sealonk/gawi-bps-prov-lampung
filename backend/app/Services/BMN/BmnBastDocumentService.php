<?php

namespace App\Services\BMN;

use App\Models\BmnBarang;
use App\Models\BmnBarangRiwayat;
use App\Models\BmnPengajuan;
use App\Services\UploaderStorageService;
use App\Support\MpdfFactory;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Mpdf\Output\Destination;

class BmnBastDocumentService
{
    public function __construct(
        private readonly UploaderStorageService $uploader
    ) {}

    public function generateDokumen(array $payload, ?string $actorEmail, bool $syncPemegang = false): array
    {
        return DB::transaction(function () use ($payload, $actorEmail, $syncPemegang) {
            $nowWib = Carbon::now('Asia/Jakarta');
            $jenisDokumen = $this->normalizeJenisDokumen($payload['jenis_dokumen'] ?? 'BAST');

            $pengajuan = ! empty($payload['bmn_pengajuan_id'])
                ? BmnPengajuan::with('barang')->find($payload['bmn_pengajuan_id'])
                : null;

            $barangIds = [];
            if (! empty($payload['barang_ids']) && is_array($payload['barang_ids'])) {
                $barangIds = array_merge($barangIds, $payload['barang_ids']);
            }
            if (! empty($payload['bmn_barang_id'])) {
                $barangIds[] = $payload['bmn_barang_id'];
            }
            if ($pengajuan) {
                if (! empty($pengajuan->bmn_barang_id)) {
                    $barangIds[] = $pengajuan->bmn_barang_id;
                }
                $daftarIds = $pengajuan->daftar_barang_ids;
                if (is_string($daftarIds)) {
                    $decoded = json_decode($daftarIds, true);
                    $daftarIds = is_array($decoded) ? $decoded : [];
                }
                if (is_array($daftarIds)) {
                    $barangIds = array_merge($barangIds, $daftarIds);
                }
            }

            $cleanBarangIds = array_values(array_unique(array_filter(
                array_map('intval', $barangIds),
                fn (int $id) => $id > 0
            )));

            $barangs = empty($cleanBarangIds)
                ? collect()
                : BmnBarang::with('satuanKerja')
                    ->whereIn('id', $cleanBarangIds)
                    ->orderBy('kode_barang')
                    ->orderBy('nup')
                    ->get();

            $firstBarang = $barangs->first();

            $satkerKode = $this->firstNonEmpty([
                $payload['satuan_kerja_kode'] ?? null,
                $pengajuan?->satuan_kerja_kode,
                $firstBarang?->satuan_kerja_kode,
                '1800',
            ]);

            $satkerNama = $firstBarang?->satuanKerja?->nama ?? null;

            $tanggalSurat = ! empty($payload['tanggal_surat'])
                ? Carbon::parse($payload['tanggal_surat'], 'Asia/Jakarta')
                : $nowWib;

            $nomorSurat = $this->firstNonEmpty([
                $payload['nomor_surat'] ?? null,
                $pengajuan?->nomor_sk_penghapusan,
                $firstBarang?->bast_nomor,
                sprintf('%s/%s/%s/%04d', $jenisDokumen, $satkerKode, $nowWib->format('Y'), random_int(100, 9999)),
            ]);

            $pihakPertamaNama = $this->firstNonEmpty([
                $payload['pihak_pertama_nama'] ?? null,
                $actorEmail,
                'Pengelola BMN',
            ]);
            $pihakPertamaNip = $this->firstNonEmpty([
                $payload['pihak_pertama_nip'] ?? null,
                '-',
            ]);
            $pihakPertamaJabatan = $this->firstNonEmpty([
                $payload['pihak_pertama_jabatan'] ?? null,
                $jenisDokumen === 'BA_PEMUSNAHAN' ? 'Ketua Tim / Pengelola BMN' : 'Pengelola Barang Milik Negara',
            ]);

            $pihakKeduaNama = $this->firstNonEmpty([
                $payload['pihak_kedua_nama'] ?? null,
                $pengajuan?->pemohon_nama,
                $firstBarang?->nama_pengguna,
                '-',
            ]);
            $rawPihakKeduaNip = $this->firstNonEmpty([
                $payload['pihak_kedua_nip'] ?? null,
                $pengajuan?->pemohon_nip_baru,
                $firstBarang?->pegawai_nip_baru,
            ]);
            $pihakKeduaNipDisplay = $rawPihakKeduaNip ?? '-';
            // Hindari menyimpan placeholder '-' ke kolom FK pegawai_nip_baru
            $pihakKeduaNipDb = ($rawPihakKeduaNip !== null && $rawPihakKeduaNip !== '-') ? $rawPihakKeduaNip : null;

            $pihakKeduaJabatan = $this->firstNonEmpty([
                $payload['pihak_kedua_jabatan'] ?? null,
                $jenisDokumen === 'BA_PEMUSNAHAN' ? 'Saksi / Pejabat Mengetahui' : 'Pegawai Pemegang / Penerima BMN',
            ]);

            $keperluan = $this->firstNonEmpty([
                $payload['keperluan'] ?? null,
                $pengajuan?->keperluan,
                $jenisDokumen === 'BA_PEMUSNAHAN'
                    ? 'Penghapusan dan pemusnahan aset BMN sesuai ketentuan yang berlaku'
                    : 'Pelaksanaan tugas kedinasan dan operasional BPS',
            ]);

            $html = $this->buildHtmlTemplate([
                'jenis_dokumen'         => $jenisDokumen,
                'satker_kode'           => $satkerKode,
                'satker_nama'           => $satkerNama,
                'nomor_surat'           => $nomorSurat,
                'tanggal_surat'         => $tanggalSurat->copy()->locale('id')->translatedFormat('d F Y'),
                'pihak_pertama_nama'    => $pihakPertamaNama,
                'pihak_pertama_nip'     => $pihakPertamaNip,
                'pihak_pertama_jabatan' => $pihakPertamaJabatan,
                'pihak_kedua_nama'      => $pihakKeduaNama,
                'pihak_kedua_nip'       => $pihakKeduaNipDisplay,
                'pihak_kedua_jabatan'   => $pihakKeduaJabatan,
                'keperluan'             => $keperluan,
                'barangs'               => $barangs,
            ]);

            $mpdf = MpdfFactory::make([
                'mode'          => 'utf-8',
                'format'        => 'A4',
                'margin_left'   => 15,
                'margin_right'  => 15,
                'margin_top'    => 15,
                'margin_bottom' => 15,
            ], 'arial');
            $mpdf->WriteHTML($html);
            $pdfBinary = $mpdf->Output('', Destination::STRING_RETURN);

            $safeNomor = trim((string) preg_replace('/[^A-Za-z0-9\-_]/', '-', $nomorSurat), '-');
            if ($safeNomor === '') {
                $safeNomor = 'dokumen';
            }
            $filename = strtolower($jenisDokumen) . '-' . $safeNomor . '-' . $nowWib->timestamp . '.pdf';

            $tempPath = tempnam(sys_get_temp_dir(), 'bmn_bast_');
            try {
                file_put_contents($tempPath, $pdfBinary);
                $uploadedFile = new UploadedFile($tempPath, $filename, 'application/pdf', null, true);

                $storedPath = $this->uploader->upload(
                    $uploadedFile,
                    'bmn/bast',
                    $satkerKode,
                    $nowWib->format('Y'),
                    $filename
                );
            } finally {
                if (is_string($tempPath) && file_exists($tempPath)) {
                    @unlink($tempPath);
                }
            }

            // Hanya mutasi pemegang jika eksplisit diminta (bukan saat sekadar cetak ulang/BHST/pemusnahan)
            if ($syncPemegang && $jenisDokumen === 'BAST') {
                foreach ($barangs as $barang) {
                    $oldNama    = $barang->nama_pengguna;
                    $oldNip     = $barang->pegawai_nip_baru;
                    $oldStatus  = $barang->status_penggunaan;
                    $oldKondisi = $barang->kondisi;
                    $newNip     = $pihakKeduaNipDb ?? $oldNip;

                    $barang->update([
                        'bast_nomor'        => $nomorSurat,
                        'bast_tanggal'      => $tanggalSurat->toDateString(),
                        'bast_file'         => $storedPath,
                        'nama_pengguna'     => $pihakKeduaNama,
                        'pegawai_nip_baru'  => $newNip,
                        'status_penggunaan' => 'Digunakan Sendiri untuk Operasional',
                        'updated_by'        => $actorEmail,
                    ]);

                    BmnBarangRiwayat::create([
                        'bmn_barang_id'             => $barang->id,
                        'bmn_pengajuan_id'          => $payload['bmn_pengajuan_id'] ?? null,
                        'jenis_aktivitas'           => 'mutasi_pemegang',
                        'kondisi_sebelum'           => $oldKondisi,
                        'kondisi_sesudah'           => $oldKondisi,
                        'status_penggunaan_sebelum' => $oldStatus,
                        'status_penggunaan_sesudah' => 'Digunakan Sendiri untuk Operasional',
                        'pemegang_sebelum_nip'      => $oldNip,
                        'pemegang_sebelum_nama'     => $oldNama,
                        'pemegang_sesudah_nip'      => $newNip,
                        'pemegang_sesudah_nama'     => $pihakKeduaNama,
                        'lokasi_ruangan'            => $barang->lokasi_ruangan,
                        'metode_pencatatan'         => 'sistem',
                        'catatan'                   => "Penerbitan otomatis {$jenisDokumen} nomor {$nomorSurat}.",
                        'tanggal_pencatatan'        => $tanggalSurat,
                        'dicatat_oleh'              => $actorEmail,
                    ]);
                }
            }

            if ($pengajuan && empty($pengajuan->bast_file)) {
                $pengajuan->update([
                    'bast_file'  => $storedPath,
                    'updated_by' => $actorEmail,
                ]);
            }

            return [
                'jenis_dokumen' => $jenisDokumen,
                'nomor_surat'   => $nomorSurat,
                'filename'      => $filename,
                'file_path'     => $storedPath,
                'file_url'      => $this->uploader->fileUrl($storedPath),
                'pdf_binary'    => $pdfBinary,
                'jumlah_aset'   => $barangs->count(),
            ];
        });
    }

    private function normalizeJenisDokumen(mixed $value): string
    {
        $normalized = strtoupper((string) str_replace(['-', ' '], '_', trim((string) $value)));

        return in_array($normalized, ['BAST', 'BHST', 'BA_PEMUSNAHAN'], true) ? $normalized : 'BAST';
    }

    private function firstNonEmpty(array $candidates): ?string
    {
        foreach ($candidates as $candidate) {
            if ($candidate === null) {
                continue;
            }
            $trimmed = trim((string) $candidate);
            if ($trimmed !== '') {
                return $trimmed;
            }
        }

        return null;
    }

    private function buildHtmlTemplate(array $d): string
    {
        $judul = match ($d['jenis_dokumen']) {
            'BHST'          => 'BERITA ACARA HASIL SERAH TERIMA (BHST) BARANG MILIK NEGARA',
            'BA_PEMUSNAHAN' => 'BERITA ACARA PEMUSNAHAN / PENGHAPUSAN BARANG MILIK NEGARA',
            default         => 'BERITA ACARA SERAH TERIMA (BAST) BARANG MILIK NEGARA',
        };

        $paragrafPembuka = $d['jenis_dokumen'] === 'BA_PEMUSNAHAN'
            ? 'PIHAK PERTAMA bersama PIHAK KEDUA menyatakan telah melaksanakan pemusnahan / penghapusan Barang Milik Negara untuk keperluan: <em>' . e($d['keperluan']) . '</em>, dengan rincian sebagai berikut:'
            : 'PIHAK PERTAMA menyerahkan kepada PIHAK KEDUA Barang Milik Negara untuk keperluan: <em>' . e($d['keperluan']) . '</em>, dengan rincian sebagai berikut:';

        $paragrafPenutup = $d['jenis_dokumen'] === 'BA_PEMUSNAHAN'
            ? 'Demikian Berita Acara Pemusnahan / Penghapusan ini dibuat dengan sebenar-benarnya untuk dipergunakan sebagaimana mestinya sesuai ketentuan pengelolaan BMN yang berlaku.'
            : 'PIHAK KEDUA bertanggung jawab penuh atas pemeliharaan, keamanan, dan penggunaan aset sesuai ketentuan pengelolaan BMN yang berlaku.';

        $labelTtdKiri = $d['jenis_dokumen'] === 'BA_PEMUSNAHAN' ? 'PIHAK KEDUA,<br>Saksi / Mengetahui' : 'PIHAK KEDUA,<br>Yang Menerima';
        $labelTtdKanan = $d['jenis_dokumen'] === 'BA_PEMUSNAHAN' ? 'PIHAK PERTAMA,<br>Ketua Tim / Pengelola BMN' : 'PIHAK PERTAMA,<br>Yang Menyerahkan';

        $satkerLine = ! empty($d['satker_nama'])
            ? '<br><span>' . e("[{$d['satker_kode']}] {$d['satker_nama']}") . '</span>'
            : '';

        $rows = '';
        if ($d['barangs']->isEmpty()) {
            $rows = "<tr><td colspan='6' style='text-align:center;color:#666;'>Belum ada rincian aset BMN terlampir.</td></tr>";
        } else {
            foreach ($d['barangs'] as $idx => $item) {
                $no = $idx + 1;
                $merkTipeRaw = trim(($item->merk ?? '') . ' ' . ($item->tipe ?? ''));
                $merkTipeHtml = $merkTipeRaw !== '' ? '<br><small>' . e($merkTipeRaw) . '</small>' : '';
                $rows .= "<tr>
                    <td style='text-align:center'>{$no}</td>
                    <td>" . e($item->kode_barang ?? '-') . "</td>
                    <td style='text-align:center'>" . e($item->nup ?? '-') . "</td>
                    <td>" . e($item->nama_barang ?? '-') . "{$merkTipeHtml}</td>
                    <td style='text-align:center'>" . e($item->kondisi ?? '-') . "</td>
                    <td style='text-align:center'>" . e($item->qr_token ?? '-') . "</td>
                </tr>";
            }
        }

        return "<!DOCTYPE html>
        <html lang='id'>
        <head><meta charset='UTF-8'><style>
            body { font-family: arial, sans-serif; font-size: 11px; line-height: 1.5; color: #111; }
            .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 14px; }
            .title { font-weight: bold; font-size: 13px; text-decoration: underline; text-align: center; margin-top: 10px; }
            .nomor { text-align: center; margin-bottom: 14px; }
            table.aset { width: 100%; border-collapse: collapse; margin: 12px 0; }
            table.aset th, table.aset td { border: 1px solid #333; padding: 6px; font-size: 10px; vertical-align: top; }
            table.aset th { background-color: #f0f4f8; }
            table.ttd { width: 100%; margin-top: 28px; text-align: center; }
        </style></head>
        <body>
            <div class='header'>
                <strong>BADAN PUSAT STATISTIK PROVINSI LAMPUNG</strong>{$satkerLine}<br>
                <small>Sistem Informasi Pengelolaan Barang Milik Negara (GAWI App)</small>
            </div>
            <div class='title'>{$judul}</div>
            <div class='nomor'>Nomor: " . e($d['nomor_surat']) . "</div>
            <p>Pada hari ini tanggal <strong>" . e($d['tanggal_surat']) . "</strong>, kami yang bertanda tangan di bawah ini:</p>
            <p>1. <strong>" . e($d['pihak_pertama_nama']) . "</strong> (NIP. " . e($d['pihak_pertama_nip']) . "), jabatan <em>" . e($d['pihak_pertama_jabatan']) . "</em>, selanjutnya disebut sebagai <strong>PIHAK PERTAMA</strong>.<br>
2. <strong>" . e($d['pihak_kedua_nama']) . "</strong> (NIP. " . e($d['pihak_kedua_nip']) . "), jabatan <em>" . e($d['pihak_kedua_jabatan']) . "</em>, selanjutnya disebut sebagai <strong>PIHAK KEDUA</strong>.</p>
            <p>{$paragrafPembuka}</p>
            <table class='aset'>
                <thead><tr>
                    <th width='5%'>No</th>
                    <th width='18%'>Kode Barang</th>
                    <th width='8%'>NUP</th>
                    <th width='35%'>Nama Barang / Merk & Tipe</th>
                    <th width='14%'>Kondisi</th>
                    <th width='20%'>Kode QR</th>
                </tr></thead>
                <tbody>{$rows}</tbody>
            </table>
            <p>{$paragrafPenutup}</p>
            <table class='ttd'><tr>
                <td width='50%'>{$labelTtdKiri}<br><br><br><br><strong>" . e($d['pihak_kedua_nama']) . "</strong><br>NIP. " . e($d['pihak_kedua_nip']) . "</td>
                <td width='50%'>{$labelTtdKanan}<br><br><br><br><strong>" . e($d['pihak_pertama_nama']) . "</strong><br>NIP. " . e($d['pihak_pertama_nip']) . "</td>
            </tr></table>
        </body></html>";
    }
}