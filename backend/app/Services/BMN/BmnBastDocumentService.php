<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnPengajuan;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnReferensi;
use App\Support\MpdfFactory;
use Mpdf\Output\Destination;

/** Berita Acara Serah Terima (BAST) dalam bentuk PDF, disusun dari data pengajuan yang disetujui. */
class BmnBastDocumentService
{
    private const KALIMAT = [
        BmnReferensi::PEMINJAMAN => 'untuk dipakai sementara dan dikembalikan dalam kondisi baik',
        BmnReferensi::PENGEMBALIAN => 'sebagai pengembalian barang pinjaman',
        BmnReferensi::PENYERAHAN => 'untuk dipakai secara tetap',
    ];

    /** @return array{nama: string, isi: string} */
    public function buat(int $pengajuanId, BmnAkses $akses): array
    {
        $pengajuan = BmnPengajuan::terlihatOleh($akses)->with(['barangs', 'satuanKerja:kode,nama'])->find($pengajuanId)
            ?? throw BmnException::tidakDitemukan('Pengajuan');
        if (! $pengajuan->bast_nomor || ! isset(self::KALIMAT[$pengajuan->jenis_pengajuan])) {
            throw new BmnException('BAST tersedia setelah pengajuan serah terima disetujui.');
        }

        [$pertama, $kedua] = $this->pihak($pengajuan);
        $mpdf = MpdfFactory::make(['format' => 'A4', 'margin_left' => 20, 'margin_right' => 20, 'margin_top' => 18, 'margin_bottom' => 18]);
        $mpdf->SetTitle("BAST {$pengajuan->bast_nomor}");
        $mpdf->WriteHTML(view('pdf.bmn_bast', [
            'pengajuan' => $pengajuan,
            'kalimat' => self::KALIMAT[$pengajuan->jenis_pengajuan],
            'pertama' => $pertama,
            'kedua' => $kedua,
        ])->render());

        return [
            'nama' => self::namaFile($pengajuan->bast_nomor),
            'isi' => $mpdf->Output('', Destination::STRING_RETURN),
        ];
    }

    /** Nomor BAST memuat `/`, yang tidak boleh ada pada nama file. */
    public static function namaFile(string $nomor): string
    {
        $aman = trim((string) preg_replace('/[^A-Za-z0-9_]+/', '-', $nomor), '-') ?: 'dokumen';

        return (str_starts_with(strtoupper($aman), 'BAST') ? $aman : "BAST-{$aman}").'.pdf';
    }

    /** Pihak yang menyerahkan, lalu pihak yang menerima. */
    private function pihak(BmnPengajuan $p): array
    {
        $admin = ['nama' => $p->disetujui_oleh, 'nip' => $p->disetujui_nip, 'jabatan' => 'Pengelola BMN'];
        $pemohon = ['nama' => $p->pemohon_nama, 'nip' => $p->pemohon_nip_baru, 'jabatan' => 'Pegawai'];

        return match ($p->jenis_pengajuan) {
            BmnReferensi::PENGEMBALIAN => [$pemohon, $admin],
            BmnReferensi::PENYERAHAN => [$admin, ['nama' => $p->target_pemegang_nama, 'nip' => $p->target_pemegang_nip, 'jabatan' => 'Pegawai']],
            default => [$admin, $pemohon],
        };
    }
}
