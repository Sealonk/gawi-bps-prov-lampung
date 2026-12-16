<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Rincian Biaya</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            font-size: 11pt !important;
            line-height: 1.4;
        }
        * {
            font-size: 11pt !important;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .text-bold { font-weight: bold; }
        .underline { text-decoration: underline; }
        table { border-collapse: collapse; width: 100%; }
        td, th { vertical-align: top; padding: 4px; }
        .table-bordered td, .table-bordered th { border: 1px solid #000; }
        .table-main { border-collapse: collapse; width: 100%; border: 1pt solid #000; }
        .table-main td, .table-main th { border-left: 1pt solid #000; border-right: 1pt solid #000; padding: 4px; vertical-align: top; }
        .table-main th { border-top: 1pt solid #000; border-bottom: 1pt solid #000; }
        .border-top td, .border-top th { border-top: 1pt solid #000 !important; }
        .border-bottom td, .border-bottom th { border-bottom: 1pt solid #000 !important; }
        .border-top { border-top: 1pt solid #000 !important; }
        .border-bottom { border-bottom: 1pt solid #000 !important; }
        .no-padding td, .no-padding th { padding: 2px 4px; }
        .kop-logo { height: 60px; }
        .mt-1 { margin-top: 6px; }
        .mt-2 { margin-top: 12px; }
        .mt-3 { margin-top: 18px; }
        .mt-4 { margin-top: 24px; }
        .mt-5 { margin-top: 30px; }
        .mb-1 { margin-bottom: 6px; }
        .mb-2 { margin-bottom: 12px; }
        .pagebreak { page-break-after: always; }
        .signature-block { display: block; height: 100px; }
        .line { display: block; border-top: 1px solid #000; margin-top: 8px; margin-bottom: 8px; }
        .no-border, .no-border td { border: none !important; }
        ul, ol {
            margin: 5px 0;
            padding-left: 30px;
            list-style-position: outside;
        }
        ul li {
            list-style-type: disc !important;
        }
        ol li {
            list-style-type: decimal !important;
        }
        li {
            margin: 2px 0;
            text-align: justify;
        }
    </style>
</head>
<body>
    @php
        $fmt = function ($n) {
            $v = (float) ($n ?? 0);
            return number_format($v, 0, ',', '.');
        };
        $rp = function ($n) use ($fmt) {
            return 'Rp. ' . $fmt($n);
        };
        $rpAlign = function ($n) use ($fmt) {
            $val = (float) ($n ?? 0);
            $formatted = $fmt($val);
            return '<table style="width: 100%; border-collapse: collapse; margin: 0; padding: 0;" class="no-border">' .
                   '<tr>' .
                   '<td style="padding: 0; border: none !important; text-align: left; width: 20px;">Rp.</td>' .
                   '<td style="padding: 0; border: none !important; text-align: right;">' . $formatted . '</td>' .
                   '</tr>' .
                   '</table>';
        };
        $rowAlign = function ($label, $qty, $unit, $rate) use ($fmt) {
            $qtyStr = $qty !== null ? $qty : '';
            $rateStr = $rate !== null ? $fmt($rate) : '';
            return '<table style="width: 100%; border-collapse: collapse; margin: 0; padding: 0;" class="no-border">' .
                   '<tr>' .
                   '<td style="padding: 0; border: none !important; text-align: left;"> ' . $label . '</td>' .
                   '<td style="padding: 0; border: none !important; text-align: right; width: 50px;">' . $unit . '</td>' .
                   '<td style="padding: 0; border: none !important; text-align: center; width: 15px;">:</td>' .
                   '<td style="padding: 0; border: none !important; text-align: right; width: 30px;">' . $qtyStr . '</td>' .
                   '<td style="padding: 0; border: none !important; text-align: center; width: 20px;">x</td>' .
                   '<td style="padding: 0; border: none !important; text-align: left; width: 35px;">Rp.</td>' .
                   '<td style="padding: 0; border: none !important; text-align: right; width: 100px;">' . $rateStr . '</td>' .
                   '</tr>' .
                   '</table>';
        };
        $a = $data['amounts'] ?? [];
        $get = function ($key) use ($a) {
            return $a[$key] ?? ['jumlah' => null, 'satuan' => null, 'biaya' => 0];
        };
        $tiket = $get('tiket_pesawat');
        $kapal = $get('kapal_kereta');
        $repr = $get('uang_representatif');
        $trns = $get('transport_taksi');
        $harian = $get('uang_harian');
        $full = $get('fullboard');
        $inap = $get('penginapan');
        $inap30 = $get('penginapan_30');
        $eToll = $get('etoll');
    @endphp

    {{-- HALAMAN 1: PERINCIAN BIAYA PERJALANAN DINAS --}}
    <div class="text-center text-bold" style="font-size: 14pt;">Perincian Biaya Perjalanan Dinas</div>

    <div class="mt-4"></div>
    <table style="width: 100%;">
        <tr>
            <td style="width: 30%;">Lampiran SPD Nomor</td>
            <td style="width: 2%;">:</td>
            <td class="xs">{{ $data['spd_no'] ?? ($data['surat_no'] ?? '-') }}</td>
        </tr>
    </table>

    <table class="table-main no-padding">
        <tr class="text-center">
            <th style="width: 6%; background-color: #c0bebeff;font-size:11pt;">No</th>
            <th style="background-color: #c0bebeff;font-size:11pt;">Perincian Biaya</th>
            <th style="width: 18%; background-color: #c0bebeff;font-size:11pt;">Jumlah (Rp)</th>
            <th style="width: 10%; background-color: #c0bebeff;font-size:11pt;">Ket</th>
        </tr>
        <tr class="border-bottom">
            <td class="text-center" style="font-size: 9pt;">(1)</td>
            <td class="text-center" style="font-size: 9pt;">(2)</td>
            <td class="text-center" style="font-size: 9pt;">(3)</td>
            <td class="text-center" style="font-size: 9pt;">(4)</td>
        </tr>
        <tr class="border-bottom">
            <td class="text-center" style="font-size: 11pt;">1.</td>
            <td>
                <table class="no-border" style="width: 100%; border-collapse: collapse; margin: 0; padding: 0; font-size: 11pt;">
                    <tr>
                        <td style="width: 40%; padding: 0;">Nama Yang Bertugas</td>
                        <td style="width: 2%; padding: 0; text-align: left;">:</td>
                        <td style="padding: 0;">{{ $data['pegawai_nama'] ?? '-' }}</td>
                    </tr>
                    <tr>
                        <td style="padding: 0;">Golongan</td>
                        <td style="padding: 0; text-align: left;">:</td>
                        <td style="padding: 0;">{{ $data['pegawai_golongan'] ?? '-' }}</td>
                    </tr>
                    <tr>
                        <td style="padding: 0;">Tempat Tugas</td>
                        <td style="padding: 0; text-align: left;">:</td>
                        <td style="padding: 0;">{{ $data['pegawai_satker'] ?? '-' }}</td>
                    </tr>
                    <tr>
                        <td style="padding: 0;">Lamanya Tugas</td>
                        <td style="padding: 0; text-align: left;">:</td>
                        <td style="padding: 0;">{{ $data['lama_hari'] ?? '-' }} hari</td>
                    </tr>
                    <tr>
                        <td style="padding: 0;">Tempat Tujuan Tugas</td>
                        <td style="padding: 0; text-align: left;">:</td>
                        <td style="padding: 0;">{{ $data['lokasi_tujuan'] ?? '-' }}</td>
                    </tr>
                </table>
            </td>
            <td></td>
            <td></td>
        </tr>
        <tr>
            <td class="text-center" style="font-size: 11pt;">2.</td>
            <td>
                <table class="no-border" style="width: 100%; border-collapse: collapse; margin: 0; padding: 0; font-size: 11pt;">
                    <tr><td style="padding: 0; width: 60%;">Tiket Pesawat (PP)</td><td></td></tr>
                    <tr><td style="padding: 0;">Kapal / Kereta</td><td></td></tr>
                    <tr><td style="padding: 0;">E Toll</td><td></td></tr>
                </table>
            </td>
            <td style="vertical-align: middle; font-size: 14pt;">
                {!! $rpAlign($tiket['biaya']) !!}
                {!! $rpAlign($kapal['biaya']) !!}
                {!! $rpAlign($eToll['biaya']) !!}
            </td>
            <td></td>
        </tr>
        <tr>
            <td class="text-center" style="font-size: 11pt;">3.</td>
            <td style="font-size: 14pt; padding: 4px;">
                <table class="no-border" style="width: 100%; border-collapse: collapse; margin: 0; padding: 0; font-size: 11pt;">
                    <tr><td style="padding: 0; width: 60%;">Uang Representatif</td><td></td></tr>
                </table>
            </td>
            <td style="font-size: 14pt;">{!! $rpAlign($repr['biaya']) !!}</td>
            <td></td>
        </tr>
        <tr>
            <td class="text-center" style="font-size: 11pt;">4.</td>
            <td style="font-size: 11pt; padding: 4px;">
                <table class="no-border" style="width: 100%; border-collapse: collapse; margin: 0; padding: 0; font-size: 11pt;">
                    <tr><td style="padding: 0; width: 60%;">Transport / Taksi Bandara (PP)</td><td></td></tr>
                </table>
            </td>
            <td style="font-size: 11pt;">{!! $rpAlign($trns['biaya']) !!}</td>
            <td></td>
        </tr>
        <tr>
            <td class="text-center" style="font-size: 11pt;">5.</td>
            <td style="font-size: 11pt;">
                {!! $rowAlign('Uang Harian Selama', $harian['jumlah'], 'Hari', $harian['satuan']) !!}
            </td>
            <td style="font-size: 11pt;">{!! $rpAlign($harian['biaya']) !!}</td>
            <td></td>
        </tr>
        <tr>
            <td class="text-center" style="font-size: 11pt;">6.</td>
            <td style="font-size: 11pt;">
                {!! $rowAlign('Uang Harian Fullboard/Fullday/Halfday', $full['jumlah'], 'Hari', $full['satuan']) !!}
            </td>
            <td style="font-size: 11pt;">{!! $rpAlign($full['biaya']) !!}</td>
            <td></td>
        </tr>
        <tr>
            <td class="text-center" style="font-size: 11pt;">7.</td>
            <td style="font-size: 11pt;">
                {!! $rowAlign('Penginapan', $inap['jumlah'], 'Malam', $inap['satuan']) !!}
            </td>
            <td style="font-size: 11pt;">
                {!! $rpAlign($inap['biaya']) !!}
            </td>
            <td></td>
        </tr>
        <tr>
            <td class="text-center" style="font-size: 11pt;">8.</td>
            <td style="font-size: 11pt;">
                {!! $rowAlign('Penginapan 30%', $inap30['jumlah'], 'Malam', $inap30['satuan']) !!}
            </td>
            <td style="font-size: 11pt;">
                {!! $rpAlign($inap30['biaya']) !!}
            </td>
            <td></td>
        </tr>
        <tr>
            <td style="font-size: 11pt;"></td>
            <td class="text-right text-bold" style="font-size: 11pt; padding-right: 20px;">Jumlah</td>
            <td style="font-size: 11pt;">{!! $rpAlign($data['total'] ?? 0) !!}</td>
            <td></td>
        </tr>
        <tr class="border-top border-bottom">
            <td class="text-center" style="font-size: 11pt;"></td>
            <td colspan="3" style="font-size: 11pt; padding: 4px;">
                <table class="no-border" style="width: 100%; border-collapse: collapse; margin: 0; padding: 0; font-size: 11pt;">
                    <tr>
                        <td style="width: 25%; padding: 0;">Terbilang</td>
                        <td style="width: 2%; padding: 0; text-align: center;">:</td>
                        <td style="padding: 0;">{{ $data['total_terbilang'] ?? '-' }}</td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
    <table class="no-border mt-5" style="width: 100%;">
        <tr>
            <td colspan="4">
                <table class="no-border" style="width: 100%;">
                    <tr>
                        <td style="width: 50%; vertical-align: bottom;" class="text-center">
                            <div></div>
                            <div>Telah Dibayar Sejumlah {{ $rp($data['total'] ?? 0) }}</div>
                            <div class="mt-1">Bendahara Pengeluaran,</div>
                            <div class="signature-block">
                                <br /><br /><br /><br />
                            </div>
                            <div class="text-bold">{{ $data['bendahara_nama'] ?? '-' }}</div>
                            <div class="text-bold">NIP. {{ $data['bendahara_nip'] ?? '-' }}</div>
                        </td>
                        <td style="width: 50%; vertical-align: bottom;" class="text-center">
                            <div class="text-center">{{ $data['ibukota'] ?? 'Bandar Lampung' }}, {{ $data['tgl_laporan'] }}</div>
                            <div class="text-center">Telah Menerima Uang Sebesar {{ $rp($data['total'] ?? 0) }}</div>
                            <div class="mt-1">Yang Berpergian,</div>
                            <div class="signature-block"></div>
                            <table style="width: 100%; border-collapse: collapse; border: 1px solid #000;" class="mt-2">
                                <tr>
                                    <td class="text-right" style="width: 25%; font-size: 10pt; padding: 6px 4px 2px 8px; border: none;">Nama</td>
                                    <td class="text-center" style="width: 5%; font-size: 10pt; padding: 6px 4px 2px 4px; border: none;">:</td>
                                    <td class="text-left" style="font-size: 10pt; padding: 6px 8px 2px 4px; border: none;">{{ $data['pegawai_nama'] ?? '-' }}</td>
                                </tr>
                                <tr>
                                    <td class="text-right" style="font-size: 10pt; padding: 2px 4px 2px 8px; border: none;">NIP</td><td class="text-center" style="font-size: 10pt; padding: 2px 4px 2px 4px; border: none;">:</td><td class="text-left" style="font-size: 10pt; padding: 2px 8px 2px 4px; border: none;">{{ $data['pegawai_nip'] ?? '-' }}</td></tr>
                                <tr>
                                    <td class="text-right" style="font-size: 10pt; padding: 2px 4px 2px 8px; border: none;">Bank</td><td class="text-center" style="font-size: 10pt; padding: 2px 4px 2px 4px; border: none;">:</td><td class="text-left" style="font-size: 10pt; padding: 2px 8px 2px 4px; border: none;">{{ $data['pegawai_bank'] ?? '-' }}</td></tr>
                                <tr>
                                    <td class="text-right" style="font-size: 10pt; padding: 2px 4px 2px 8px; border: none;">No Rek</td><td class="text-center" style="font-size: 10pt; padding: 2px 4px 2px 4px; border: none;">:</td><td class="text-left" style="font-size: 10pt; padding: 2px 8px 2px 4px; border: none;">{{ $data['pegawai_no_rek'] ?? '-' }}</td></tr>
                                <tr>
                                    <td class="text-right" style="font-size: 10pt; padding: 2px 4px 6px 8px; border: none;">Nama Rek</td><td class="text-center" style="font-size: 10pt; padding: 2px 4px 6px 4px; border: none;">:</td><td class="text-left" style="font-size: 10pt; padding: 2px 8px 6px 4px; border: none;">{{ $data['pegawai_nama_rek'] ?? '-' }}</td></tr>
                            </table>
                        </td>
                    </tr>
                </table>
                <table style="width: 100%; border-collapse: collapse; margin-top: 20px; margin-bottom: 20px;">
                    <tr>
                        <td style="border-top: 1pt solid #000; height: 1px; padding: 0; line-height: 1px;">&nbsp;</td>
                    </tr>
                </table>
                <table class="no-border" style="width: 100%;">
                    <tr>
                        <td class="text-center text-bold" style="text-align: center;">PERHITUNGAN SPD RAMPUNG</td>
                    </tr>
                </table>
                <table class="no-border" style="width: 60%;" class="mt-1">
                    <tr><td style="width: 60%;">Ditetapkan Sejumlah</td><td style="width: 10%;">Rp.</td><td class="text-right">{{ $fmt($data['total'] ?? 0) }}</td></tr>
                    <tr><td>Yang Telah Dibayarkan Sejumlah</td><td>Rp.</td><td class="text-right">{{ $fmt(0) }}</td></tr>
                    <tr><td>Sisa Kurang / Lebih</td><td>Rp.</td><td class="text-right">{{ $fmt($data['total'] ?? 0) }}</td></tr>
                </table>
                <div class="signature-block">
                    <br />
                </div>
                <table class="no-border" style="width: 100%;">
                    <tr>
                        <td style="width: 20%;"></td>
                        <td style="width: 80%;" class="text-center">
                            <div class="mt-2">
                                Pejabat Pembuat Komitmen/Pejabat Yang Diberi Kewenangan Untuk Melakukan Tindakan Yang
                                Mengakibatkan Pengeluaran Anggaran Belanja
                            </div>
                            <div class="signature-block">
                                <br /><br /><br /><br />
                            </div>
                            <div class="text-bold">{{ $data['ppk_nama'] ?? '-' }}</div>
                            <div class="text-bold">NIP. {{ $data['ppk_nip'] ?? '-' }}</div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    <div class="pagebreak"></div>

    {{-- HALAMAN 2: KWITANSI --}}
    <table style="width: 100%;">
        <tr>
            <td style="width: 8%; vertical-align: middle;">
                <img src="{{ $data['logo_path'] }}" class="kop-logo" alt="logo">
            </td>
            <td style="width: 92%; vertical-align: middle;" class="text-left">
                <div class="text-bold" style="font-style: italic;font-size: 12pt;">BADAN PUSAT STATISTIK</div>
                <div class="text-bold" style="font-style: italic;font-size: 12pt;">{{ strtoupper($data['pegawai_satker'] ?? 'PROVINSI LAMPUNG') }}</div>
            </td>
        </tr>
    </table>

    <div class="mt-2 text-center text-bold" style="letter-spacing: 6px;font-size: 14pt;">KWITANSI</div>
    <div class="mt-4"></div>

    <table style="width: 100%;">
        <tr><td style="width: 25%;">Sudah terima dari</td><td style="width: 2%;">:</td><td>Kuasa Pengguna Anggaran {{ $data['pegawai_satker'] ?? '-' }}</td></tr>
        <tr><td>Uang Sebanyak</td><td>:</td><td>Rp. {{ $fmt($data['total'] ?? 0) }}</td></tr>
        <tr><td>Untuk Pembayaran</td><td>:</td><td>Biaya Perjalanan Dinas Dalam Rangka {{ $data['tujuan_kegiatan'] ?? '-' }} ke {{ $data['lokasi_tujuan'] ?? '-' }} Selama {{ $data['lama_hari'] ?? '-' }} hari Tanggal {{ $data['tanggal_berangkat'] ?? '-' }} s.d {{ $data['tanggal_pulang'] ?? '-' }}</td></tr>
        <tr><td>Berdasarkan SPD No</td><td>:</td><td>{{ $data['spd_no'] ?? ($data['surat_no'] ?? '-') }}</td></tr>
        <tr><td>Tanggal</td><td>:</td><td>{{ $data['spd_tanggal'] ?? ($data['surat_tanggal'] ?? '-') }}</td></tr>
        <tr><td>Untuk Perjalanan Dinas</td><td>:</td><td>Dari {{ $data['ibukota'] ?? 'Bandar Lampung' }} ke {{ $data['lokasi_tujuan'] ?? '-' }} (PP)</td></tr>
        <tr><td>Terbilang</td><td>:</td><td>{{ $data['total_terbilang'] ?? '-' }}</td></tr>
    </table>

    <div class="mt-3"></div>

    <div style="width: 125%; margin-left: -40px; padding: 0;">
        <table style="width: 100%; table-layout: fixed;">
            <tr>
                <td style="width: 30%; vertical-align: bottom;" class="text-center">
                    Setuju Dibayar<br>
                    Pejabat Pembuat Komitmen /<br>
                    Pejabat Yang Diberi Kewenangan<br>
                    Untuk Tindakan Yang Mengakibatkan<br>
                    Pengeluaran Anggaran Belanja
                    <div class="signature-block">
                        <br /><br /><br /><br />
                    </div>
                    <div class="text-bold">{{ $data['ppk_nama'] ?? '-' }}</div>
                    <div class="text-bold">NIP. {{ $data['ppk_nip'] ?? '-' }}</div>
                </td>
                <td style="width: 30%; vertical-align: bottom;" class="text-center">
                    Lunas Dibayar<br>
                    Bendahara Pengeluaran,
                    <div class="signature-block">
                        <br /><br /><br /><br />
                    </div>
                    <div class="text-bold">{{ $data['bendahara_nama'] ?? '-' }}</div>
                    <div class="text-bold">NIP. {{ $data['bendahara_nip'] ?? '-' }}</div>
                </td>
                <td style="width: 45%; vertical-align: bottom;" class="text-center">
                    <div class="text-center" style="margin-top: 30px;">{{ $data['ibukota'] ?? 'Bandar Lampung' }}, {{ $data['tgl_laporan'] }}</div>
                    Yang Berpergian,
                    <div class="signature-block"></div>
                    <table style="width: 100%; border-collapse: collapse; border: 1px solid #000;" class="mt-2">
                        <tr>
                            <td class="text-right" style="width: 25%; font-size: 10pt; padding: 6px 4px 2px 8px; border: none;">Nama</td>
                            <td class="text-center" style="width: 5%; font-size: 10pt; padding: 6px 4px 2px 4px; border: none;">:</td>
                            <td class="text-left" style="font-size: 10pt; padding: 6px 8px 2px 4px; border: none;">{{ $data['pegawai_nama'] ?? '-' }}</td>
                        </tr>
                        <tr>
                            <td class="text-right" style="font-size: 10pt; padding: 2px 4px 2px 8px; border: none;">NIP</td><td class="text-center" style="font-size: 10pt; padding: 2px 4px 2px 4px; border: none;">:</td><td class="text-left" style="font-size: 10pt; padding: 2px 8px 2px 4px; border: none;">{{ $data['pegawai_nip'] ?? '-' }}</td></tr>
                        <tr>
                            <td class="text-right" style="font-size: 10pt; padding: 2px 4px 2px 8px; border: none;">Bank</td><td class="text-center" style="font-size: 10pt; padding: 2px 4px 2px 4px; border: none;">:</td><td class="text-left" style="font-size: 10pt; padding: 2px 8px 2px 4px; border: none;">{{ $data['pegawai_bank'] ?? '-' }}</td></tr>
                        <tr>
                            <td class="text-right" style="font-size: 10pt; padding: 2px 4px 2px 8px; border: none;">No Rek</td><td class="text-center" style="font-size: 10pt; padding: 2px 4px 2px 4px; border: none;">:</td><td class="text-left" style="font-size: 10pt; padding: 2px 8px 2px 4px; border: none;">{{ $data['pegawai_no_rek'] ?? '-' }}</td></tr>
                        <tr>
                            <td class="text-right" style="font-size: 10pt; padding: 2px 4px 6px 8px; border: none;">Nama Rek</td><td class="text-center" style="font-size: 10pt; padding: 2px 4px 6px 4px; border: none;">:</td><td class="text-left" style="font-size: 10pt; padding: 2px 8px 6px 4px; border: none;">{{ $data['pegawai_nama_rek'] ?? '-' }}</td></tr>
                    </table>
                </td>
            </tr>
        </table>
    </div>

    @php
        $riil_items = is_array($data['pengeluaran_riil'] ?? null) ? $data['pengeluaran_riil'] : [];
    @endphp
    @if(count($riil_items) > 0)
    <div class="pagebreak"></div>

    {{-- HALAMAN 3: DAFTAR PENGELUARAN RIIL --}}
    <div class="text-center text-bold" style="font-size: 14pt;">DAFTAR PENGELUARAN RIIL</div>
    <div class="mt-4"></div>
    <div>Yang bertandatangan di bawah ini:</div>
    <div class="mt-1"></div>
    <table style="width: 60%;">
        <tr>
            <td style="width: 20%;">Nama</td>
            <td style="width: 5%;">:</td>
            <td>{{ $data['pegawai_nama'] ?? '-' }}</td>
        </tr>
        <tr>
            <td>NIP</td>
            <td>:</td>
            <td>{{ $data['pegawai_nip'] ?? '-' }}</td>
        </tr>
        <tr>
            <td>Jabatan</td>
            <td>:</td>
            <td>{{ $data['pegawai_jabatan'] ?? '-' }}</td>
        </tr>
    </table>

    <div class="mt-2"></div>
    <div style="text-align: justify;">
        Berdasarkan Surat Perjalanan Dinas (SPD) Tanggal {{ $data['spd_tanggal'] ?? ($data['surat_tanggal'] ?? '-') }} Nomor {{ $data['spd_no'] ?? ($data['surat_no'] ?? '-') }} dengan ini kami menyatakan dengan sesungguhnya bahwa:
    </div>
    <div class="mt-1"></div>
    <div style="text-align: justify;">
        <ol style="margin-left: 0; padding-left: 18px;">
            <li>
                Biaya transport pegawai dan/atau biaya penginapan di bawah ini yang tidak dapat diperoleh bukti-bukti pengeluarannya, meliputi:
                 <table class="table-main no-padding mt-1">
                    <tr class="text-center">
                        <th style="width: 8%;background-color: #c0bebeff;">No.</th>
                        <th style="background-color: #c0bebeff;">Uraian</th>
                        <th style="width: 28%;background-color: #c0bebeff;">Jumlah (Rp)</th>
                    </tr>
                    @php
                        $total_riil = array_sum(array_column($riil_items, 'jumlah'));
                    @endphp
                    @foreach($riil_items as $index => $item)
                    <tr>
                        <td class="text-center">{{ $index + 1 }}.</td>
                        <td>{{ $item['uraian'] }}</td>
                        <td>{!! $rpAlign($item['jumlah']) !!}</td>
                    </tr>
                    @endforeach
                    <tr class="border-top border-bottom">
                        <td colspan="2" class="text-center text-bold">Jumlah</td>
                        <td class="text-bold">{!! $rpAlign($total_riil) !!}</td>
                    </tr>
                </table>
            </li>
        </ol>
    </div>
    <div style="text-align: justify;">
        <ol start="2" style="margin-left: 0; padding-left: 18px;">
            <li>Jumlah uang tersebut pada angka 1 di atas benar-benar dikeluarkan untuk pelaksanaan perjalanan dinas dimaksud dan apabila di kemudian hari terdapat kelebihan atas pembayaran, kami bersedia untuk menyetorkan kelebihan tersebut ke Kas Negara.</li>
        </ol>
    </div>

    <div class="mt-3"></div>
    <table style="width: 100%;">
        <tr>
            <td style="width: 50%; vertical-align: bottom;" class="text-center">
                <div>Pejabat Pembuat Komitmen /</div>
                <div>Pejabat Yang Diberi Kewenangan Untuk</div>
                <div>Melakukan Tindakan Yang Mengakibatkan</div>
                <div>Pengeluaran Anggaran Belanja</div>
                <div class="signature-block">
                    <br /><br /><br /><br />
                </div>
                <div class="text-bold">{{ $data['ppk_nama'] ?? '-' }}</div>
                <div class="text-bold">NIP. {{ $data['ppk_nip'] ?? '-' }}</div>
            </td>
            <td style="width: 50%; vertical-align: bottom;" class="text-center">
                <div class="text-center" style="margin-top: 30px;">{{ $data['ibukota'] ?? 'Bandar Lampung' }}, {{ $data['tgl_laporan'] }}</div>
                <div>Yang Berpergian,</div>
                <div class="signature-block">
                    <br /><br /><br /><br />
                </div>
                <div class="text-bold">{{ $data['pegawai_nama'] ?? '-' }}</div>
                <div class="text-bold">NIP. {{ $data['pegawai_nip'] ?? '-' }}</div>
            </td>
        </tr>
    </table>
    @endif
</body>
</html>
