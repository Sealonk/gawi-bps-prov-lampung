<?php

namespace App\Http\Requests\BMN;

class TolakPerpindahanRequest extends BmnAdminRequest
{
    public function rules(): array
    {
        return ['alasan' => 'required|string|max:1000'];
    }

    public function attributes(): array
    {
        return [...parent::attributes(), 'alasan' => 'alasan penolakan'];
    }
}
