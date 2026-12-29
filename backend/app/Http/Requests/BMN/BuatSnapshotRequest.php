<?php

namespace App\Http\Requests\BMN;

use App\Support\Bmn\BmnPeriode;

class BuatSnapshotRequest extends BmnAdminRequest
{
    public function rules(): array
    {
        return ['periode' => ['required', 'string', 'regex:'.BmnPeriode::POLA]];
    }

    public function messages(): array
    {
        return [...parent::messages(), 'periode.required' => 'Periode wajib dipilih.', 'periode.regex' => 'Periode wajib dipilih.'];
    }
}
