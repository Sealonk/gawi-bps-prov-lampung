<?php

namespace App\Http\Requests\BMN;

class SimpanSkPenghapusanRequest extends BmnAdminRequest
{
    public function rules(): array
    {
        return [
            'nomor_sk' => 'required|string|max:150',
            'tanggal_sk' => 'required|date_format:Y-m-d',
            'dokumen_id' => 'nullable|uuid',
            'barang_ids' => 'required|array|min:1|max:1000',
            'barang_ids.*' => 'integer|distinct',
        ];
    }

    public function messages(): array
    {
        return [...parent::messages(), 'barang_ids.required' => 'Pilih minimal satu barang.'];
    }

    public function attributes(): array
    {
        return [
            ...parent::attributes(),
            'nomor_sk' => 'nomor SK',
            'tanggal_sk' => 'tanggal SK',
            'dokumen_id' => 'dokumen SK',
            'barang_ids' => 'barang',
            'barang_ids.*' => 'barang',
        ];
    }
}
