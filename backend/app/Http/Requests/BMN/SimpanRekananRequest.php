<?php

namespace App\Http\Requests\BMN;

class SimpanRekananRequest extends BmnAdminRequest
{
    protected function prepareForValidation(): void
    {
        $this->ubahBoolean('aktif');
    }

    public function rules(): array
    {
        return [
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'nama' => 'required|string|max:150',
            'bidang' => 'nullable|string|max:150',
            'kontak' => 'nullable|string|max:100',
            'telepon' => 'nullable|string|max:30',
            'alamat' => 'nullable|string|max:500',
            'aktif' => 'sometimes|required|boolean',
        ];
    }

    public function attributes(): array
    {
        return [
            ...parent::attributes(),
            'nama' => 'nama rekanan',
            'bidang' => 'bidang layanan',
            'kontak' => 'nama kontak',
            'telepon' => 'nomor telepon',
            'alamat' => 'alamat',
            'aktif' => 'status rekanan',
        ];
    }
}
