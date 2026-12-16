<?php

namespace App\Imports;

use App\Models\Mitra;
use App\Models\SatuanKerja;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class MitraImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        $validRows = [];

        // 1. Validasi Semua Baris Terlebih Dahulu
        foreach ($rows as $index => $row) {
            $rowArray = $row->toArray();

            // Normalisasi Key
            if (! isset($rowArray['satuan_kerja'])) {
                if (isset($rowArray['kode_satuan_kerja'])) {
                    $rowArray['satuan_kerja'] = $rowArray['kode_satuan_kerja'];
                } elseif (isset($rowArray['satker'])) {
                    $rowArray['satuan_kerja'] = $rowArray['satker'];
                } elseif (isset($rowArray['kode_satker'])) {
                    $rowArray['satuan_kerja'] = $rowArray['kode_satker'];
                } elseif (isset($rowArray['nama_satuan_kerja'])) {
                    $rowArray['satuan_kerja'] = $rowArray['nama_satuan_kerja'];
                } // Support by name fallback
            }

            if (! isset($rowArray['nik_nip'])) {
                if (isset($rowArray['nik'])) {
                    $rowArray['nik_nip'] = $rowArray['nik'];
                } elseif (isset($rowArray['nip'])) {
                    $rowArray['nik_nip'] = $rowArray['nip'];
                } elseif (isset($rowArray['niknip'])) {
                    $rowArray['nik_nip'] = $rowArray['niknip'];
                }
            }

            $validator = Validator::make($rowArray, [
                'satuan_kerja' => 'required',
                'nama' => 'required',
            ], [
                'satuan_kerja.required' => 'Kolom Kode Satuan Kerja wajib diisi.',
                'nama.required' => 'Kolom Nama Mitra wajib diisi.',
            ]);

            if ($validator->fails()) {
                $errorMsg = implode(', ', $validator->errors()->all());
                $this->errors[] = 'Baris '.($index + 2).': '.$errorMsg;

                continue;
            }

            // Lookup Satker (bisa berdasarkan kode atau nama)
            $searchSatker = trim($rowArray['satuan_kerja']);
            $satker = SatuanKerja::where('kode', $searchSatker)
                ->orWhere('nama', $searchSatker)
                ->first();

            if (! $satker) {
                $this->errors[] = 'Baris '.($index + 2).": Satuan Kerja '{$searchSatker}' tidak ditemukan.";

                continue;
            }

            $validRows[] = [
                'row' => $rowArray,
                'satker_kode' => $satker->kode,
            ];
        }

        // Jika ada error, hentikan proses dan jangan simpan apapun
        if (count($this->errors) > 0) {
            return;
        }

        // 2. Eksekusi Penyimpanan Data (Jika tidak ada error)
        foreach ($validRows as $data) {
            $rowArray = $data['row'];
            $satkerKode = $data['satker_kode'];

            try {
                // Determine update criteria
                $criteria = [];
                if (isset($rowArray['nik_nip']) && ! empty($rowArray['nik_nip'])) {
                    $criteria = ['nik_nip' => trim($rowArray['nik_nip'])];
                } else {
                    // Fallback to name + satker combination if no NIK/NIP
                    $criteria = [
                        'nama' => trim($rowArray['nama']),
                        'satuan_kerja_kode' => $satkerKode,
                    ];
                }

                Mitra::updateOrCreate(
                    $criteria,
                    [
                        'satuan_kerja_kode' => $satkerKode,
                        'slug' => Str::uuid(),
                        'nama' => trim($rowArray['nama']),
                        'nik_nip' => isset($rowArray['nik_nip']) ? trim($rowArray['nik_nip']) : null,
                        'jabatan' => isset($rowArray['jabatan']) ? trim($rowArray['jabatan']) : null,
                        'status' => true,
                    ]
                );
                $this->importedCount++;
            } catch (\Exception $e) {
                $this->errors[] = 'Gagal menyimpan mitra '.$rowArray['nama'].': '.$e->getMessage();
            }
        }
    }
}
