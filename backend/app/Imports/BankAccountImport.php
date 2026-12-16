<?php

namespace App\Imports;

use App\Models\BankAccount;
use App\Models\Mitra;
use App\Models\Pegawai;
use App\Models\Stakeholder;
use Illuminate\Support\Facades\Validator;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class BankAccountImport implements ToModel, WithHeadingRow
{
    public $errors = [];
    public $importedCount = 0;

    public function model(array $row)
    {
        $row = $this->normalizeRow($row);

        $validator = Validator::make($row, [
            'nip_baru' => 'required_without:nik_nip|nullable|string|max:50',
            'nik_nip' => 'required|string|max:50',
            'tipe_pemilik' => 'nullable|in:Pegawai,Mitra,Stakeholder',
            'satuan_kerja_kode' => 'nullable|string|max:50',
            'no_rekening' => 'required|string|max:100',
            'nama_rekening' => 'required|string|max:150',
            'nama_bank' => 'required|string|max:150',
            'status' => 'nullable|boolean',
        ]);

        if ($validator->fails()) {
            $this->errors[] = [
                'row' => $this->importedCount + 2,
                'message' => $validator->errors()->first(),
            ];

            return null;
        }

        $nikNip = trim($row['nik_nip'] ?? $row['nip_baru'] ?? '');
        $tipePemilik = $row['tipe_pemilik'] ?? 'Pegawai';

        if (empty($nikNip)) {
            $this->errors[] = [
                'row' => $this->importedCount + 2,
                'message' => 'NIP/NIK wajib diisi.',
            ];

            return null;
        }

        $stakeholderId = null;

        if ($tipePemilik === 'Pegawai') {
            $pegawai = Pegawai::where('nip_baru', $nikNip)->first();
            if (! $pegawai) {
                $this->errors[] = [
                    'row' => $this->importedCount + 2,
                    'message' => "Pegawai dengan NIP/NIK $nikNip tidak ditemukan.",
                ];

                return null;
            }
        } elseif ($tipePemilik === 'Stakeholder') {
            $stakeholder = Stakeholder::where('nip', $nikNip)->orWhere('nama', $nikNip)->first();
            if (! $stakeholder) {
                $this->errors[] = [
                    'row' => $this->importedCount + 2,
                    'message' => "Stakeholder dengan NIP/Nama $nikNip tidak ditemukan.",
                ];

                return null;
            }
            $stakeholderId = $stakeholder->id;
            $nikNip = $stakeholder->nip ?: null;
        } else {
            $mitra = Mitra::where('nik_nip', $nikNip)->first();
            if (! $mitra) {
                $this->errors[] = [
                    'row' => $this->importedCount + 2,
                    'message' => "Mitra dengan NIP/NIK $nikNip tidak ditemukan.",
                ];

                return null;
            }
        }

        $exists = $tipePemilik === 'Stakeholder'
            ? BankAccount::where('stakeholder_id', $stakeholderId)->where('tipe_pemilik', 'Stakeholder')->exists()
            : BankAccount::where('nik_nip', $nikNip)->where('tipe_pemilik', $tipePemilik)->exists();
        if ($exists) {
            $this->errors[] = [
                'row' => $this->importedCount + 2,
                'message' => "Data rekening untuk $tipePemilik tersebut sudah ada.",
            ];

            return null;
        }

        $this->importedCount++;

        return new BankAccount([
            'slug' => \Illuminate\Support\Str::uuid(),
            'nip_baru' => $tipePemilik === 'Pegawai' ? $nikNip : null,
            'nik_nip' => $nikNip,
            'stakeholder_id' => $stakeholderId,
            'tipe_pemilik' => $tipePemilik,
            'satuan_kerja_kode' => $row['satuan_kerja_kode'] ?? null,
            'no_rekening' => $row['no_rekening'] ?? '',
            'nama_rekening' => $row['nama_rekening'] ?? '',
            'nama_bank' => $row['nama_bank'] ?? '',
            'status' => isset($row['status']) ? (bool) $row['status'] : true,
        ]);
    }

    private function normalizeRow(array $row): array
    {
        $mapping = [
            'nip baru' => 'nip_baru',
            'nip' => 'nip_baru',
            'nip_baru' => 'nip_baru',
            'nik_nip' => 'nik_nip',
            'nik / nip' => 'nik_nip',
            'nik nip' => 'nik_nip',
            'nik/nip' => 'nik_nip',
            'tipe' => 'tipe_pemilik',
            'tipe_pemilik' => 'tipe_pemilik',
            'satuan_kerja' => 'satuan_kerja_kode',
            'satuan_kerja_kode' => 'satuan_kerja_kode',
            'satuan kerja' => 'satuan_kerja_kode',
            'satuan kerja kode' => 'satuan_kerja_kode',
            'no_rekening' => 'no_rekening',
            'no rekening' => 'no_rekening',
            'norekening' => 'no_rekening',
            'nama_rekening' => 'nama_rekening',
            'nama rekening' => 'nama_rekening',
            'namarekening' => 'nama_rekening',
            'nama_bank' => 'nama_bank',
            'nama bank' => 'nama_bank',
            'namabank' => 'nama_bank',
            'bank' => 'nama_bank',
            'status' => 'status',
        ];

        $normalized = [];
        foreach ($row as $key => $value) {
            $normalizedKey = $mapping[strtolower($key)] ?? $key;
            $normalized[$normalizedKey] = $value;
        }

        return $normalized;
    }
}
