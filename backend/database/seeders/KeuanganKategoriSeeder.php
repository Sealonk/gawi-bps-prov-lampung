<?php

namespace Database\Seeders;

use App\Models\KeuanganKategori;
use App\Models\KeuanganNotifikasi;
use Illuminate\Database\Seeder;

class KeuanganKategoriSeeder extends Seeder
{
    /**
     * Seed kategori default notifikasi keuangan + kategori sistem REKAP.
     */
    public function run(): void
    {
        $kategoris = [
            ['kode' => 'GAJI', 'nama' => 'Gaji', 'jenis' => 'pendapatan'],
            ['kode' => 'TK', 'nama' => 'Tunjangan Kinerja (TK)', 'jenis' => 'pendapatan'],
            ['kode' => 'UANG_MAKAN', 'nama' => 'Uang Makan', 'jenis' => 'pendapatan'],
            ['kode' => 'HONOR', 'nama' => 'Honor', 'jenis' => 'pendapatan'],
            ['kode' => 'POTONGAN', 'nama' => 'Potongan', 'jenis' => 'potongan'],
        ];

        foreach ($kategoris as $index => $item) {
            KeuanganKategori::firstOrCreate(
                ['kode' => $item['kode']],
                [
                    'nama'       => $item['nama'],
                    'jenis'      => $item['jenis'],
                    'template'   => KeuanganKategori::DEFAULT_TEMPLATE,
                    'is_active'  => true,
                    'urutan'     => $index + 1,
                    'created_by' => 'system',
                    'updated_by' => 'system',
                ]
            );
        }

        KeuanganKategori::firstOrCreate(
            ['kode' => 'REKAP'],
            [
                'nama'       => 'Rekap Bulanan',
                'jenis'      => 'pendapatan',
                'template'   => KeuanganNotifikasi::REKAP_TEMPLATE,
                'is_active'  => false,
                'urutan'     => 99,
                'created_by' => 'system',
                'updated_by' => 'system',
            ]
        );
    }
}
