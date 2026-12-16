<?php

namespace App\Imports;

use App\Models\PerjadinJabatan;
use App\Models\SatuanKerja;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class PerjadinJabatanImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        foreach ($rows as $index => $row) {
            $rowArray = $row->toArray();

            if (empty($rowArray['kode_satuan_kerja']) && empty($rowArray['tahun'])) {
                continue;
            }

            if (! isset($rowArray['kode_satuan_kerja'])) {
                if (isset($rowArray['satuan_kerja_kode'])) {
                    $rowArray['kode_satuan_kerja'] = $rowArray['satuan_kerja_kode'];
                } elseif (isset($rowArray['kode_satker'])) {
                    $rowArray['kode_satuan_kerja'] = $rowArray['kode_satker'];
                } else {
                    $rowArray['kode_satuan_kerja'] = null;
                }
            }

            foreach ($rowArray as $key => $value) {
                if (is_string($value)) {
                    $rowArray[$key] = trim($value);
                }
            }

            $validator = Validator::make($rowArray, [
                'kode_satuan_kerja' => 'required|exists:satuan_kerjas,kode',
                'tahun' => 'required|integer|min:2000|max:2099',
            ], [
                'kode_satuan_kerja.required' => 'Kolom Kode Satuan Kerja wajib diisi.',
                'kode_satuan_kerja.exists' => "Kode Satuan Kerja '{$rowArray['kode_satuan_kerja']}' tidak ditemukan.",
                'tahun.required' => 'Kolom Tahun wajib diisi.',
            ]);

            if ($validator->fails()) {
                $errorMsg = implode(', ', $validator->errors()->all());
                $this->errors[] = 'Baris '.($index + 2).': '.$errorMsg;

                continue;
            }

            try {
                $satker = SatuanKerja::where('kode', $rowArray['kode_satuan_kerja'])->first();

                $nipKpa = isset($rowArray['nip_kpa']) && ! empty($rowArray['nip_kpa']) && $rowArray['nip_kpa'] !== '-' ? $rowArray['nip_kpa'] : null;
                $nipPpkPpis = isset($rowArray['nip_ppk_ppis']) && ! empty($rowArray['nip_ppk_ppis']) && $rowArray['nip_ppk_ppis'] !== '-' ? $rowArray['nip_ppk_ppis'] : null;
                $nipPpkDukman = isset($rowArray['nip_ppk_dukman']) && ! empty($rowArray['nip_ppk_dukman']) && $rowArray['nip_ppk_dukman'] !== '-' ? $rowArray['nip_ppk_dukman'] : null;
                $nipBendahara = isset($rowArray['nip_bendahara_pengeluaran']) && ! empty($rowArray['nip_bendahara_pengeluaran']) && $rowArray['nip_bendahara_pengeluaran'] !== '-' ? $rowArray['nip_bendahara_pengeluaran'] : null;

                PerjadinJabatan::updateOrCreate(
                    [
                        'satuan_kerja_kode' => $satker->kode,
                        'tahun' => (int) $rowArray['tahun'],
                    ],
                    [
                        'nip_kpa' => $nipKpa,
                        'nip_ppk_ppis' => $nipPpkPpis,
                        'nip_ppk_dukman' => $nipPpkDukman,
                        'nip_bendahara_pengeluaran' => $nipBendahara,
                        'status' => true,
                    ]
                );

                $this->importedCount++;
            } catch (\Exception $e) {
                $this->errors[] = 'Baris '.($index + 2).': '.$e->getMessage();
            }
        }
    }
}
