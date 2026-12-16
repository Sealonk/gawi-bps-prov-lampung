<?php

namespace App\Http\Requests\Rapat;

use App\Http\Requests\ApiFormRequest;

/**
 * Form Request untuk validasi simpan/ubah Approval Rapat.
 */
class SaveRapatApprovalRequest extends ApiFormRequest
{
    public function rules(): array
    {
        $isUpdate = $this->route('id') !== null || $this->isMethod('put') || $this->isMethod('patch');
        $req = $isUpdate ? 'nullable|' : 'required|';

        return [
            'rapat_booking_id' => $req.'exists:rapat_bookings,id',
            'jenis_approval' => $req.'in:ti,umum',
            'approved_by' => 'nullable|exists:users,id',
            'status' => 'nullable|in:submit,approve,reject,finish',
            'approved_at' => 'nullable|date',
            'catatan' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'rapat_booking_id.required' => 'Booking rapat wajib dipilih.',
            'rapat_booking_id.exists' => 'Booking rapat tidak ditemukan.',
            'jenis_approval.required' => 'Jenis approval wajib dipilih.',
            'jenis_approval.in' => 'Jenis approval harus ti atau umum.',
        ];
    }
}
