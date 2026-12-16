<?php

namespace App\Http\Requests\Rapat;

use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Form Request untuk validasi pembuatan booking rapat baru.
 */
class StoreRapatBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return RapatBookingRules::booking(true);
    }

    public function messages(): array
    {
        return [
            'satuan_kerja_kode.required' => 'Satuan Kerja wajib dipilih.',
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'jenis_rapat.required' => 'Jenis rapat wajib dipilih.',
            'jenis_rapat.in' => 'Jenis rapat harus online, offline, atau hybrid.',
            'nama_kegiatan.required' => 'Nama kegiatan rapat wajib diisi.',
            'tanggal.required' => 'Tanggal mulai rapat wajib diisi.',
            'tanggal_selesai.after_or_equal' => 'Tanggal selesai tidak boleh sebelum tanggal mulai.',
            'waktu_mulai.required' => 'Waktu mulai rapat wajib diisi.',
            'waktu_selesai.required' => 'Waktu selesai rapat wajib diisi.',
            'penanggung_jawab_nip_baru.required' => 'Penanggung jawab rapat wajib dipilih.',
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
