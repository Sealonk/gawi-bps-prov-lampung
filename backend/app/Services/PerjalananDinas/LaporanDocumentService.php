<?php

namespace App\Services\PerjalananDinas;

use App\Models\PerjadinLaporan;
use Carbon\Carbon;
use Illuminate\Support\Facades\Storage;

/**
 * Service Layer: LaporanDocumentService
 *
 * Bertanggung jawab khusus untuk rendering dan ekspor dokumen Laporan Perjalanan Dinas:
 * Word (.docx via OpenTBS) dan PDF (via mPDF). Pemformatan Slate/HTML didelegasikan
 * ke SlateRichTextFormatter.
 */
class LaporanDocumentService
{
    protected SlateRichTextFormatter $formatter;

    public function __construct(?SlateRichTextFormatter $formatter = null)
    {
        $this->formatter = $formatter ?? new SlateRichTextFormatter;
    }

    /**
     * Generate dokumen Word Laporan Perjalanan Dinas menggunakan OpenTBS.
     */
    public function generateWord(PerjadinLaporan $laporan): array
    {
        $suratTugas = $laporan->suratTugas;
        $pelaksanas = $suratTugas->pelaksanas->filter(fn ($p) => $p->status_kehadiran == 1);

        $templateName = $pelaksanas->count() <= 1 ? 'laporan-perjadin-1a.docx' : 'laporan-perjadin-1b.docx';
        $templatePath = storage_path('app/templates/'.$templateName);
        if (! file_exists($templatePath) && file_exists(storage_path('app/templates/laporan-perjadin-1a.docx'))) {
            $templatePath = storage_path('app/templates/laporan-perjadin-1a.docx');
        }

        $TBS = $this->initializeTBS();
        if (! $TBS) {
            throw new \RuntimeException('TBS library not loaded');
        }
        $TBS->LoadTemplate($templatePath, OPENTBS_ALREADY_UTF8);

        $dates = $this->formatLaporanDates($suratTugas->tgl_surat, $suratTugas, $laporan);
        $ketuaTim = $laporan->ketuaTim;
        $fotos = $laporan->fotos;
        $dummyImage = storage_path('app/templates/dummy.png');

        [$foto1, $caption1] = $this->resolveWordFoto($fotos[0] ?? null, $dummyImage);
        [$foto2, $caption2] = $this->resolveWordFoto($fotos[1] ?? null, $dummyImage);

        $this->applyWordPictureSameHeight($TBS, ['laporan.foto1', 'var.foto1'], $foto1);
        $this->applyWordPictureSameHeight($TBS, ['laporan.foto2', 'var.foto2'], $foto2);

        $firstPelaksana = $pelaksanas->first();
        $namaPelaksana = $firstPelaksana ? $firstPelaksana->resolveNama() : '-';
        $lokasiPelaksanaan = $firstPelaksana
            ? ($firstPelaksana->lokasi_tujuan ?? ($suratTugas->lokasi_tujuan ?? '-'))
            : '-';

        $laporanData = [
            'dasar_pelaksanaan' => $laporan->dasar_pelaksanaan ?? '-',
            'no_surat' => $suratTugas->no_surat,
            'tgl_surat' => $dates['tglSurat'],
            'jml_hari' => $suratTugas->lama_hari ?? '-',
            'tgl_mulai' => $dates['tglMulai'],
            'tujuan_pelaksanaan' => $this->formatter->cleanHtmlForWord($suratTugas->tujuan_kegiatan),
            'agenda' => $this->formatter->formatRichTextForWord($laporan->agenda),
            'nama_pelaksana' => $namaPelaksana,
            'lokasi_pelaksanaan' => $lokasiPelaksanaan,
            'waktu_pelaksanaan' => $dates['waktuPelaksanaan'],
            'sumber_anggaran' => $this->formatSumberAnggaran($suratTugas),
            'caption1' => $caption1,
            'caption2' => $caption2,
            'ibukota' => $suratTugas->satuanKerja->ibukota ?? 'Bandar Lampung',
            'tgl_laporan' => $dates['tglLaporan'],
            'nama_tim' => $ketuaTim && $ketuaTim->timKerja ? $ketuaTim->timKerja->nama : '-',
            'nama_ketua_tim' => $ketuaTim ? ($ketuaTim->nama_gelar ?? $ketuaTim->nama) : '-',
            'nip_ketua_tim' => $ketuaTim ? $ketuaTim->nip_baru : '-',
        ];

        $TBS->MergeField('laporan', $laporanData);
        $TBS->MergeField('var', $laporanData);
        $TBS->VarRef = ['foto1' => $foto1, 'foto2' => $foto2];

        $safeNoSurat = str_replace(['/', '\\'], '-', $suratTugas->no_surat ?? ('ID-'.$suratTugas->id));
        $tempFile = tempnam(sys_get_temp_dir(), 'laporan_');
        $TBS->Show(OPENTBS_FILE, $tempFile);

        return ['temp_file' => $tempFile, 'filename' => 'Laporan_'.$safeNoSurat.'.docx'];
    }

    /**
     * Generate dokumen PDF Laporan Perjalanan Dinas menggunakan mPDF.
     */
    public function generatePdf(PerjadinLaporan $laporan): array
    {
        $suratTugas = $laporan->suratTugas;
        $pelaksanas = $suratTugas->pelaksanas->filter(fn ($p) => $p->status_kehadiran == 1);
        $dates = $this->formatLaporanDates($suratTugas->created_at, $suratTugas, $laporan);
        $ketuaTim = $laporan->ketuaTim;

        $uploader = app(\App\Services\UploaderStorageService::class);
        $fotoData = [];
        foreach ($laporan->fotos as $foto) {
            $localPath = $uploader->ensureLocalPath($foto->file_path);
            if ($localPath) {
                $fotoData[] = [
                    'path' => $localPath,
                    'caption' => $foto->caption,
                ];
            }
        }

        $html = view('pdf.laporan-perjadin', [
            'laporan' => $laporan,
            'suratTugas' => $suratTugas,
            'pelaksanas' => $pelaksanas,
            'tglSurat' => $dates['tglSurat'],
            'tglMulai' => $dates['tglMulai'],
            'tglSelesai' => $dates['tglSelesai'],
            'tglLaporan' => $dates['tglLaporan'],
            'waktuPelaksanaan' => $dates['waktuPelaksanaan'],
            'ibukota' => $suratTugas->satuanKerja->ibukota ?? 'Bandar Lampung',
            'namaTim' => $ketuaTim && $ketuaTim->ketuaTimKerja ? $ketuaTim->ketuaTimKerja->nama : '-',
            'namaKetuaTim' => $ketuaTim ? ($ketuaTim->nama_gelar ?? $ketuaTim->nama) : '-',
            'nipKetuaTim' => $ketuaTim ? $ketuaTim->nip_baru : '-',
            'fotos' => $fotoData,
            'agendaHtml' => $this->sanitizeListHtml($this->slateToHtml($laporan->agenda)),
            'sumberAnggaran' => $this->formatSumberAnggaran($suratTugas),
        ])->render();

        $tempDir = storage_path('app/temp/mpdf');
        if (! file_exists($tempDir)) {
            mkdir($tempDir, 0755, true);
        }

        $mpdf = \App\Support\MpdfFactory::make([
            'margin_bottom' => 25,
            'tempDir' => $tempDir,
        ]);

        $generatedAt = Carbon::now()->locale('id')->isoFormat('D MMMM Y HH:mm:ss');
        $mpdf->SetHTMLFooter('<table width="100%" style="border-top: 1px solid #000000; font-size: 9pt;"><tr><td width="80%" style="text-align: left;">Laporan ini di-generate oleh GAWI pada '.$generatedAt.' WIB</td><td width="20%" style="text-align: right;">{PAGENO} / {nbpg}</td></tr></table>');
        $mpdf->WriteHTML($html);

        $safeNoSurat = str_replace(['/', '\\'], '-', $suratTugas->no_surat ?? ('ID-'.$suratTugas->id));
        $filename = 'Laporan_'.$safeNoSurat.'.pdf';
        $mpdf->SetTitle($filename);

        return ['mpdf' => $mpdf, 'filename' => $filename];
    }

    public function sanitizeListHtml(string $html): string
    {
        return $this->formatter->sanitizeListHtml($html);
    }

    public function slateToHtml($value): string
    {
        return $this->formatter->slateToHtml($value);
    }

    private function formatLaporanDates($tglSuratSource, $suratTugas, PerjadinLaporan $laporan): array
    {
        $fmt = fn ($d) => $d ? Carbon::parse($d)->locale('id')->isoFormat('D MMMM Y') : '-';
        $tglMulai = $fmt($suratTugas->tgl_berangkat);
        $tglSelesai = $fmt($suratTugas->tgl_pulang);

        return [
            'tglSurat' => $fmt($tglSuratSource),
            'tglMulai' => $tglMulai,
            'tglSelesai' => $tglSelesai,
            'tglLaporan' => $fmt($laporan->updated_at),
            'waktuPelaksanaan' => $tglMulai === $tglSelesai ? $tglMulai : $tglMulai.' s.d. '.$tglSelesai,
        ];
    }

    private function formatSumberAnggaran($suratTugas): string
    {
        $sumber = $suratTugas->sumber_anggaran;
        if ($suratTugas->kode_anggaran) {
            $sumber = trim(($sumber ?? '').' / '.$suratTugas->kode_anggaran);
        }

        return $sumber ?: '-';
    }

    private function resolveWordFoto($foto, string $dummyImage): array
    {
        if ($foto && $foto->file_path) {
            $localPath = app(\App\Services\UploaderStorageService::class)->ensureLocalPath($foto->file_path);
            if ($localPath) {
                return [$localPath, $foto->caption ?? ''];
            }
        }

        return [$dummyImage, ''];
    }

    private function initializeTBS()
    {
        $tbsCorePath = base_path('vendor/tinybutstrong/tinybutstrong/tbs_class.php');
        $tbsPluginPath = base_path('vendor/tinybutstrong/opentbs/tbs_plugin_opentbs.php');

        if (! class_exists('clsTinyButStrong')) {
            if (! file_exists($tbsCorePath) || ! file_exists($tbsPluginPath)) {
                return false;
            }
            require_once $tbsCorePath;
            require_once $tbsPluginPath;
        }

        $TBS = new \clsTinyButStrong;
        $TBS->Plugin(TBS_INSTALL, defined('OPENTBS_PLUGIN') ? OPENTBS_PLUGIN : 'clsOpenTBS');
        $TBS->NoErr = false;

        return $TBS;
    }

    private function applyWordPictureSameHeight($TBS, array $pictureRefs, string $picturePath): void
    {
        if (! defined('OPENTBS_CHANGE_PICTURE') || $picturePath === '') {
            return;
        }
        foreach ($pictureRefs as $ref) {
            try {
                $TBS->Plugin(OPENTBS_CHANGE_PICTURE, $ref, $picturePath, ['adjust' => 'sameheight']);
            } catch (\Throwable $e) {
            }
        }
    }
}
