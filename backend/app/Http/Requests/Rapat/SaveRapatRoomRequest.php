<?php

namespace App\Http\Requests\Rapat;

use App\Http\Requests\ApiFormRequest;

/**
 * Form Request untuk validasi simpan/ubah Master Ruang Rapat.
 */
class SaveRapatRoomRequest extends ApiFormRequest
{
    public function rules(): array
    {
        $isUpdate = $this->route('id') !== null || $this->isMethod('put') || $this->isMethod('patch');
        $req = $isUpdate ? 'nullable|' : 'required|';

        return [
            'satuan_kerja_kode' => $req.'exists:satuan_kerjas,kode',
            'nama_room' => $req.'string|max:100',
            'lokasi' => 'nullable|string|max:150',
            'deskripsi' => 'nullable|string',
            'kapasitas' => 'nullable|integer',
            'status' => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'satuan_kerja_kode.required' => 'Satuan Kerja wajib dipilih.',
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'nama_room.required' => 'Nama ruang rapat wajib diisi.',
        ];
    }
}
