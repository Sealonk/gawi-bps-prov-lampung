<?php

namespace Database\Seeders;

use App\Models\BmnBarang;
use App\Models\BmnPengajuan;
use App\Models\BmnRekanan;
use App\Models\BmnRuangan;
use App\Support\Bmn\BmnReferensi;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Data contoh BMN untuk pengujian lokal. Tidak dipanggil oleh migrasi maupun DatabaseSeeder.
 * Jalankan manual bila perlu: `php artisan db:seed --class=BmnSeeder`.
 */
class BmnSeeder extends Seeder
{
    /** kode, nama, lantai, penanggung jawab, gudang */
    private const RUANGAN = [
        ['R101', 'Ruang Tata Usaha', '1', 'Penanggung Jawab TU', false],
        ['R201', 'Ruang Rapat', '2', 'Penanggung Jawab Rapat', false],
        ['R202', 'Ruang Pengolahan', '2', 'Penanggung Jawab Pengolahan', false],
        ['GUDANG', BmnReferensi::NAMA_GUDANG, '1', 'Pengelola BMN', true],
    ];

    /** kategori, tipe, kode barang, NUP, nama, merk, model, kondisi, pemegang, kode ruangan, nilai */
    private const BARANG = [
        ['tik', 'Laptop', '3100102002', 1, 'Laptop Pengolahan', 'Merk A', 'Seri 14', BmnReferensi::BAIK, 'Pegawai Contoh 1', 'R202', 17500000],
        ['tik', 'Laptop', '3100102002', 2, 'Laptop Cadangan', 'Merk A', 'Seri 14', BmnReferensi::BAIK, null, 'GUDANG', 17500000],
        ['tik', 'PC Unit', '3100102001', 1, 'PC Pelayanan', 'Merk B', 'Tower 5', BmnReferensi::KENDALA, 'Pegawai Contoh 2', 'R101', 12000000],
        ['tik', 'Printer', '3100203003', 1, 'Printer Tata Usaha', 'Merk C', 'L-300', BmnReferensi::RUSAK_RINGAN, 'Pegawai Contoh 2', 'R101', 3200000],
        ['tik', 'Proyektor', '3050104001', 1, 'Proyektor Rapat', 'Merk D', 'X-1', BmnReferensi::TIDAK_BISA, null, 'R201', 8500000],
        ['non_tik', 'AC', '3050204004', 1, 'AC Ruang Rapat', 'Merk E', '2 PK', BmnReferensi::BAIK, null, 'R201', 7800000],
        ['non_tik', 'Kursi', '3050201003', 1, 'Kursi Rapat', null, null, BmnReferensi::BAIK, null, 'R201', 650000],
        ['non_tik', 'Meja', '3050201002', 1, 'Meja Arsip Lama', null, null, BmnReferensi::RUSAK_BERAT, null, 'GUDANG', 900000],
    ];

    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->warn('BmnSeeder hanya untuk pengujian lokal dan tidak dijalankan di production.');

            return;
        }

        $satker = (string) config('bmn.satker_bawaan');
        $ruangan = [];
        foreach (self::RUANGAN as [$kode, $nama, $lantai, $pj, $gudang]) {
            $ruangan[$kode] = BmnRuangan::firstOrCreate(
                ['satuan_kerja_kode' => $satker, 'kode' => $kode],
                ['nama' => $nama, 'lantai' => $lantai, 'penanggung_jawab_nama' => $pj, 'is_gudang' => $gudang]
            );
        }
        foreach (['CV Contoh Komputer' => 'Perangkat TIK', 'CV Contoh Pendingin' => 'AC dan kelistrikan'] as $nama => $bidang) {
            BmnRekanan::firstOrCreate(['satuan_kerja_kode' => $satker, 'nama' => $nama], ['bidang' => $bidang]);
        }
        foreach (self::BARANG as $isi) {
            $this->buatBarang($satker, $ruangan, $isi);
        }
        $this->buatPerbaikan($satker);
    }

    /** @param  array<string, BmnRuangan>  $ruangan */
    private function buatBarang(string $satker, array $ruangan, array $isi): void
    {
        [$kategori, $tipe, $kode, $nup, $nama, $merk, $model, $kondisi, $pemegang, $kodeRuangan, $nilai] = $isi;
        $lokasi = $ruangan[$kodeRuangan];
        $barang = BmnBarang::firstOrCreate(
            ['satuan_kerja_kode' => $satker, 'kode_barang' => $kode, 'nup' => (string) $nup],
            [
                'qr_token' => 'BMN-'.strtoupper(Str::random(10)),
                'kategori' => $kategori,
                'jenis_bmn' => $tipe,
                'nama_barang' => $nama,
                'merk' => $merk,
                'tipe' => $model,
                'kondisi' => $kondisi,
                'nama_pengguna' => $pemegang,
                'ruangan_id' => $lokasi->id,
                'lokasi_ruangan' => $lokasi->label,
                'nilai_perolehan' => $nilai,
                'tanggal_perolehan' => '2024-01-15',
                'status_penggunaan' => $pemegang ? BmnReferensi::DIGUNAKAN : BmnReferensi::TERSEDIA,
            ]
        );
        if ($barang->wasRecentlyCreated) {
            $barang->riwayats()->create([
                'jenis_aktivitas' => 'registrasi_awal',
                'kondisi_sesudah' => $kondisi,
                'pemegang_sesudah_nama' => $pemegang,
                'lokasi_ruangan' => $lokasi->label,
                'metode_pencatatan' => 'manual',
                'catatan' => 'Barang didaftarkan ke data master.',
                'tanggal_pencatatan' => now(),
                'dicatat_oleh' => 'Data contoh',
            ]);
        }
    }

    /** Satu tiket perbaikan yang menunggu rekomendasi Admin TI. */
    private function buatPerbaikan(string $satker): void
    {
        $printer = BmnBarang::where(['satuan_kerja_kode' => $satker, 'kode_barang' => '3100203003', 'nup' => '1'])->first();
        $tiket = BmnPengajuan::firstOrCreate(['nomor_pengajuan' => 'BMN/CONTOH/0001'], [
            'satuan_kerja_kode' => $satker,
            'kategori' => 'tik',
            'jenis_pengajuan' => BmnReferensi::PEMELIHARAAN,
            'bmn_barang_id' => $printer->id,
            'nama_barang' => $printer->nama_barang,
            'jumlah' => 1,
            'pemohon_nama' => 'Pegawai Contoh 2',
            'keperluan' => 'Hasil cetak bergaris.',
            'status' => 'menunggu_persetujuan',
            'posisi' => BmnReferensi::ADMIN_TI,
            'kondisi_awal' => $printer->kondisi,
            'tanggal_mulai' => today(),
            'diajukan_pada' => now(),
        ]);
        if ($tiket->wasRecentlyCreated) {
            $tiket->barangs()->attach($printer->id, ['urutan' => 0]);
            $tiket->logs()->create(['posisi' => BmnReferensi::ADMIN_TI, 'pada' => now(), 'oleh' => 'Pegawai Contoh 2', 'catatan' => 'Pengajuan dikirim.']);
        }
    }
}
