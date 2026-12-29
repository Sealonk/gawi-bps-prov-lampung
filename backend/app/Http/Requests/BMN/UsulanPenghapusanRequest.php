<?php

namespace App\Http\Requests\BMN;

/** Barang yang ditandai Diusulkan atau dibatalkan usulannya. */
class UsulanPenghapusanRequest extends BmnAdminRequest
{
    public function rules(): array
    {
        return ['ids' => 'required|array|min:1|max:1000', 'ids.*' => 'integer'];
    }

    public function messages(): array
    {
        return [...parent::messages(), 'ids.required' => 'Pilih minimal satu barang.'];
    }

    public function attributes(): array
    {
        return [...parent::attributes(), 'ids' => 'barang', 'ids.*' => 'barang'];
    }
}
