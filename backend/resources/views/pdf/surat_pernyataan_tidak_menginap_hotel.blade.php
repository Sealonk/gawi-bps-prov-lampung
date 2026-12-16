<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: Arial, Helvetica, sans-serif; font-size: 12pt; color: #000; }
        .title { text-align: center; font-weight: bold; font-size: 14pt; margin-top: 10px; }
        .mt-4 { margin-top: 16px; }
        .mt-6 { margin-top: 24px; }
        .mt-10 { margin-top: 40px; }
        .table { width: 100%; border-collapse: collapse; }
        .table td { padding: 2px 0; vertical-align: top; }
        .w-label { width: 22%; }
        .w-colon { width: 3%; text-align: center; }
        .justify { text-align: justify; line-height: 1.6; }
        .right { text-align: right; }
        .center { text-align: center; }
        .bold { font-weight: bold; }
    </style>
</head>
<body>
    <div class="title">SURAT PERNYATAAN</div>

    <div class="mt-6">Yang bertanda tangan di bawah ini:</div>

    <table class="table mt-4">
        <tr>
            <td class="w-label">Nama</td>
            <td class="w-colon">:</td>
            <td>{{ $data['pegawai_nama'] ?? '-' }}</td>
        </tr>
        <tr>
            <td class="w-label">NIP</td>
            <td class="w-colon">:</td>
            <td>{{ $data['pegawai_nip_baru'] ?? '-' }}</td>
        </tr>
        <tr>
            <td class="w-label">Golongan</td>
            <td class="w-colon">:</td>
            <td>{{ $data['pegawai_golongan'] ?? '-' }}</td>
        </tr>
        <tr>
            <td class="w-label">Jabatan</td>
            <td class="w-colon">:</td>
            <td>{{ $data['pegawai_jabatan'] ?? '-' }}</td>
        </tr>
    </table>

    <div class="mt-6 justify">
        Menyatakan dengan sesungguhnya bahwa saya telah {{ $data['surat_tujuan'] ?? '-' }} sesuai
        {{ $data['surat_no'] ?? '-' }} Tanggal {{ $data['surat_tanggal'] ?? '-' }}, saya benar-benar tidak menginap di akomodasi
        komersial (hotel) karena {{ $data['alasan'] ?? '-' }}.
    </div>

    <div class="mt-6 justify">
        Demikian pernyataan ini saya buat dengan sebenar-benarnya untuk dipergunakan sebagaimana mestinya.
        Apabila terdapat kekeliruan dalam pertanggungjawaban SPD dan mengakibatkan kerugian negara, saya bersedia
        dituntut sesuai peraturan yang berlaku.
    </div>

    <div class="mt-10 center" style="margin-left: auto; width: 50%;">
        <div>{{ $data['ibukota'] ?? '-' }}, {{ $data['tgl_laporan'] ?? '-' }}</div>
        <div>Yang Melakukan Perjalanan Dinas</div>
        <div class="signature-block">
            <br /><br /><br /><br />
        </div>
        <div class="bold">{{ $data['pegawai_nama'] ?? '-' }}</div>
        <div>NIP. {{ $data['pegawai_nip_baru'] ?? '-' }}</div>
    </div>
</body>
</html>
