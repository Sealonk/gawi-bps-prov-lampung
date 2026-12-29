<?php

namespace App\Http\Requests\BMN;

class SimpanRuanganRequest extends BmnAdminRequest
{
    protected function prepareForValidation(): void
    {
        $this->ubahBoolean('is_gudang', 'aktif');
    }

    public function rules(): array
    {
        return [
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'kode' => 'required|string|max:30',
            'nama' => 'required|string|max:100',
            'lantai' => 'nullable|string|max:20',
            'penanggung_jawab_nama' => 'nullable|string|max:150',
            'penanggung_jawab_nip' => 'nullable|string|max:50',
            'is_gudang' => 'sometimes|required|boolean',
            'aktif' => 'sometimes|required|boolean',
        ];
    }

    public function attributes(): array
    {
        return [
            ...parent::attributes(),
            'kode' => 'kode ruangan',
            'nama' => 'nama ruangan',
            'lantai' => 'lantai',
            'penanggung_jawab_nama' => 'penanggung jawab',
            'penanggung_jawab_nip' => 'NIP penanggung jawab',
            'is_gudang' => 'jenis ruangan',
            'aktif' => 'status ruangan',
        ];
    }
}
