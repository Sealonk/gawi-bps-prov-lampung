<?php

namespace App\Http\Requests\Master;

use App\Http\Requests\ApiFormRequest;
use App\Models\TimKerja;
use Illuminate\Validation\Rule;

/**
 * Form Request untuk validasi simpan/ubah Master Tim Kerja.
 */
class SaveTimKerjaRequest extends ApiFormRequest
{
    public function rules(): array
    {
        $isUpdate = $this->route('id') !== null || $this->isMethod('put') || $this->isMethod('patch');
        $identifier = (string) ($this->route('id') ?? '');
        $existing = $isUpdate && $identifier !== ''
            ? TimKerja::where('id', $identifier)->orWhere('slug', $identifier)->first()
            : null;

        return [
            'tahun' => 'required|integer|digits:4',
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'kode' => $isUpdate
                ? ['sometimes', 'string', 'max:50', Rule::unique('tim_kerjas', 'kode')->ignore($existing?->id)]
                : 'required|string|max:50|unique:tim_kerjas,kode',
            'ketua_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'nama' => 'required|string|max:255',
            'akronim' => 'nullable|string|max:100',
            'status' => 'boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'tahun.required' => 'Tahun wajib diisi.',
            'tahun.digits' => 'Format tahun harus 4 digit angka.',
            'satuan_kerja_kode.required' => 'Satuan Kerja wajib dipilih.',
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'kode.required' => 'Kode Tim Kerja wajib diisi.',
            'kode.unique' => 'Kode Tim Kerja sudah digunakan, harap gunakan kode lain.',
            'nama.required' => 'Nama Tim Kerja wajib diisi.',
            'ketua_nip_baru.exists' => 'Data Ketua Tim tidak valid.',
        ];
    }
}
