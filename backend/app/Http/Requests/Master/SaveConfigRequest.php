<?php

namespace App\Http\Requests\Master;

use App\Http\Requests\ApiFormRequest;

/**
 * Form Request untuk validasi simpan/ubah Master Konfigurasi Sistem.
 */
class SaveConfigRequest extends ApiFormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('key')) {
            $this->merge(['key' => strtoupper((string) $this->input('key', ''))]);
        }
    }

    public function rules(): array
    {
        $isUpdate = $this->route('id') !== null || $this->isMethod('put') || $this->isMethod('patch');
        $req = $isUpdate ? 'sometimes|required|' : 'required|';

        return [
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'key' => $req.'string|max:100|regex:/^[A-Z0-9_]+$/',
            'value' => $isUpdate ? 'sometimes|required' : 'required',
            'description' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'key.required' => 'Key konfigurasi wajib diisi.',
            'key.regex' => 'Key konfigurasi hanya boleh huruf kapital, angka, dan garis bawah.',
            'value.required' => 'Nilai konfigurasi wajib diisi.',
        ];
    }
}
