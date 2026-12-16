<?php

namespace App\Imports;

use App\Models\SatuanKerja;
use App\Models\TimKerja;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class TimKerjaImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        $validRows = [];

        // 1. Validasi Semua Baris Terlebih Dahulu
        foreach ($rows as $index => $row) {
            $rowArray = $row->toArray();

            // Normalisasi Key: Handle kemungkinan nama kolom yang berbeda untuk 'satker'
            if (! isset($rowArray['satker'])) {
                if (isset($rowArray['kode_satker'])) {
                    $rowArray['satker'] = $rowArray['kode_satker'];
                } elseif (isset($rowArray['satuan_kerja'])) {
                    $rowArray['satker'] = $rowArray['satuan_kerja'];
                } elseif (isset($rowArray['kode_satuan_kerja'])) {
                    $rowArray['satker'] = $rowArray['kode_satuan_kerja'];
                }
            }

            // Validasi Format
            $validator = Validator::make($rowArray, [
                'tahun' => 'required|numeric',
                'satker' => 'required|exists:satuan_kerjas,kode', // Ini kode satker
                'kode' => 'required',
                'nama' => 'required',
            ], [
                'tahun.required' => 'Kolom Tahun wajib diisi.',
                'tahun.numeric' => 'Kolom Tahun harus berupa angka.',
                'satker.required' => 'Kolom Kode Satuan Kerja (header: satker/kode_satker) wajib diisi.',
                'satker.exists' => "Satuan Kerja dengan kode '{$rowArray['satker']}' tidak ditemukan.",
                'kode.required' => 'Kolom Kode Tim Kerja wajib diisi.',
                'nama.required' => 'Kolom Nama Tim Kerja wajib diisi.',
            ]);

            if ($validator->fails()) {
                $errorMsg = implode(', ', $validator->errors()->all());
                $this->errors[] = 'Baris '.($index + 2).': '.$errorMsg;

                continue; // Lanjut cek baris berikutnya
            }

            // Lookup ID Satuan Kerja berdasarkan Kode
            $kodeSatker = trim($rowArray['satker']);
            $satker = SatuanKerja::where('kode', $kodeSatker)->first();

            // Simpan data yang sudah valid untuk diproses nanti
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
        foreach ($validRows as $index => $data) {
            $rowArray = $data['row'];
            $satkerKode = $data['satker_kode'];

            try {
                TimKerja::updateOrCreate(
                    [
                        'kode' => trim($rowArray['kode']), // Kunci Unik
                    ],
                    [
                        'slug' => Str::uuid(),
                        'tahun' => (int) $rowArray['tahun'],
                        'satuan_kerja_kode' => $satkerKode,
                        'nama' => trim($rowArray['nama']),
                        'akronim' => isset($rowArray['akronim']) ? trim($rowArray['akronim']) : null,
                        'status' => true, // Default aktif
                    ]
                );
                $this->importedCount++;
            } catch (\Exception $e) {
                $this->errors[] = 'Gagal menyimpan data kode '.$rowArray['kode'].': '.$e->getMessage();
            }
        }
    }
}
