<?php

namespace App\Http\Requests\BMN;

class SimpanPdfSnapshotRequest extends BmnAdminRequest
{
    public function rules(): array
    {
        return ['pdf_id' => 'nullable|uuid'];
    }

    public function attributes(): array
    {
        return [...parent::attributes(), 'pdf_id' => 'PDF bertanda tangan'];
    }
}
