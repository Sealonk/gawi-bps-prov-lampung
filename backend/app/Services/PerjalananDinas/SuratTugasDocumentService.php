<?php

namespace App\Services\PerjalananDinas;

use App\Models\Config;
use App\Models\PerjadinSuratTugas;
use Carbon\Carbon;
use Illuminate\Support\Str;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

/**
 * Service: SuratTugasDocumentService
 *
 * Bertanggung jawab khusus untuk ekspor dan pemformatan dokumen Surat Tugas:
 * 1. Generate Dokumen Word (.docx) berbasis template OpenTBS
 * 2. Generate Dokumen PDF menggunakan library mPDF
 * 3. Generate Template Excel untuk impor data massal
 */
class SuratTugasDocumentService
{
    /**
     * Generate dokumen Word dari template OpenTBS (.docx).
     */
    public function generateWord(string $id): ?array
    {
        $suratTugas = PerjadinSuratTugas::with([
            'satuanKerja.kepalaPegawai', 'permohonan', 'pelaksanas.pegawai', 'pelaksanas.mitra', 'addition',
        ])->find($id);

        if (! $suratTugas) {
            return null;
        }

        $pelaksanas = $suratTugas->pelaksanas ?? collect();
        $jmlPetugas = $pelaksanas->count();
        $templateName = $jmlPetugas > 3
            ? 'surtug-tipe-1c.docx'
            : ($jmlPetugas === 1 ? 'surtug-tipe-1a.docx' : 'surtug-tipe-1b.docx');
        $templatePath = storage_path('app/templates/'.$templateName);

        if (! file_exists($templatePath)) {
            throw new \RuntimeException('Template Surat Tugas not found: '.$templateName);
        }

        $TBS = $this->initOpenTbs($templatePath);
        $pegawaiData = $this->buildPelaksanaRows($pelaksanas, false);
        $TBS->MergeBlock('p', $pegawaiData);

        $ctx = $this->buildSuratDocumentContext($suratTugas);
        if (! empty($ctx['mengingat_list'])) {
            $TBS->MergeBlock('q', $ctx['mengingat_list']);
        }

        $TBS->MergeField('surat', $ctx['word_data']);

        $filename = 'Surat_Tugas_'.Str::slug($suratTugas->no_surat ?? ('ID-'.$suratTugas->id)).'.docx';
        $tempFile = tempnam(sys_get_temp_dir(), 'surtug_');
        $TBS->Show(OPENTBS_FILE, $tempFile);

        return ['temp_file' => $tempFile, 'filename' => $filename];
    }

    /**
     * Generate dokumen PDF Surat Tugas menggunakan mPDF.
     */
    public function generatePdf(string $slug): ?array
    {
        $suratTugas = PerjadinSuratTugas::with([
            'satuanKerja.kepalaPegawai', 'permohonan', 'pelaksanas.pegawai', 'pelaksanas.mitra', 'addition',
        ])->where('slug', $slug)->first();

        if (! $suratTugas) {
            return null;
        }

        $pegawaiData = $this->buildPelaksanaRows($suratTugas->pelaksanas ?? collect(), true);
        $namaList = array_column($pegawaiData, 'nama');
        $jumlahPelaksana = count($namaList);
        $ctx = $this->buildSuratDocumentContext($suratTugas);

        $html = view('pdf.surat_tugas', [
            'surat' => $ctx['pdf_data'],
            'kepadaSingle' => $jumlahPelaksana === 1 ? $namaList[0] : null,
            'kepadaList' => ($jumlahPelaksana > 1 && $jumlahPelaksana <= 3) ? $namaList : [],
            'lampiranPelaksana' => $jumlahPelaksana > 3 ? $pegawaiData : [],
            'format' => $jumlahPelaksana > 3 ? '1c' : ($jumlahPelaksana === 1 ? '1a' : '1b'),
        ])->render();

        $mpdf = $this->createMpdfInstance();
        $mpdf->WriteHTML($html);

        $noSurat = $suratTugas->no_surat ?? ('ID-'.$suratTugas->id);
        $filename = 'Surat Tugas_'.str_replace(['/', '\\'], '-', $noSurat).'.pdf';
        $mpdf->SetTitle($filename);

        return ['mpdf' => $mpdf, 'filename' => $filename];
    }

    /**
     * Buat dan unduh file template impor Excel Surat Tugas.
     */
    public function downloadTemplate(): string
    {
        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();

        $headers = [
            'Kode Satuan Kerja', 'No Surat', 'Tgl Surat', 'Judul', 'Tujuan Kegiatan',
            'Lokasi Tujuan', 'Tgl Berangkat', 'Tgl Pulang', 'Output',
            'Pelaksana Tugas (NIP, pisahkan koma jika >1)', 'Kategori Pelaksana',
            'Pembebanan (Kode Anggaran, kosong jika tanpa)', 'Sumber Anggaran',
            'Tahun Anggaran', 'Menimbang', 'Mengingat (pisahkan koma jika >1)',
        ];

        $exampleRow = [
            '12345', 'B-123/18000/KP.650/2026', '2026-05-01',
            'Surat Tugas Koordinasi Data', 'Koordinasi pengumpulan data statistik di wilayah',
            'Jakarta', '2026-05-03', '2026-05-05', 'Laporan',
            '123456789012345678,987654321098765432', 'organik',
            '521212', 'DIPA-BPS Provinsi', '2026',
            'Dalam rangka pelaksanaan kegiatan...',
            'Undang-Undang Nomor 16 Tahun 1997 tentang Statistik,Peraturan Pemerintah Nomor 51 Tahun 1999',
        ];

        $col = 'A';
        foreach ($headers as $idx => $header) {
            $sheet->setCellValue($col.'1', $header);
            $sheet->getStyle($col.'1')->getFont()->setBold(true);
            $sheet->setCellValue($col.'2', $exampleRow[$idx] ?? '');
            $col++;
        }

        $tempFile = tempnam(sys_get_temp_dir(), 'template_surat_tugas_');
        (new Xlsx($spreadsheet))->save($tempFile);

        return $tempFile;
    }

    private function initOpenTbs(string $templatePath)
    {
        $tbsCorePath = base_path('vendor/tinybutstrong/tinybutstrong/tbs_class.php');
        $tbsPluginPath = base_path('vendor/tinybutstrong/opentbs/tbs_plugin_opentbs.php');

        if (! file_exists($tbsCorePath) || ! file_exists($tbsPluginPath)) {
            throw new \RuntimeException('OpenTBS library not initialized properly.');
        }
        if (! class_exists('clsTinyButStrong')) {
            require_once $tbsCorePath;
            require_once $tbsPluginPath;
        }

        $TBS = new \clsTinyButStrong;
        $TBS->Plugin(-1, 'clsOpenTBS');
        $TBS->NoErr = true;
        $TBS->LoadTemplate($templatePath, OPENTBS_ALREADY_UTF8);

        return $TBS;
    }

    private function createMpdfInstance(): \Mpdf\Mpdf
    {
        $fontDirs = (new \Mpdf\Config\ConfigVariables)->getDefaults()['fontDir'];
        $candidateDirs = array_values(array_filter([
            public_path('fonts'),
            base_path('fonts'),
        ], fn ($dir) => is_dir($dir)));

        $fontCandidates = [
            'arial' => [
                'R' => ['Arial - Regular.ttf', 'arial.ttf', 'Arial.ttf'],
                'B' => ['Arial - Bold.ttf', 'arialbd.ttf', 'Arial-Bold.ttf'],
                'I' => ['Arial - Italic.ttf', 'ariali.ttf', 'Arial-Italic.ttf'],
                'BI' => ['Arial - Bold Italic.ttf', 'arialbi.ttf', 'Arial-BoldItalic.ttf'],
            ],
            'bookmanoldstyle' => [
                'R' => ['BookmanOldStyle - Regular.ttf', 'BOOKOS.TTF', 'bookos.ttf', 'BKMAN.TTF'],
                'B' => ['BookmanOldStyle - Bold.ttf', 'BOOKOSB.TTF', 'bookosb.ttf'],
                'I' => ['BookmanOldStyle - Italic.ttf', 'BOOKOSI.TTF', 'bookosi.ttf'],
                'BI' => ['BookmanOldStyle - Bold Italic.ttf', 'BOOKOSBI.TTF', 'bookosbi.ttf'],
            ],
        ];

        $fontData = (new \Mpdf\Config\FontVariables)->getDefaults()['fontdata'];
        $usedDirs = [];
        $hasBookman = false;

        foreach ($fontCandidates as $family => $variants) {
            $resolved = [];
            foreach ($variants as $variant => $files) {
                foreach ($candidateDirs as $dir) {
                    foreach ($files as $filename) {
                        if (is_file($dir.DIRECTORY_SEPARATOR.$filename)) {
                            $resolved[$variant] = $filename;
                            $usedDirs[$dir] = true;
                            break 2;
                        }
                    }
                }
            }
            if (! empty($resolved['R'])) {
                $fontData[$family] = $resolved;
                if ($family === 'bookmanoldstyle') {
                    $hasBookman = true;
                }
            }
        }

        $fontDirs = array_values(array_unique(array_merge($fontDirs, array_keys($usedDirs))));
        $defaultFont = $hasBookman ? 'bookmanoldstyle' : 'dejavuserif';

        $mpdf = new \Mpdf\Mpdf(['format' => [215, 330], 'fontDir' => $fontDirs, 'fontdata' => $fontData, 'default_font' => $defaultFont, 'list_auto_mode' => 'browser']);
        $mpdf->list_auto_mode = 'browser';

        return $mpdf;
    }

    private function buildPelaksanaRows($pelaksanas, bool $forPdf): array
    {
        $rows = [];
        foreach ($pelaksanas as $p) {
            $tipeLower = strtolower(trim((string) ($p->tipe_pelaksana ?? '')));
            $isStakeholder = $tipeLower === 'stakeholder';

            if ($forPdf) {
                if ($isStakeholder) {
                    $stk = $p->resolveStakeholder();
                    $rows[] = [
                        'nama' => $stk ? (trim((string) ($stk->nama_gelar ?? '')) ?: (trim((string) ($stk->nama ?? '')) ?: '-')) : '-',
                        'nip' => $stk ? (trim((string) ($stk->nip ?? '')) ?: '-') : '-',
                        'jabatan' => trim((string) ($p->jabatan ?? '')) ?: ($stk ? (trim((string) ($stk->jabatan ?? '')) ?: (trim((string) ($stk->nama_instansi ?? '')) ?: '-')) : '-'),
                        'golongan' => trim((string) ($p->pangkat_golongan ?? '')) ?: ($stk ? (trim((string) ($stk->golongan_pangkat ?? '')) ?: '-') : '-'),
                        'pangkat' => '-',
                    ];
                } elseif ($p->pegawai) {
                    $rows[] = [
                        'nama' => trim((string) ($p->pegawai->nama_gelar ?? '')) ?: (trim((string) ($p->pegawai->nama ?? '')) ?: '-'),
                        'nip' => $p->pegawai->nip_baru ?? '-',
                        'jabatan' => $p->pegawai->jabatan ?? '-',
                        'golongan' => $p->pegawai->golongan ?? '-',
                        'pangkat' => $p->pegawai->pangkat ?? '-',
                    ];
                } else {
                    $rows[] = [
                        'nama' => trim((string) ($p->mitra?->nama ?? '')) ?: '-',
                        'nip' => $p->mitra?->nik_nip ?? '-',
                        'jabatan' => $p->mitra ? 'Mitra Statistik' : '-',
                        'golongan' => '-',
                        'pangkat' => '-',
                    ];
                }
                continue;
            }

            if ($isStakeholder) {
                $stk = $p->resolveStakeholder();
                $nip = (string) ($p->nip_nik ?? '-');
                $rows[] = [
                    'nama' => $stk ? (trim((string) ($stk->nama_gelar ?? '')) ?: (trim((string) ($stk->nama ?? '')) ?: '-')) : '-',
                    'nip' => str_starts_with($nip, 'STK-') ? '-' : $nip,
                    'jabatan' => ($p->jabatan && $p->jabatan !== '-') ? $p->jabatan : ($stk ? (trim((string) ($stk->jabatan ?? '')) ?: (trim((string) ($stk->nama_instansi ?? '')) ?: '-')) : '-'),
                    'golongan_pangkat' => ($p->pangkat_golongan && $p->pangkat_golongan !== '-') ? $p->pangkat_golongan : ($stk ? (trim((string) ($stk->golongan_pangkat ?? '')) ?: '-') : '-'),
                ];
                continue;
            }

            $isOrganik = $p->pegawai && $tipeLower === 'organik';
            $nama = $isOrganik
                ? (trim((string) ($p->pegawai->nama_gelar ?? '')) ?: (trim((string) ($p->pegawai->nama ?? '')) ?: '-'))
                : (($p->mitra && $tipeLower === 'mitra') ? (trim((string) ($p->mitra->nama ?? '')) ?: '-') : '-');
            $jabatan = ($p->jabatan && $p->jabatan !== '-') ? $p->jabatan : ($isOrganik ? ($p->pegawai->jabatan ?? '-') : '-');
            $golPangkat = ($p->pangkat_golongan && $p->pangkat_golongan !== '-')
                ? $p->pangkat_golongan
                : ($isOrganik ? ($p->pegawai->pangkat ?? '-').' ('.($p->pegawai->golongan ?? '-').')' : '-');
            $rows[] = ['nama' => $nama, 'nip' => $p->nip_nik ?? '-', 'jabatan' => $jabatan, 'golongan_pangkat' => $golPangkat];
        }

        usort($rows, fn ($a, $b) => strcmp($a['nip'], $b['nip']));
        foreach ($rows as $idx => &$r) {
            $r['no'] = $idx + 1;
        }
        unset($r);

        return $rows;
    }

    private function normalizeList($raw): array
    {
        if ($raw === null) {
            return [];
        }
        $list = is_array($raw) ? $raw : [];
        if (is_string($raw)) {
            $trimmed = trim($raw);
            if ($trimmed === '') {
                return [];
            }
            $decoded = json_decode($trimmed, true);
            $list = (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) ? $decoded : [$trimmed];
        }

        return array_values(array_filter(array_map(
            fn ($item) => is_string($item) ? trim($item) : (isset($item['nama']) && is_string($item['nama']) ? trim($item['nama']) : ''),
            $list
        ), fn ($text) => $text !== '' && $text !== '-'));
    }

    private function buildSuratDocumentContext(PerjadinSuratTugas $suratTugas): array
    {
        $permohonan = $suratTugas->permohonan;
        $addition = $suratTugas->addition;
        $menimbangData = ($addition && $addition->menimbang !== null) ? $addition->menimbang : ($permohonan?->menimbang);
        $menimbangItems = is_array($menimbangData) ? $menimbangData : (empty($menimbangData) ? [] : [$menimbangData]);
        $menimbangText = $menimbangItems[0] ?? '-';

        $defaultMengingat = $this->normalizeList(Config::getValue('SURTUG_MENGINGAT', $suratTugas->satuan_kerja_kode, []));
        $additionMengingat = $this->normalizeList($addition?->mengingat);
        $dynamicMengingat = ! empty($additionMengingat) ? $additionMengingat : $this->normalizeList($permohonan?->mengingat);

        $seen = [];
        $mengingatItems = [];
        foreach (array_merge($defaultMengingat, $dynamicMengingat) as $t) {
            $text = is_string($t) ? trim($t) : '';
            $k = mb_strtolower($text);
            if ($text !== '' && $text !== '-' && ! isset($seen[$k])) {
                $seen[$k] = true;
                $mengingatItems[] = $text;
            }
        }

        $mengingatList = array_map(fn ($text) => ['nama' => $text], $mengingatItems);
        $mengingatText = count($mengingatItems) > 0
            ? implode("\n", array_map(fn ($t, $i) => ($i + 1).'. '.$t, $mengingatItems, array_keys($mengingatItems)))
            : '-';

        $tglSurat = $suratTugas->tgl_surat ? Carbon::parse($suratTugas->tgl_surat)->locale('id')->isoFormat('D MMMM Y') : '......................';
        $pembebananText = ($suratTugas->sumber_anggaran ?? 'Tanpa pembebanan anggaran').($suratTugas->kode_anggaran ? ' / '.$suratTugas->kode_anggaran : '');

        $tanggalKegiatanFull = null;
        if ($suratTugas->tgl_berangkat && $suratTugas->tgl_pulang) {
            $mulai = Carbon::parse($suratTugas->tgl_berangkat)->locale('id')->isoFormat('D MMMM Y');
            $selesai = Carbon::parse($suratTugas->tgl_pulang)->locale('id')->isoFormat('D MMMM Y');
            $tanggalKegiatanFull = $mulai === $selesai ? $mulai : ($mulai.' s.d '.$selesai);
        }

        $satker = $suratTugas->satuanKerja;
        $unitKerja = $satker ? trim(preg_replace('/\bBPS\b/i', '', $satker->nama)) : 'BPS';
        $ibukota = $satker?->ibukota ?? 'Bandar Lampung';
        $kepala = $satker?->kepalaPegawai;
        $kepalaNama = $kepala ? ($kepala->nama ?? $kepala->nama_gelar) : '-';
        $kepalaJabatan = $kepala?->jabatan ?? '';
        $atasNama = ($kepala && $kepalaJabatan !== '' && mb_strpos(mb_strtolower($kepalaJabatan), 'kepala bps') === false) ? 'a.n.' : '';

        $tujuanLokasi = $suratTugas->lokasi_tujuan ?? '-';
        $lokasiLower = mb_strtolower($tujuanLokasi);
        $preposisi = (str_contains($lokasiLower, 'online') || str_contains($lokasiLower, 'daring') || str_contains($lokasiLower, 'hybrid')) ? ' secara ' : ' ke ';
        $untukSurat = ($suratTugas->tujuan_kegiatan ?? '-').$preposisi.$tujuanLokasi.($tanggalKegiatanFull ? ' pada '.$tanggalKegiatanFull.'.' : '');

        $pdfData = [
            'no_surat' => $suratTugas->no_surat, 'menimbang_surat' => $menimbangText,
            'mengingat_surat' => $mengingatList, 'pembebanan_surat' => $pembebananText,
            'untuk_surat' => $untukSurat, 'tujuan' => $untukSurat, 'tgl_surat' => $tglSurat,
            'lokasi' => $tujuanLokasi, 'tanggal_kegiatan' => $tanggalKegiatanFull ?? '-',
            'lama_hari' => $suratTugas->lama_hari ?? '-', 'unit_kerja' => $unitKerja,
            'unit_kerja_kop' => strtoupper($unitKerja), 'ibukota' => $ibukota,
            'nama_kepala' => $kepalaNama ?? '-', 'atas_nama' => $atasNama,
        ];

        return [
            'mengingat_list' => $mengingatList,
            'pdf_data' => $pdfData,
            'word_data' => array_merge($pdfData, [
                'nomor_surat_tugas' => $suratTugas->no_surat, 'menimbang' => $menimbangText,
                'mengingat' => $mengingatText, 'tanggal_surat' => $tglSurat,
                'kop_surat' => $unitKerja, 'kepala_bps' => $kepalaNama ?? '-',
            ]),
        ];
    }
}
