<?php

namespace App\Imports;

use App\Models\Pok;
use App\Models\SatuanKerja;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class PokImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        // 1. Validate all rows first
        foreach ($rows as $index => $row) {
            $rowNumber = $index + 2;

            // Normalize Satuan Kerja Key (Handle various column names)
            $satuanKerjaKode = $row->get('satuan_kerja') ??
                               $row->get('kode_satuan_kerja') ??
                               $row->get('satker') ??
                               $row->get('kode_satker');

            // Inject normalized key for validation if found
            if ($satuanKerjaKode) {
                // We need to modify the array for validation, but $row is a Collection
                // so we can't just set $row['satuan_kerja'] for the validator which uses $row->toArray()
                // Instead, we'll merge it into the data array passed to validator
                $rowData = $row->toArray();
                $rowData['satuan_kerja'] = $satuanKerjaKode;
            } else {
                $rowData = $row->toArray();
            }

            $validator = Validator::make($rowData, [
                'tahun_anggaran' => 'required|digits:4',
                'satuan_kerja' => 'required|exists:satuan_kerjas,kode',
                'kode_program' => 'required',
                'nama_program' => 'required',
                'kode_kegiatan' => 'required',
                'nama_kegiatan' => 'required',
                'kode_output' => 'required',
                'nama_output' => 'required',
                'kode_komponen' => 'required',
                'nama_komponen' => 'required',
                // Other fields are nullable or optional depending on depth
            ], [
                'tahun_anggaran.required' => "Baris $rowNumber: Tahun Anggaran wajib diisi.",
                'satuan_kerja.required' => "Baris $rowNumber: Kode Satuan Kerja wajib diisi.",
                'satuan_kerja.exists' => "Baris $rowNumber: Kode Satuan Kerja '{$row['satuan_kerja']}' tidak ditemukan.",
            ]);

            if ($validator->fails()) {
                foreach ($validator->errors()->all() as $error) {
                    $this->errors[] = $error;
                }
            }
        }

        if (count($this->errors) > 0) {
            return;
        }

        // 2. Process data
        foreach ($rows as $row) {
            // Retrieve normalized satuan kerja code again
            $satuanKerjaKode = $row->get('satuan_kerja') ??
                               $row->get('kode_satuan_kerja') ??
                               $row->get('satker') ??
                               $row->get('kode_satker');

            $satuanKerja = SatuanKerja::where('kode', $satuanKerjaKode)->first();

            // Unique keys for updateOrCreate
            $keys = [
                'tahun_anggaran' => $row->get('tahun_anggaran'),
                'satuan_kerja_kode' => $satuanKerja->kode,
                'kode_program' => $row->get('kode_program'),
                'kode_kegiatan' => $row->get('kode_kegiatan'),
                'kode_output' => $row->get('kode_output'),
                // 'kode_sub_output' => $row->get('kode_sub_output') ?? null,
                'kode_komponen' => $row->get('kode_komponen'),
                // 'kode_sub_komponen' => $row->get('kode_sub_komponen') ?? null,
                // 'kode_akun' => $row->get('kode_akun') ?? null,
                // 'detil' => $row->get('detil') ?? null,
                // Using too many keys might create duplicates if small details change.
                // Let's stick to the main structural codes + detil if present.
                // Actually, POK lines are distinct by their full hierarchy + detail.
                // If 'full_code' is present, use it?
            ];

            // If full_code is present in row, add it to keys
            if (! empty($row->get('full_code'))) {
                $keys['full_code'] = $row->get('full_code');
            } else {
                // Otherwise include all hierarchy codes to be specific
                $keys['kode_sub_output'] = $row->get('kode_sub_output') ?? null;
                $keys['kode_sub_komponen'] = $row->get('kode_sub_komponen') ?? null;
                $keys['kode_akun'] = $row->get('kode_akun') ?? null;
                $keys['detil'] = $row->get('detil') ?? null;
            }

            Pok::updateOrCreate(
                $keys,
                [
                    'nama_program' => $row->get('nama_program'),
                    'nama_kegiatan' => $row->get('nama_kegiatan'),
                    'nama_output' => $row->get('nama_output'),
                    'nama_sub_output' => $row->get('nama_sub_output') ?? null,
                    'nama_komponen' => $row->get('nama_komponen'),
                    'nama_sub_komponen' => $row->get('nama_sub_komponen') ?? null,
                    'nama_akun' => $row->get('nama_akun') ?? null,
                    // Ensure keys are also in the data to be saved (updateOrCreate merges them, but for clarity)
                    'kode_sub_output' => $row->get('kode_sub_output') ?? null,
                    'kode_sub_komponen' => $row->get('kode_sub_komponen') ?? null,
                    'kode_akun' => $row->get('kode_akun') ?? null,
                    'detil' => $row->get('detil') ?? null,
                    'full_code' => $row->get('full_code') ?? null,
                ]
            );

            $this->importedCount++;
        }
    }
}
