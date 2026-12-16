<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: Arial, Helvetica, sans-serif; font-size: 12pt; color: #000; }
        .title { text-align: center; font-weight: bold; font-size: 14pt; margin-top: 10px; }
        .subtitle { text-align: center; font-weight: bold; font-size: 14pt; margin-top: 2px; }
        .mt-4 { margin-top: 16px; }
        .mt-6 { margin-top: 24px; }
        .mt-10 { margin-top: 40px; }
        .table { width: 100%; border-collapse: collapse; }
        .table td { padding: 2px 0; vertical-align: top; }
        .w-label { width: 28%; }
        .w-colon { width: 3%; text-align: center; }
        .justify { text-align: justify; line-height: 1.6; }
        .right { text-align: right; }
        .center { text-align: center; }
        .bold { font-weight: bold; }
    </style>
</head>
<body>
    <div class="title">SURAT PERNYATAAN</div>
    <div class="subtitle">TIDAK MENGGUNAKAN KENDARAAN DINAS</div>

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
            <td class="w-label">Pangkat / Golongan</td>
            <td class="w-colon">:</td>
            <td>{{ $data['pegawai_pangkat'] ?? '-' }} / {{ $data['pegawai_golongan'] ?? '-' }}</td>
        </tr>
        <tr>
            <td class="w-label">Jabatan</td>
            <td class="w-colon">:</td>
            <td>{{ $data['pegawai_jabatan'] ?? '-' }}</td>
        </tr>
        <tr>
            <td class="w-label">Unit Kerja</td>
            <td class="w-colon">:</td>
            <td>{{ $data['pegawai_satker'] ?? '-' }}</td>
        </tr>
    </table>

    <div class="mt-6 justify">
        Dengan ini menyatakan dengan sesungguhnya bahwa sehubungan dengan pelaksanaan Perjalanan Dinas Jabatan Dalam Kota berdasarkan:
    </div>

    <table class="table mt-4">
        <tr>
            <td class="w-label">Surat Tugas Nomor</td>
            <td class="w-colon">:</td>
            <td>{{ $data['surat_no'] ?? '-' }}</td>
        </tr>
        <tr>
            <td class="w-label">Tanggal surat tugas</td>
            <td class="w-colon">:</td>
            <td>{{ $data['surat_tanggal'] ?? '-' }}</td>
        </tr>
        <tr>
            <td class="w-label">Waktu pelaksanaan</td>
            <td class="w-colon">:</td>
            <td>{{ $data['tgl_berangkat'] ?? '-' }} s.d. {{ $data['tgl_pulang'] ?? '-' }}</td>
        </tr>
    </table>

    <div class="mt-6 justify">
        Saya benar-benar tidak menggunakan kendaraan dinas. Apabila terdapat kekeliruan dalam pertanggungjawaban SPD dan mengakibatkan kerugian negara,
        saya bersedia dituntut sesuai peraturan yang berlaku dan mengembalikan biaya penggantian transport yang sudah terlanjur diterima ke kas negara.
    </div>

    <div class="mt-6 justify">
        Demikian pernyataan ini dibuat dengan sebenar-benarnya untuk dipergunakan sebagaimana mestinya.
    </div>

    <div class="mt-10 center" style="margin-left: auto; width: 50%;">
        <div>{{ $data['ibukota'] ?? '-' }}, {{ $data['tgl_laporan'] ?? '-' }}</div>
        <div>Pelaksana Perjalanan Dinas dalam Kota</div>
        <div class="signature-block">
            <br /><br /><br /><br />
        </div>
        <div class="bold">{{ $data['pegawai_nama'] ?? '-' }}</div>
        <div>NIP. {{ $data['pegawai_nip_baru'] ?? '-' }}</div>
    </div>
</body>
</html>
