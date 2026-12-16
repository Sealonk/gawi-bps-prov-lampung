<?php

namespace App\Imports;

use App\Models\PerjadinPermohonan;
use App\Models\SatuanKerja;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class PermohonanImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        $validRows = [];

        foreach ($rows as $index => $row) {
            $rowArray = $row->toArray();

            // Skip empty rows
            if (empty($rowArray['kode_satuan_kerja']) && empty($rowArray['judul'])) {
                continue;
            }

            // Normalize keys
            if (! isset($rowArray['kode_satuan_kerja'])) {
                if (isset($rowArray['satuan_kerja_kode'])) {
                    $rowArray['kode_satuan_kerja'] = $rowArray['satuan_kerja_kode'];
                } elseif (isset($rowArray['kode_satker'])) {
                    $rowArray['kode_satuan_kerja'] = $rowArray['kode_satker'];
                } else {
                    $rowArray['kode_satuan_kerja'] = null;
                }
            }

            // Trim whitespace
            foreach ($rowArray as $key => $value) {
                if (is_string($value)) {
                    $rowArray[$key] = trim($value);
                }
            }

            $validator = Validator::make($rowArray, [
                'kode_satuan_kerja' => 'required|exists:satuan_kerjas,kode',
                'judul' => 'required',
                'tujuan_kegiatan' => 'required',
            ], [
                'kode_satuan_kerja.required' => 'Kolom Kode Satuan Kerja wajib diisi.',
                'kode_satuan_kerja.exists' => "Kode Satuan Kerja '{$rowArray['kode_satuan_kerja']}' tidak ditemukan.",
                'judul.required' => 'Kolom Judul wajib diisi.',
                'tujuan_kegiatan.required' => 'Kolom Tujuan Kegiatan wajib diisi.',
            ]);

            if ($validator->fails()) {
                $errorMsg = implode(', ', $validator->errors()->all());
                $this->errors[] = 'Baris '.($index + 2).': '.$errorMsg;

                continue;
            }

            $validRows[] = $rowArray;
        }

        // If any errors, stop processing
        if (count($this->errors) > 0) {
            return;
        }

        // Save data
        foreach ($validRows as $rowArray) {
            try {
                $satker = SatuanKerja::where('kode', $rowArray['kode_satuan_kerja'])->first();

                $mengingatValue = null;
                if (isset($rowArray['mengingat']) && ! empty($rowArray['mengingat'])) {
                    $mengingatValue = $rowArray['mengingat'];
                }

                PerjadinPermohonan::create([
                    'satuan_kerja_kode' => $satker->kode,
                    'slug' => (string) Str::uuid(),
                    'judul' => $rowArray['judul'],
                    'tujuan_kegiatan' => $rowArray['tujuan_kegiatan'],
                    'output_kegiatan' => isset($rowArray['output_kegiatan']) && ! empty($rowArray['output_kegiatan']) ? $rowArray['output_kegiatan'] : null,
                    'sumber_anggaran' => isset($rowArray['sumber_anggaran']) && ! empty($rowArray['sumber_anggaran']) ? $rowArray['sumber_anggaran'] : null,
                    'kode_anggaran' => isset($rowArray['kode_anggaran']) && ! empty($rowArray['kode_anggaran']) ? $rowArray['kode_anggaran'] : null,
                    'menimbang' => isset($rowArray['menimbang']) && ! empty($rowArray['menimbang']) ? $rowArray['menimbang'] : null,
                    'mengingat' => $mengingatValue,
                    'status' => 'draft',
                ]);

                $this->importedCount++;
            } catch (\Exception $e) {
                $this->errors[] = 'Gagal menyimpan data baris '.($this->importedCount + 1).': '.$e->getMessage();
            }
        }
    }
}
