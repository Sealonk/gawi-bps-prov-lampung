<?php

namespace Database\Seeders;

use App\Models\SatuanKerja;
use Illuminate\Database\Seeder;
use Ramsey\Uuid\Uuid;

class SatuanKerjaSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $satkerData = [
            ['kode' => '1800', 'nama' => 'BPS Provinsi Lampung', 'ibukota' => 'Bandar Lampung'],
            ['kode' => '1801', 'nama' => 'BPS Kabupaten Lampung Barat', 'ibukota' => 'Liwa'],
            ['kode' => '1802', 'nama' => 'BPS Kabupaten Tanggamus', 'ibukota' => 'Kota Agung'],
            ['kode' => '1803', 'nama' => 'BPS Kabupaten Lampung Selatan', 'ibukota' => 'Kalianda'],
            ['kode' => '1804', 'nama' => 'BPS Kabupaten Lampung Timur', 'ibukota' => 'Sukadana'],
            ['kode' => '1805', 'nama' => 'BPS Kabupaten Lampung Tengah', 'ibukota' => 'Gunung Sugih'],
            ['kode' => '1806', 'nama' => 'BPS Kabupaten Lampung Utara', 'ibukota' => 'Kotabumi'],
            ['kode' => '1807', 'nama' => 'BPS Kabupaten Way Kanan', 'ibukota' => 'Blambangan Umpu'],
            ['kode' => '1808', 'nama' => 'BPS Kabupaten Tulang Bawang', 'ibukota' => 'Menggala'],
            ['kode' => '1809', 'nama' => 'BPS Kabupaten Pesawaran', 'ibukota' => 'Gedong Tataan'],
            ['kode' => '1810', 'nama' => 'BPS Kabupaten Pringsewu', 'ibukota' => 'Pringsewu'],
            ['kode' => '1811', 'nama' => 'BPS Kabupaten Mesuji', 'ibukota' => 'Wiralaga Mulya'],
            ['kode' => '1812', 'nama' => 'BPS Kabupaten Tulang Bawang Barat', 'ibukota' => 'Panaragan Jaya'],
            ['kode' => '1813', 'nama' => 'BPS Kabupaten Pesisir Barat', 'ibukota' => 'Krui'],
            ['kode' => '1871', 'nama' => 'BPS Kota Bandar Lampung', 'ibukota' => 'Bandar Lampung'],
            ['kode' => '1872', 'nama' => 'BPS Kota Metro', 'ibukota' => 'Metro'],
        ];

        foreach ($satkerData as $data) {
            SatuanKerja::create([
                'slug' => Uuid::uuid7()->toString(),
                'kode' => $data['kode'],
                'nama' => $data['nama'],
                'ibukota' => $data['ibukota'],
                'email' => null,
                'status' => true,
            ]);
        }
    }
}
