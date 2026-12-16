<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
            SatuanKerjaSeeder::class,
            UserSeeder::class,
            DokumenSuratKodeSeeder::class,
            DokumenDataSeeder::class,
            KeuanganKategoriSeeder::class,
        ]);
    }
}
