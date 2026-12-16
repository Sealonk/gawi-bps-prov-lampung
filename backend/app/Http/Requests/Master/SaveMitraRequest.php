<?php

namespace App\Http\Requests\Master;

use App\Http\Requests\ApiFormRequest;

/**
 * Form Request untuk validasi simpan/ubah Master Mitra.
 */
class SaveMitraRequest extends ApiFormRequest
{
    public function rules(): array
    {
        return [
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'nama' => 'required|string|max:255',
            'nik_nip' => 'nullable|string|max:50',
            'jabatan' => 'nullable|string|max:255',
            'status' => 'boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'satuan_kerja_kode.required' => 'Satuan Kerja wajib dipilih.',
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'nama.required' => 'Nama Mitra wajib diisi.',
            'nik_nip.max' => 'NIK/NIP maksimal 50 karakter.',
        ];
    }
}
