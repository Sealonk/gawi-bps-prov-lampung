<?php

namespace App\Http\Requests\BMN;

class LaporPerpindahanRequest extends BmnFormRequest
{
    public function rules(): array
    {
        return [
            'ruangan_id' => 'required|integer',
            'catatan' => 'nullable|string|max:1000',
            'metode' => 'nullable|in:manual,qr_scan',
        ];
    }

    public function attributes(): array
    {
        return [...parent::attributes(), 'ruangan_id' => 'ruangan tujuan', 'metode' => 'metode pencatatan'];
    }
}
