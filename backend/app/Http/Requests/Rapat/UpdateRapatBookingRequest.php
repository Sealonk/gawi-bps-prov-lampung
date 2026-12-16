<?php

namespace App\Http\Requests\Rapat;

use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Form Request untuk validasi pembaruan booking rapat.
 */
class UpdateRapatBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return RapatBookingRules::booking(false);
    }

    public function messages(): array
    {
        return [
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'jenis_rapat.in' => 'Jenis rapat harus online, offline, atau hybrid.',
            'tanggal_selesai.after_or_equal' => 'Tanggal selesai tidak boleh sebelum tanggal mulai.',
            'penanggung_jawab_nip_baru.exists' => 'Data penanggung jawab tidak ditemukan.',
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(response()->json([
            'status' => 'error',
            'message' => 'Validasi gagal',
            'errors' => $validator->errors(),
        ], 422));
    }
}
