<?php

namespace App\Http\Requests\BMN;

use App\Support\Bmn\BmnReferensi;
use Illuminate\Validation\Rule;

/** Pembaruan kondisi banyak barang dari file Excel SAKTI. */
class UpdateKondisiRequest extends BmnAdminRequest
{
    public function rules(): array
    {
        return [
            'perubahan' => 'required|array|min:1|max:'.config('bmn.maks_baris_import'),
            'perubahan.*.id' => 'required|integer|distinct',
            'perubahan.*.kondisi' => ['required', Rule::in(BmnReferensi::KONDISI)],
        ];
    }

    public function attributes(): array
    {
        return [...parent::attributes(), 'perubahan' => 'perubahan', 'perubahan.*.id' => 'barang', 'perubahan.*.kondisi' => 'kondisi'];
    }
}
