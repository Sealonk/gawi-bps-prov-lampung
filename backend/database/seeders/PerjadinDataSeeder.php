<?php

namespace Database\Seeders;

use App\Imports\PermohonanDataImport;
use App\Imports\PermohonanPelaksanaDataImport;
use App\Imports\SuratTugasDataImport;
use App\Imports\SuratTugasPelaksanaDataImport;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Facades\Excel;

class PerjadinDataSeeder extends Seeder
{
    public function run(): void
    {
        $templateDir = base_path('../docs/templates');

        $files = [
            'Template_Permohonan.csv' => PermohonanDataImport::class,
            'Template_Permohonan_Pelaksana.csv' => PermohonanPelaksanaDataImport::class,
            'Template_Surat_Tugas.csv' => SuratTugasDataImport::class,
            'Template_Surat_Tugas_Pelaksana.csv' => SuratTugasPelaksanaDataImport::class,
        ];

        foreach ($files as $filename => $importClass) {
            $filePath = $templateDir . '/' . $filename;

            if (!file_exists($filePath)) {
                $this->command->error("File tidak ditemukan: $filePath");
                continue;
            }

            $this->command->info("Mengimpor $filename...");

            DB::beginTransaction();
            try {
                $import = new $importClass;
                Excel::import($import, $filePath);

                if (count($import->errors) > 0) {
                    DB::rollBack();
                    $this->command->error("Gagal mengimpor $filename:");
                    foreach ($import->errors as $error) {
                        $this->command->error("  - $error");
                    }
                    continue;
                }

                DB::commit();
                $this->command->info("  → Berhasil: {$import->importedCount} records");
            } catch (\Exception $e) {
                DB::rollBack();
                $this->command->error("  → Exception: " . $e->getMessage());
            }
        }

        $this->command->info("\nSelesai.");
    }
}
