<?php

namespace Tests\Feature\Bmn;

use App\Models\BmnBarang;
use Database\Seeders\BmnSeeder;

class BmnSeederTest extends BmnTestCase
{
    public function test_seeder_opsional_cocok_dengan_skema_dan_aman_diulang(): void
    {
        $this->seed(BmnSeeder::class);
        $jumlah = BmnBarang::count();
        $this->seed(BmnSeeder::class);
        $this->assertSame($jumlah, BmnBarang::count());

        $this->sebagai($this->pengguna('bmn-superadmin', null))->getJson('/api/bmn/barangs')->assertJsonPath('data.total', $jumlah);
        $this->getJson('/api/bmn/tindak-lanjut')->assertJsonPath('data.data.0.posisi', 'admin_ti')->assertJsonPath('data.data.0.barang.nama_barang', 'Printer Tata Usaha');
        $this->getJson('/api/bmn/barangs/kelompok/ruangan')->assertJsonPath('data.total', 4);
    }
}
