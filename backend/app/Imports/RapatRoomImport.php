<?php

namespace App\Imports;

use App\Models\RapatRoom;
use App\Models\SatuanKerja;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class RapatRoomImport implements ToCollection, WithHeadingRow
{
    public $importedCount = 0;

    public $errors = [];

    public function collection(Collection $rows)
    {
        foreach ($rows as $index => $row) {
            $rowArray = $row->toArray();

            // Normalisasi Key untuk fleksibilitas nama kolom header
            // Kode Satuan Kerja
            if (! isset($rowArray['satuan_kerja_kode'])) {
                if (isset($rowArray['kode_satuan_kerja'])) {
                    $rowArray['satuan_kerja_kode'] = $rowArray['kode_satuan_kerja'];
                } elseif (isset($rowArray['kode_satker'])) {
                    $rowArray['satuan_kerja_kode'] = $rowArray['kode_satker'];
                } elseif (isset($rowArray['satker'])) {
                    $rowArray['satuan_kerja_kode'] = $rowArray['satker'];
                }
            }

            // Nama Ruangan
            if (! isset($rowArray['nama_room'])) {
                if (isset($rowArray['nama_ruangan'])) {
                    $rowArray['nama_room'] = $rowArray['nama_ruangan'];
                } elseif (isset($rowArray['nama_ruang'])) {
                    $rowArray['nama_room'] = $rowArray['nama_ruang'];
                }
            }

            // Skip empty rows
            if (empty($rowArray['nama_room']) && empty($rowArray['satuan_kerja_kode'])) {
                continue;
            }

            // Normalisasi data
            $rowArray['satuan_kerja_kode'] = isset($rowArray['satuan_kerja_kode']) ? trim($rowArray['satuan_kerja_kode']) : null;
            $rowArray['nama_room'] = isset($rowArray['nama_room']) ? trim($rowArray['nama_room']) : null;

            $validator = Validator::make($rowArray, [
                'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
                'nama_room' => 'required|string|max:100',
                'lokasi' => 'nullable|string|max:150',
                'deskripsi' => 'nullable|string',
                'kapasitas' => 'nullable|integer',
            ], [
                'satuan_kerja_kode.required' => 'Kolom Kode Satuan Kerja wajib diisi.',
                'satuan_kerja_kode.exists' => "Satuan Kerja dengan kode '{$rowArray['satuan_kerja_kode']}' tidak ditemukan.",
                'nama_room.required' => 'Kolom Nama Ruangan wajib diisi.',
            ]);

            if ($validator->fails()) {
                $errorMsg = implode(', ', $validator->errors()->all());
                $this->errors[] = 'Baris '.($index + 2).': '.$errorMsg;

                continue;
            }

            $satker = SatuanKerja::where('kode', $rowArray['satuan_kerja_kode'])->first();

            RapatRoom::create([
                'satuan_kerja_kode' => $satker->kode,
                'slug' => (string) Str::uuid(),
                'nama_room' => $rowArray['nama_room'],
                'lokasi' => $rowArray['lokasi'] ?? null,
                'deskripsi' => $rowArray['deskripsi'] ?? null,
                'kapasitas' => $rowArray['kapasitas'] ?? null,
                'status' => true,
            ]);

            $this->importedCount++;
        }
    }
}
