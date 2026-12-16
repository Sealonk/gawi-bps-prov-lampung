<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Perjalanan Dinas</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            font-size: 11pt;
            line-height: 1.3;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-justify { text-align: justify; }
        .mt-1 { margin-top: 4px; }
        .mt-2 { margin-top: 8px; }
        .mt-3 { margin-top: 12px; }
        .mt-4 { margin-top: 16px; }
        .mb-0 { margin-bottom: 0; }
        .section-title {
            font-weight: bold;
        }
        table {
            border-collapse: collapse;
            width: 100%;
        }
        td {
            vertical-align: top;
            padding: 2px 4px;
        }
        .data-umum-table td:first-child {
            width: 20px;
        }
        .data-umum-table td:nth-child(2) {
            width: 180px;
        }
        .data-umum-table td:nth-child(3) {
            width: 10px;
            text-align: center;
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
        p {
            margin: 3px 0;
            text-align: justify;
        }
        .foto-container {
            text-align: center;
            margin-bottom: 20px;
        }
        .foto-img {
            max-width: 105%;
            max-height: 400px;
            border: 1px solid #ddd;
            padding: 3px;
        }
        .caption {
            font-style: italic;
            margin-top: 15px;
            font-size: 20pt;
            text-align: center;
        }
    </style>
</head>
<body>
    <div class="text-center" style="margin-bottom: 60px;">
        <div style="font-size: 14pt; font-weight: bold;">LAPORAN PERJALANAN DINAS</div>
    </div>
    <!-- A. DATA UMUM -->
    <div class="mt-2" style="{{ count($laporan['pelaksanas']) > 1 ? '' : 'margin-bottom: 20px;' }}">
        <table style="width: 100%; margin-bottom: 5px;">
            <tr>
                <td class="section-title" style="width: 22px; padding: 0;">A.</td>
                <td class="section-title" style="padding: 0;">DATA UMUM</td>
            </tr>
        </table>
        <div style="margin-left: 18px;">
            <table class="data-umum-table">
                <tr>
                    <td style="width: 4%">1.</td>
                    <td>Nama Pelaksana SPD</td>
                    <td>:</td>
                    <td>
                        @if(count($laporan['pelaksanas']) > 1)
                            @foreach($laporan['pelaksanas'] as $index => $pelaksana)
                                <div>{{ $index + 1 }}. {{ $pelaksana['nama'] }}</div>
                            @endforeach
                        @else
                            {{ $laporan['pelaksanas'][0]['nama'] ?? '-' }}
                        @endif
                    </td>
                </tr>
                <tr>
                    <td>2.</td>
                    <td>Nomor Surat Tugas</td>
                    <td>:</td>
                    <td>{{ $laporan['no_surat'] }}</td>
                </tr>
                <tr>
                    <td>3.</td>
                    <td>Tujuan</td>
                    <td>:</td>
                    <td>{!! $laporan['tujuan_pelaksanaan'] !!}</td>
                </tr>
                <tr>
                    <td>4.</td>
                    <td>Lokasi</td>
                    <td>:</td>
                    <td>{{ $laporan['lokasi_pelaksanaan'] }}</td>
                </tr>
                <tr>
                    <td>5.</td>
                    <td>Jadwal</td>
                    <td>:</td>
                    <td>{{ $laporan['waktu_pelaksanaan'] }}</td>
                </tr>
                <tr>
                    <td>6.</td>
                    <td>Sumber Anggaran</td>
                    <td>:</td>
                    <td>{{ $laporan['sumber_anggaran'] }}</td>
                </tr>
                <tr>
                    <td style="padding-top: 20px; vertical-align: top;">7.</td>
                    <td style="padding-top: 20px; vertical-align: top;">Tanda Tangan Pelaksana</td>
                    <td style="padding-top: 20px; vertical-align: top;">:</td>
                    <td style="padding-top: 20px;">
                        @if(count($laporan['pelaksanas']) > 1)
                            @php
                                $pelaksanas = $laporan['pelaksanas'];
                                $count = count($pelaksanas);
                                $rows = ceil($count / 4);
                            @endphp
                            <table style="width: 100%; table-layout: fixed;">
                                @for($i = 0; $i < $rows; $i++)
                                    <tr>
                                        <td style="width: 25%; height: 40px; vertical-align: top;">
                                            {{ $i + 1 }}. ...........
                                        </td>
                                        <td style="width: 25%; height: 40px; vertical-align: top;">
                                            @if(isset($pelaksanas[$i + $rows]))
                                                {{ $i + $rows + 1 }}. ...........
                                            @endif
                                        </td>
                                        <td style="width: 25%; height: 40px; vertical-align: top;">
                                            @if(isset($pelaksanas[$i + 2 * $rows]))
                                                {{ $i + 2 * $rows + 1 }}. ...........
                                            @endif
                                        </td>
                                        <td style="width: 25%; height: 40px; vertical-align: top;">
                                            @if(isset($pelaksanas[$i + 3 * $rows]))
                                                {{ $i + 3 * $rows + 1 }}. ...........
                                            @endif
                                        </td>
                                    </tr>
                                @endfor
                            </table>
                        @else
                            <div style="height: 40px;"></div>
                        @endif
                    </td>
                </tr>
            </table>
        </div>
    </div>

    <!-- B. PEJABAT DAN TEMPAT YANG DIKUNJUNGI -->
    <div>
        <table style="width: 100%; margin-bottom: 5px;">
            <tr>
                <td class="section-title" style="width: 22px; padding: 0;">B.</td>
                <td class="section-title" style="padding: 0;">PEJABAT DAN TEMPAT YANG DIKUNJUNGI</td>
            </tr>
        </table>
        <div style="margin-left: 27px;">
            @foreach($laporan['pejabat_list'] as $pejabat)
                <div>{{ $pejabat === '-' ? '-' : $loop->iteration . '. ' . $pejabat }}</div>
            @endforeach
        </div>
    </div>

    <!-- C. RINGKASAN HASIL KEGIATAN -->
    <div class="mt-4">
        <table style="width: 100%; margin-bottom: 5px;">
            <tr>
                <td class="section-title" style="width: 22px; padding: 0;">C.</td>
                <td class="section-title" style="padding: 0;">URAIAN HASIL KEGIATAN</td>
            </tr>
        </table>
        <div style="margin-left: 22px; text-align: justify;">
            {!! $laporan['agenda'] !!}
        </div>
    </div>

    <pagebreak />

    <!-- Page 2 -->
    <!-- DOKUMENTASI -->
    <div class="text-center">
        <div style="font-size: 12pt; font-weight: bold; margin-bottom: 10px;">DOKUMENTASI</div>
    </div>

    @if(!empty($laporan['fotos']))
        <table style="width: 100%; border-collapse: collapse; table-layout: fixed;">
            <tr>
                @foreach($laporan['fotos'] as $index => $foto)
                    <td style="width: 50%; padding: 10px; text-align: center; vertical-align: top;">
                        <div style="height: {{ $foto['target_height'] ?? 350 }}px; border: 1px solid #ddd; margin-bottom: 5px; text-align: center;">
                            <img src="{{ $foto['path'] }}" style="height: {{ $foto['target_height'] ?? 350 }}px; width: 100%; object-fit: cover;">
                        </div>
                        @if(!empty($foto['caption']))
                            <div class="caption">Foto {{ $index + 1 }}. {{ $foto['caption'] }}</div>
                        @endif
                    </td>
                    @if(($index + 1) % 2 == 0 && !$loop->last)
                        </tr><tr>
                    @endif
                @endforeach
                <!-- Jika jumlah foto ganjil, tambahkan sel kosong untuk menjaga layout -->
                @if(count($laporan['fotos']) % 2 != 0)
                    <td style="width: 50%;"></td>
                @endif
            </tr>
        </table>
    @else
        <div class="text-center" style="margin-top: 50px; font-style: italic; color: #666;">
            (Tidak ada dokumentasi foto)
        </div>
    @endif

    <div class="mt-4"></div>
    <!-- D. PENGESAHAN -->
    <div class="mt-4">
        <table style="width: 100%; margin-bottom: 5px;">
            <tr>
                <td class="section-title" style="width: 22px; padding: 0;">D.</td>
                <td class="section-title" style="padding: 0;">PENGESAHAN</td>
            </tr>
        </table>

        <table style="width: 100%; margin-top: 40px;">
            <tr>
                <td style="text-align: center;">
                    {{ $laporan['ibukota'] }}, {{ $laporan['tgl_laporan'] }}
                </td>
            </tr>
            <tr>
                <td style="text-align: center;">
                    @php
                        $rawTim = $laporan['nama_tim'] ?? '';
                        if (str_contains($rawTim, 'Kepala')) {
                            $displayTim = 'Kepala BPS,';
                        } elseif ($rawTim && $rawTim !== 'Ketua Tim') {
                            $timName = preg_replace('/^Ketua\s+/', '', $rawTim);
                            $displayTim = 'Ketua Tim '.$timName.'';
                        } else {
                            $displayTim = $rawTim;
                        }
                    @endphp
                    {{ $displayTim }}<br>
                    <br><br><br><br><br>
                    <span style="font-weight: bold;">{{ $laporan['nama_ketua_tim'] }}</span><br>
                    NIP. {{ $laporan['nip_ketua_tim'] }}
                </td>
            </tr>
        </table>
    </div>

</body>
</html>
