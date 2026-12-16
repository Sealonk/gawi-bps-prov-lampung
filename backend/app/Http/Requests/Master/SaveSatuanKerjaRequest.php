<?php

namespace App\Http\Requests\Master;

use App\Http\Requests\ApiFormRequest;
use App\Models\SatuanKerja;
use Illuminate\Validation\Rule;

/**
 * Form Request untuk validasi simpan/ubah Master Satuan Kerja.
 */
class SaveSatuanKerjaRequest extends ApiFormRequest
{
    public function rules(): array
    {
        $identifier = (string) ($this->route('id') ?? $this->route('satuan_kerja') ?? '');
        $existing = $identifier !== ''
            ? SatuanKerja::where('id', $identifier)->orWhere('slug', $identifier)->orWhere('kode', $identifier)->first()
            : null;

        return [
            'kode' => [
                'required',
                'string',
                'max:4',
                Rule::unique('satuan_kerjas', 'kode')->ignore($existing?->id),
            ],
            'nama' => 'required|string|max:255',
            'ibukota' => 'nullable|string|max:100',
            'alamat' => 'nullable|string',
            'kode_pos' => 'nullable|string|max:10',
            'telepon' => 'nullable|string|max:20',
            'email' => 'nullable|email',
            'website' => 'nullable|url',
            'kepala_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'status' => 'boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'kode.required' => 'Kode Satuan Kerja wajib diisi.',
            'kode.max' => 'Kode Satuan Kerja maksimal 4 karakter.',
            'kode.unique' => 'Kode Satuan Kerja sudah digunakan, harap gunakan kode lain.',
            'nama.required' => 'Nama Satuan Kerja wajib diisi.',
            'nama.max' => 'Nama Satuan Kerja terlalu panjang (maksimal 255 karakter).',
            'email.email' => 'Format email tidak valid.',
            'website.url' => 'Format website tidak valid (harus diawali http:// atau https://).',
            'kepala_nip_baru.exists' => 'Data Kepala Pegawai tidak ditemukan.',
        ];
    }
}
