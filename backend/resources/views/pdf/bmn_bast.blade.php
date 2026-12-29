<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Berita Acara Serah Terima BMN</title>
    <style>
        body { font-family: Arial, sans-serif; font-size: 11pt; line-height: 1.5; }
        h1 { text-align: center; font-size: 14pt; margin: 0; }
        .nomor { text-align: center; margin: 2px 0 20px; }
        table.barang { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 10pt; }
        table.barang th, table.barang td { border: 1px solid #333; padding: 5px 7px; text-align: left; vertical-align: top; }
        table.ttd { width: 100%; margin-top: 30px; text-align: center; page-break-inside: avoid; }
        .nama { font-weight: bold; text-decoration: underline; }
    </style>
</head>
<body>
    <h1>BERITA ACARA SERAH TERIMA</h1>
    <p class="nomor">
        Nomor: {{ $pengajuan->bast_nomor }}
        @if ($pengajuan->satuanKerja)<br>{{ $pengajuan->satuanKerja->nama }}@endif
    </p>

    <p>Pada tanggal {{ $pengajuan->bast_tanggal->locale('id')->translatedFormat('j F Y') }}, kami yang bertanda tangan di bawah ini:</p>
    @foreach (['Pihak Pertama' => $pertama, 'Pihak Kedua' => $kedua] as $sebutan => $pihak)
        <p><strong>{{ $sebutan }}:</strong> {{ $pihak['nama'] }}, NIP {{ $pihak['nip'] ?: '-' }}, {{ $pihak['jabatan'] }}.</p>
    @endforeach
    <p>Pihak Pertama menyerahkan kepada Pihak Kedua barang berikut {{ $kalimat }}:</p>

    <table class="barang">
        <thead>
            <tr><th width="6%">No</th><th>Nama Barang</th><th width="18%">Kode Barang</th><th width="9%">NUP</th><th width="24%">Kondisi</th></tr>
        </thead>
        <tbody>
            @foreach ($pengajuan->barangs as $barang)
                <tr>
                    <td>{{ $loop->iteration }}</td>
                    <td>{{ $barang->nama_barang }}</td>
                    <td>{{ $barang->kode_barang }}</td>
                    <td>{{ $barang->nup }}</td>
                    <td>{{ $barang->pivot->kondisi_serah ?? $barang->kondisi }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>
    <p>Keperluan: {{ $pengajuan->keperluan ?: '-' }}</p>

    <table class="ttd">
        <tr>
            @foreach (['Pihak Pertama' => $pertama, 'Pihak Kedua' => $kedua] as $sebutan => $pihak)
                <td width="50%">
                    {{ $sebutan }}<br><br><br><br><br>
                    <span class="nama">{{ $pihak['nama'] }}</span><br>NIP {{ $pihak['nip'] ?: '-' }}
                </td>
            @endforeach
        </tr>
    </table>
</body>
</html>
