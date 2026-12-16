<?php

namespace App\Imports;

use App\Models\SatuanKerja;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class SatuanKerjaImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        // 1. Validasi Semua Baris Terlebih Dahulu
        foreach ($rows as $index => $row) {
            // Validate row data
            $validator = Validator::make($row->toArray(), [
                'kode' => 'required|string|max:10',
                'nama' => 'required|string|max:255',
                'ibukota' => 'required|string|max:100',
                'alamat' => 'nullable|string',
                'kode_pos' => 'nullable|string|max:10',
                'telepon' => 'nullable|string|max:50',
                'email' => 'nullable|email',
                'website' => 'nullable|string',
            ]);

            if ($validator->fails()) {
                $this->errors[] = 'Baris '.($index + 2).': '.implode(', ', $validator->errors()->all());
            }
        }

        // Jika ada error, hentikan proses dan jangan simpan apapun
        if (count($this->errors) > 0) {
            return;
        }

        // 2. Eksekusi Penyimpanan Data (Jika tidak ada error)
        foreach ($rows as $index => $row) {
            try {
                SatuanKerja::updateOrCreate(
                    ['kode' => trim($row['kode'])],
                    [
                        'slug' => Str::uuid(),
                        'nama' => trim($row['nama']),
                        'ibukota' => trim($row['ibukota']),
                        'alamat' => isset($row['alamat']) ? trim($row['alamat']) : null,
                        'kode_pos' => isset($row['kode_pos']) ? trim($row['kode_pos']) : null,
                        'telepon' => isset($row['telepon']) ? trim($row['telepon']) : null,
                        'email' => isset($row['email']) ? trim($row['email']) : null,
                        'website' => isset($row['website']) ? trim($row['website']) : null,
                        'status' => true,
                    ]
                );
                $this->importedCount++;
            } catch (\Exception $e) {
                $this->errors[] = 'Baris '.($index + 2).': Gagal menyimpan data. '.$e->getMessage();
            }
        }
    }
}
