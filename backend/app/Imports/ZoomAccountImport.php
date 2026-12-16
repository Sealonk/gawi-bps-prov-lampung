<?php

namespace App\Imports;

use App\Models\SatuanKerja;
use App\Models\ZoomAccount;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class ZoomAccountImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        $validRows = [];

        // 1. Validate all rows first
        foreach ($rows as $index => $row) {
            $rowNumber = $index + 2; // +2 because header is row 1
            $rowArray = $row->toArray();

            // Normalisasi Key untuk fleksibilitas nama kolom header
            if (! isset($rowArray['satuan_kerja'])) {
                if (isset($rowArray['kode_satuan_kerja'])) {
                    $rowArray['satuan_kerja'] = $rowArray['kode_satuan_kerja'];
                } elseif (isset($rowArray['satker'])) {
                    $rowArray['satuan_kerja'] = $rowArray['satker'];
                } elseif (isset($rowArray['kode_satker'])) {
                    $rowArray['satuan_kerja'] = $rowArray['kode_satker'];
                }
            }

            $validator = Validator::make($rowArray, [
                'satuan_kerja' => 'required|exists:satuan_kerjas,kode',
                'nama_akun' => 'required|string|max:100',
                'email_akun' => 'nullable|email|max:100',
                'deskripsi' => 'nullable|string',
                'kapasitas' => 'nullable|integer|min:1',
                'jumlah_lisensi' => 'nullable|integer|min:1',
                'status' => 'nullable|in:aktif,tidak aktif,1,0,true,false',
            ], [
                'satuan_kerja.required' => "Baris $rowNumber: Kode Satuan Kerja wajib diisi.",
                'satuan_kerja.exists' => "Baris $rowNumber: Kode Satuan Kerja '{$rowArray['satuan_kerja']}' tidak ditemukan.",
                'nama_akun.required' => "Baris $rowNumber: Nama Akun wajib diisi.",
                'email_akun.email' => "Baris $rowNumber: Format Email Akun tidak valid.",
            ]);

            if ($validator->fails()) {
                foreach ($validator->errors()->all() as $error) {
                    $this->errors[] = $error;
                }

                continue;
            }

            $validRows[] = $rowArray;
        }

        // If there are errors, stop here
        if (count($this->errors) > 0) {
            return;
        }

        // 2. Process data if no errors
        foreach ($validRows as $row) {
            $satuanKerja = SatuanKerja::where('kode', $row['satuan_kerja'])->first();

            // Normalize Status
            $status = true;
            if (isset($row['status'])) {
                $statusStr = strtolower((string) $row['status']);
                if (in_array($statusStr, ['tidak aktif', '0', 'false'])) {
                    $status = false;
                }
            }

            // Determine unique key for updateOrCreate
            // Priority: Email, then Nama+Satker
            $attributes = [];
            if (! empty($row['email_akun'])) {
                $attributes = ['email_akun' => $row['email_akun']];
            } else {
                $attributes = [
                    'satuan_kerja_kode' => $satuanKerja->kode,
                    'nama_akun' => $row['nama_akun'],
                ];
            }

            $zoom = ZoomAccount::where($attributes)->first();

            $dataToSave = [
                'satuan_kerja_kode' => $satuanKerja->kode,
                'nama_akun' => $row['nama_akun'],
                'email_akun' => $row['email_akun'],
                'deskripsi' => $row['deskripsi'],
                'kapasitas' => $row['kapasitas'] ?? 100,
                'jumlah_lisensi' => $row['jumlah_lisensi'] ?? 100,
                'status' => $status,
            ];

            if ($zoom) {
                $zoom->update($dataToSave);
            } else {
                $dataToSave['slug'] = (string) Str::uuid();
                ZoomAccount::create($dataToSave);
            }

            $this->importedCount++;
        }
    }
}
