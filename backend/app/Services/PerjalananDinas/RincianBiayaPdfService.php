<?php

namespace App\Services\PerjalananDinas;

use App\Models\BankAccount;
use App\Models\Pegawai;
use App\Models\PerjadinJabatan;
use App\Models\PerjadinLaporan;
use App\Models\Pok;
use Carbon\Carbon;
use Illuminate\Support\Str;

/**
 * Service Layer untuk pembuatan PDF Rincian Biaya & Form SPD Perjalanan Dinas.
 */
class RincianBiayaPdfService
{
    /**
     * Render PDF Rincian Biaya untuk pelaksana tertentu.
     */
    public function renderSinglePelaksanaPdf(PerjadinLaporan $laporan, $pelaksana, array $extraData = []): array
    {
        $data = $this->buildRincianPdfData($laporan, $pelaksana, $extraData);
        $html = view('pdf.rincian_biaya', ['data' => $data])->render();

        $mpdf = \App\Support\MpdfFactory::make([
            'format' => 'A4',
            'margin_top' => 15,
            'margin_bottom' => 15,
            'margin_left' => 15,
            'margin_right' => 15,
        ]);
        $mpdf->WriteHTML($html);

        $filename = $this->pelaksanaPdfFileName($laporan, $pelaksana);
        $pdfBytes = $mpdf->Output('', \Mpdf\Output\Destination::STRING_RETURN);

        return [
            'content' => $pdfBytes,
            'filename' => $filename,
        ];
    }

    public function buildRincianPdfData(PerjadinLaporan $laporan, $pelaksana, array $extraData = []): array
    {
        $surat = $laporan->suratTugas;
        $satker = $surat ? $surat->satuanKerja : null;
        $ibukota = $satker ? ($satker->ibukota ?? 'Bandar Lampung') : 'Bandar Lampung';

        $pegawai = $pelaksana ? $pelaksana->pegawai : null;
        $mitra = $pelaksana ? $pelaksana->mitra : null;
        $rincianItems = $laporan->rincianBiayas ?? collect();
        if ($pelaksana) {
            $rincianItems = $rincianItems->where('pelaksana_id', $pelaksana->id)->values();
        }

        $bankAccount = null;
        if ($pegawai && $pegawai->nip_baru) {
            $bankAccount = BankAccount::where('nip_baru', $pegawai->nip_baru)->first();
        } elseif ($mitra && $mitra->nik_nip) {
            $bankAccount = BankAccount::where('nik_nip', $mitra->nik_nip)->first();
        }

        $tahun = $surat && $surat->tgl_surat ? Carbon::parse($surat->tgl_surat)->year : ($surat ? $surat->created_at->year : date('Y'));
        $jabatan = null;
        if ($satker) {
            $jabatan = PerjadinJabatan::with(['ppkPpis', 'ppkDukman', 'bendahara'])
                ->where('satuan_kerja_kode', $satker->kode)
                ->where('tahun', $tahun)
                ->where('status', true)
                ->first();
        }

        if ($jabatan) {
            $kodeAnggaran = $surat ? ($surat->kode_anggaran ?? '') : '';
            if (str_contains($kodeAnggaran, 'GG')) {
                $ppk = $jabatan->ppkPpis;
            } elseif (str_contains($kodeAnggaran, 'WA')) {
                $ppk = $jabatan->ppkDukman;
            } else {
                $ppk = $jabatan->ppkPpis ?? $jabatan->ppkDukman;
            }
            $bendahara = $jabatan->bendahara;
        } else {
            $bendahara = null;
            if ($satker) {
                $bendahara = Pegawai::where('satuan_kerja_kode', $satker->kode)
                    ->where('status', true)
                    ->where(function ($q) {
                        $q->where('jabatan', 'like', '%bendahara%')
                            ->orWhere('jabatan', 'like', '%pengeluaran%');
                    })
                    ->orderBy('nip_baru')
                    ->first();
            }
            $ppk = $satker ? $satker->kepalaPegawai : null;
        }

        $amounts = $this->mapRincianAmounts($rincianItems);
        $total = (float) $rincianItems->sum('biaya');
        $storedSpd = $pelaksana ? $pelaksana->getSpdPayload() : [];
        $resolvedSpdNo = trim((string) ($extraData['spd_no'] ?? '')) ?: ($storedSpd['no'] ?: null);
        $resolvedSpdTanggal = trim((string) ($extraData['spd_tanggal'] ?? '')) ?: ($storedSpd['tgl'] ?: null);

        $tglSurat = $surat && $surat->tgl_surat
            ? Carbon::parse($surat->tgl_surat)->locale('id')->isoFormat('D MMMM Y')
            : '-';

        if ($resolvedSpdTanggal) {
            $tglSurat = Carbon::parse($resolvedSpdTanggal)->locale('id')->isoFormat('D MMMM Y');
        }

        $tglBerangkat = $surat && $surat->tgl_berangkat ? Carbon::parse($surat->tgl_berangkat)->locale('id')->isoFormat('D MMMM Y') : '-';
        $tglPulang = $surat && $surat->tgl_pulang ? Carbon::parse($surat->tgl_pulang)->locale('id')->isoFormat('D MMMM Y') : '-';
        $tglLaporan = $laporan->updated_at ? Carbon::parse($laporan->updated_at)->locale('id')->isoFormat('D MMMM Y') : Carbon::now()->locale('id')->isoFormat('D MMMM Y');
        $tglCetak = Carbon::now()->locale('id')->isoFormat('D MMMM Y');
        $tujuan = $laporan->suratTugas->lokasi_tujuan ?? '-';

        // Daftar Pengeluaran Riil (DPR):
        // - Penginapan 30% selalu masuk DPR
        // - Transport / E-Toll / item lainnya hanya masuk DPR apabila dicentang (is_dpr = true)
        $pengeluaranRiilRaw = $rincianItems->filter(function ($item) {
            $jenis = (string) ($item->jenis_biaya ?? '');
            if ($jenis === 'Penginapan 30%') {
                return (float) ($item->biaya ?? 0) > 0;
            }

            return (bool) ($item->is_dpr ?? false) && (float) ($item->biaya ?? 0) > 0;
        });

        $pengeluaranRiil = $pengeluaranRiilRaw->groupBy('jenis_biaya')
            ->sortBy(fn ($items, $jenis) => $jenis === 'Penginapan 30%' ? 2 : (stripos((string) $jenis, 'transport') !== false ? 0 : 1))
            ->map(function ($items, $jenis) use ($ibukota, $tujuan) {
                $uraian = (string) $jenis;
                if (stripos($uraian, 'transport') !== false) {
                    $first = $items->first();
                    $ket = $first ? trim((string) ($first->keterangan ?? '')) : '';
                    if ($ket !== '') {
                        $parts = array_values(array_filter(array_map(fn ($v) => trim((string) $v), preg_split('/\s*-\s*/', $ket) ?: []), fn ($v) => $v !== ''));
                        if (count($parts) === 2) {
                            $ket = $parts[0].' ke '.$parts[1];
                        }
                    }
                    $uraian = $ket !== '' ? 'Biaya transport dari '.$ket : "Biaya transport dari {$ibukota} ke {$tujuan} (PP)";
                } elseif (stripos($uraian, 'tol') !== false) {
                    $first = $items->first();
                    $ket = $first ? trim((string) ($first->keterangan ?? '')) : '';
                    $uraian = $ket !== '' ? "Biaya E-Toll ({$ket})" : 'Biaya E-Toll';
                }

                return ['uraian' => $uraian, 'jumlah' => (float) $items->sum('biaya')];
            })
            ->values()
            ->all();

        $programName = null;
        if ($surat && $surat->kode_anggaran) {
            $kodeAnggaran = $surat->kode_anggaran;
            $kodeProgram = str_contains($kodeAnggaran, 'GG') ? 'GG' : (str_contains($kodeAnggaran, 'WA') ? 'WA' : (explode('.', $kodeAnggaran)[0] ?? null));
            if ($kodeProgram) {
                $pok = Pok::where('kode_program', 'like', "%{$kodeProgram}%")
                    ->where('satuan_kerja_kode', $satker?->kode)
                    ->where('tahun_anggaran', $tahun)
                    ->first();
                if ($pok) {
                    $programName = $pok->nama_program;
                }
            }
        }

        return [
            'ibukota' => $ibukota,
            'tgl_laporan' => $tglLaporan,
            'tanggal_cetak' => $tglCetak,
            'surat_no' => $resolvedSpdNo ?? ($surat ? ($surat->no_surat ?? '-') : '-'),
            'surat_tanggal' => $tglSurat,
            'spd_no' => $resolvedSpdNo,
            'spd_tanggal' => $tglSurat,
            'tanggal_berangkat' => $tglBerangkat,
            'tanggal_pulang' => $tglPulang,
            'tujuan_kegiatan' => $surat ? ($surat->tujuan_kegiatan ?? '-') : '-',
            'lokasi_tujuan' => $tujuan,
            'lama_hari' => $surat ? ($surat->lama_hari ?? '-') : '-',
            'pegawai_nama' => $pegawai ? ($pegawai->nama_gelar ?? $pegawai->nama ?? '-') : ($mitra ? ($mitra->nama ?? '-') : '-'),
            'pegawai_nip' => $pelaksana ? ($pelaksana->nip_nik ?? '-') : '-',
            'pegawai_jabatan' => $pelaksana ? ($pelaksana->jabatan ?? ($pegawai ? ($pegawai->jabatan ?? ($mitra ? ($mitra->jabatan ?? '-') : '-')) : ($mitra ? ($mitra->jabatan ?? '-') : '-'))) : '-',
            'pegawai_golongan' => $pelaksana ? ($pelaksana->pangkat_golongan ?? ($pegawai ? ($pegawai->golongan ?? '-') : '-')) : '-',
            'pegawai_satker' => $pelaksana && $pelaksana->satuanKerjaSnapshot ? ($pelaksana->satuanKerjaSnapshot->nama ?? '-') : ($satker ? ($satker->nama ?? '-') : '-'),
            'pegawai_bank' => $bankAccount ? ($bankAccount->nama_bank ?? '-') : '-',
            'pegawai_no_rek' => $bankAccount ? ($bankAccount->no_rekening ?? '-') : '-',
            'pegawai_nama_rek' => $bankAccount ? ($bankAccount->nama_rekening ?? '-') : '-',
            'ppk_nama' => $ppk ? ($ppk->nama_gelar ?? $ppk->nama ?? '-') : '-',
            'ppk_nip' => $ppk ? ($ppk->nip_baru ?? '-') : '-',
            'bendahara_nama' => $bendahara ? ($bendahara->nama_gelar ?? $bendahara->nama ?? '-') : '-',
            'bendahara_nip' => $bendahara ? ($bendahara->nip_baru ?? '-') : '-',
            'total' => $total,
            'total_terbilang' => $this->formatTerbilangRupiah($total),
            'amounts' => $amounts,
            'pengeluaran_riil' => $pengeluaranRiil,
            'logo_path' => public_path('logo.png'),
            'program_nama' => $programName,
        ];
    }

    public function pelaksanaPdfFileName(PerjadinLaporan $laporan, $pelaksana): string
    {
        $surat = $laporan->suratTugas;
        $noSurat = $surat ? ($surat->no_surat ?? ('ID-'.$surat->id)) : ('laporan-'.$laporan->id);
        $safeNoSurat = $this->safeFilenamePart($noSurat);

        $pegawai = $pelaksana ? $pelaksana->pegawai : null;
        $mitra = $pelaksana ? $pelaksana->mitra : null;
        $nama = $pegawai ? ($pegawai->nama_gelar ?? $pegawai->nama) : ($mitra ? $mitra->nama : null);
        $safeNama = $this->safeFilenamePart($nama ?: ('pelaksana-'.$pelaksana->id));

        return 'Rincian Biaya-'.$safeNoSurat.'-'.$safeNama.'.pdf';
    }

    private function safeFilenamePart(string $value): string
    {
        $v = trim($value);
        if ($v === '') return 'unknown';
        $v = Str::ascii($v);
        $v = preg_replace('/[^A-Za-z0-9._-]+/', '_', $v);
        $v = trim((string) $v, '._-');
        return $v !== '' ? $v : 'unknown';
    }

    private function mapRincianAmounts($items): array
    {
        $result = [
            'tiket_pesawat' => ['jumlah' => null, 'satuan' => null, 'biaya' => 0.0],
            'kapal_kereta' => ['jumlah' => null, 'satuan' => null, 'biaya' => 0.0],
            'uang_representatif' => ['jumlah' => null, 'satuan' => null, 'biaya' => 0.0],
            'transport_taksi' => ['jumlah' => null, 'satuan' => null, 'biaya' => 0.0],
            'uang_harian' => ['jumlah' => null, 'satuan' => null, 'biaya' => 0.0],
            'fullboard' => ['jumlah' => null, 'satuan' => null, 'biaya' => 0.0],
            'penginapan' => ['jumlah' => null, 'satuan' => null, 'biaya' => 0.0],
            'penginapan_30' => ['jumlah' => null, 'satuan' => null, 'biaya' => 0.0],
            'etoll' => ['jumlah' => null, 'satuan' => null, 'biaya' => 0.0],
        ];

        foreach ($items as $item) {
            $jenis = (string) ($item->jenis_biaya ?? '');
            $key = match ($jenis) {
                'Tiket Pesawat' => 'tiket_pesawat',
                'Kapal/Kereta' => 'kapal_kereta',
                'E-Toll' => 'etoll',
                'Uang Representatif' => 'uang_representatif',
                'Transport/Taksi Bandara' => 'transport_taksi',
                'Uang Harian Selama' => 'uang_harian',
                'Uang Harian Fullboard/Fullday/Halfday' => 'fullboard',
                'Penginapan 30%' => 'penginapan_30',
                'Penginapan' => 'penginapan',
                default => null,
            };

            if (! $key) {
                $lower = mb_strtolower($jenis);
                if (str_contains($lower, 'tiket') && str_contains($lower, 'pesawat')) $key = 'tiket_pesawat';
                elseif (str_contains($lower, 'kapal') || str_contains($lower, 'kereta')) $key = 'kapal_kereta';
                elseif (str_contains($lower, 'toll') || str_contains($lower, 'etoll')) $key = 'etoll';
                elseif (str_contains($lower, 'representatif')) $key = 'uang_representatif';
                elseif (str_contains($lower, 'taksi') || str_contains($lower, 'transport') || str_contains($lower, 'transportasi')) $key = 'transport_taksi';
                elseif (str_contains($lower, 'harian') && ! str_contains($lower, 'full')) $key = 'uang_harian';
                elseif (str_contains($lower, 'full') || str_contains($lower, 'day') || str_contains($lower, 'board')) $key = 'fullboard';
                elseif (str_contains($lower, '30%')) $key = 'penginapan_30';
                elseif (str_contains($lower, 'inap')) $key = 'penginapan';
            }

            if (! $key) continue;

            $result[$key]['biaya'] += (float) $item->biaya;
            if ($result[$key]['jumlah'] === null && $item->jumlah !== null) $result[$key]['jumlah'] = (int) $item->jumlah;
            if ($result[$key]['satuan'] === null && $item->satuan !== null) $result[$key]['satuan'] = (float) $item->satuan;
        }

        return $result;
    }

    private function formatTerbilangRupiah(float $amount): string
    {
        $int = (int) round($amount, 0);
        $words = trim($this->terbilang($int));
        return ucwords($words !== '' ? $words : 'nol').' Rupiah';
    }

    private function terbilang(int $nilai): string
    {
        $nilai = abs($nilai);
        $huruf = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
        if ($nilai < 12) return $huruf[$nilai];
        if ($nilai < 20) return $this->terbilang($nilai - 10).' belas';
        if ($nilai < 100) return $this->terbilang((int) floor($nilai / 10)).' puluh '.$this->terbilang($nilai % 10);
        if ($nilai < 200) return 'seratus '.$this->terbilang($nilai - 100);
        if ($nilai < 1000) return $this->terbilang((int) floor($nilai / 100)).' ratus '.$this->terbilang($nilai % 100);
        if ($nilai < 2000) return 'seribu '.$this->terbilang($nilai - 1000);
        if ($nilai < 1000000) return $this->terbilang((int) floor($nilai / 1000)).' ribu '.$this->terbilang($nilai % 1000);
        if ($nilai < 1000000000) return $this->terbilang((int) floor($nilai / 1000000)).' juta '.$this->terbilang($nilai % 1000000);
        if ($nilai < 1000000000000) return $this->terbilang((int) floor($nilai / 1000000000)).' miliar '.$this->terbilang($nilai % 1000000000);
        return $this->terbilang((int) floor($nilai / 1000000000000)).' triliun '.$this->terbilang($nilai % 1000000000000);
    }
}
