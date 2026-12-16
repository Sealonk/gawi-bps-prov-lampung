<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Surat Tugas</title>
    <style>
        body {
            font-family: "Bookman Old Style";
            font-size: 11pt;
            line-height: 1.4;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-bold { font-weight: bold; }
        .justify { text-align: justify; }
        .mt-1 { margin-top: 4px; }
        .mt-2 { margin-top: 8px; }
        .mt-3 { margin-top: 12px; }
        .mt-4 { margin-top: 16px; }
        .mb-0 { margin-bottom: 0; }
        .mb-1 { margin-bottom: 4px; }
        .mb-2 { margin-bottom: 8px; }
        .mb-3 { margin-bottom: 12px; }
        .mb-4 { margin-bottom: 16px; }
        .underline { text-decoration: underline; }
        table {
            border-collapse: collapse;
            width: 100%;
        }
        th, td {
            padding: 4px;
            vertical-align: top;
        }
        .table-bordered th,
        .table-bordered td {
            border: 1px solid #000;
        }
        .kop-logo {
            height: 70px;
            margin-bottom: 8px;
        }
        .kop-nama,
        .kop-unit {
            font-family: Arial;
            font-size: 16pt;
            font-style: italic;
            font-weight: bold;
            line-height: 1.0;
        }
        .title-doc {
            font-family: "Bookman Old Style", "Times New Roman", serif;
            font-size: 12pt;
            line-height: 1.0;
        }
        .section-title {
            font-weight: bold;
            text-decoration: underline;
        }
        .mengingat-table {
            width: 100%;
            border-collapse: collapse;
            margin: 0;
            padding: 0;
        }
        .mengingat-table td {
            vertical-align: top;
            padding: 0;
            padding-bottom: 2px;
            text-align: justify;
        }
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
    <div class="text-center">
        <img src="{{ public_path('logo.png') }}" alt="Logo BPS" class="kop-logo">
        <div class="kop-nama">BADAN PUSAT STATISTIK</div>
        <div class="kop-unit">{{ $surat['unit_kerja_kop'] ?? $surat['unit_kerja'] ?? '' }}</div>
    </div>
    <div class="mb-4"></div>
    <div class="mb-4"></div>
    <div class="mb-4"></div>
    <div class="text-center">
        <div class="title-doc">SURAT TUGAS</div>
        <div class="mt-1 title-doc">NOMOR: {{ $surat['no_surat'] ?? '' }}</div>
    </div>
    <div class="mb-4"></div>
    <div class="mb-4"></div>
    <table>
        <tr>
            <td style="width: 15%;">Menimbang</td>
            <td style="width: 3%;">:</td>
            <td class="justify">{{ $surat['menimbang_surat'] ?? '-' }}, perlu menugaskan pegawai di lingkungan Badan Pusat Statistik {{ $surat['unit_kerja'] ?? '' }};</td>
        </tr>
        <tr>
            <td>Mengingat</td>
            <td>:</td>
            <td>
                @php
                    $mengingatList = $surat['mengingat_surat'] ?? [];
                @endphp
                <table class="mengingat-table">
                    @foreach ($mengingatList as $index => $item)
                        <tr>
                            <td style="width: 20px;">{{ $index + 1 }}.</td>
                            <td class="justify">{{ is_array($item) ? ($item['nama'] ?? '') : $item }};</td>
                        </tr>
                    @endforeach
                </table>
            </td>
        </tr>
        <tr>
            <td>Kepada</td>
            <td>:</td>
            <td class="justify">
                @if (!empty($kepadaSingle))
                    {{ $kepadaSingle }}
                @elseif (!empty($kepadaList))
                    <ol>
                        @foreach ($kepadaList as $idx => $nama)
                            <li>{{ $nama }}</li>
                        @endforeach
                    </ol>
                @else
                    Terlampir
                @endif
            </td>
        </tr>
        <tr>
            <td>Untuk</td>
            <td>:</td>
            <td class="justify">
                {{ $surat['tujuan'] ?? $surat['untuk_surat'] ?? '-' }}
            </td>
        </tr>
    </table>
    <div class="mb-4"></div>
    <div class="mb-4"></div>
    <div class="mb-4"></div>
    <div class="mt-4 text-left" style="margin-left: 27.5rem;">
        {{ $surat['ibukota'] ?? '' }}, {{ $surat['tgl_surat'] ?? '' }}<br>
        {{ $surat['atas_nama'] ? $surat['atas_nama'] . ' ' : '' }}Kepala,<br><br><br><br><br>
        <span class="text-bold">{{ $surat['nama_kepala'] ?? '-' }}</span><br>
    </div>

    @if (!empty($lampiranPelaksana))
        <pagebreak orientation="L" />

        <div style="margin-left: 55rem;">
            <table style="font-family: 'Bookman Old Style'; font-size: 11pt; line-height: 1.0;">
                <tr>
                    <td colspan="3" style="text-align: left;">Lampiran Surat Tugas</td>
                </tr>
                <tr>
                    <td style="width: 20%;">Nomor</td>
                    <td style="width: 3%">:</td>
                    <td style="text-align: left;">{{ $surat['no_surat'] ?? '' }}</td>
                </tr>
                <tr>
                    <td style="width: 20%;">Tanggal</td>
                    <td style="width: 3%">:</td>
                    <td style="text-align: left;">{{ $surat['tgl_surat'] ?? '' }}</td>
                </tr>
            </table>
        </div>
        <div style="clear: both;"></div>

        <div class="text-center mt-4" style="font-weight: bold; font-family: 'Bookman Old Style'; font-size: 11pt;">
            DAFTAR PEGAWAI YANG DITUGASKAN
        </div>

        <table class="table-bordered mt-3" style="width: 100%; border-collapse: collapse; font-family: 'Bookman Old Style'; font-size: 11pt;">
            <thead>
            <tr style="background-color: #f0f0f0;">
                <th style="width: 5%; border: 1px solid black; padding: 5px; text-align: center;">No.</th>
                <th style="width: 25%; border: 1px solid black; padding: 5px; text-align: center;">Nama</th>
                <th style="width: 20%; border: 1px solid black; padding: 5px; text-align: center;">NIP</th>
                <th style="width: 20%; border: 1px solid black; padding: 5px; text-align: center;">Pangkat/Golongan</th>
                <th style="width: 30%; border: 1px solid black; padding: 5px; text-align: center;">Jabatan</th>
            </tr>
            </thead>
            <tbody>
            @foreach ($lampiranPelaksana as $p)
                <tr>
                    <td class="text-center" style="border: 1px solid black; padding: 5px;">{{ $p['no'] }}</td>
                    <td style="border: 1px solid black; padding: 5px;">{{ $p['nama'] }}</td>
                    <td class="text-center" style="border: 1px solid black; padding: 5px;">{{ $p['nip'] }}</td>
                    <td style="border: 1px solid black; padding: 5px;">
                        @if (($p['pangkat'] ?? '-') != '-' && ($p['golongan'] ?? '-') != '-')
                            {{ $p['pangkat'] }} ({{ $p['golongan'] }})
                        @elseif (($p['pangkat'] ?? '-') != '-')
                             {{ $p['pangkat'] }}
                        @elseif (($p['golongan'] ?? '-') != '-')
                             {{ $p['golongan'] }}
                        @else
                            -
                        @endif
                    </td>
                    <td style="border: 1px solid black; padding: 5px;">{{ $p['jabatan'] }}</td>
                </tr>
            @endforeach
            </tbody>
        </table>
    @endif
</body>
</html>
