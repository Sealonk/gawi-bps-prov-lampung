<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\DokumenSuratKode;

class DokumenSuratKodeSeeder extends Seeder
{
    public function run(): void
    {
        $csvPath = database_path('data/kode_surat.csv');

        if (! file_exists($csvPath)) {
            $this->command->warn("File not found: $csvPath");
            return;
        }

        $file = fopen($csvPath, 'r');
        $header = fgetcsv($file); // Skip header

        while (($row = fgetcsv($file)) !== false) {
            if (count($row) < 5) continue;

            DokumenSuratKode::updateOrCreate(
                [
                    'kode_tk1' => $row[0],
                    'kode_tk2' => $row[1],
                    'kode_tk3' => $row[3],
                ],
                [
                    'nama_tk2' => $row[2],
                    'nama_tk3' => $row[4],
                ]
            );
        }

        fclose($file);
        $this->command->info('Dokumen surat codes seeded successfully.');
    }
}
