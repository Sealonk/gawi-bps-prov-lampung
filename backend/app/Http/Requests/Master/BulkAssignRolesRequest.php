<?php

namespace App\Http\Requests\Master;

use App\Http\Requests\ApiFormRequest;

/**
 * Validasi permintaan penambahan / perubahan role massal pada Master Pengguna.
 */
class BulkAssignRolesRequest extends ApiFormRequest
{
    public function rules(): array
    {
        return [
            'user_ids' => ['nullable', 'array'],
            'user_ids.*' => ['integer', 'exists:users,id'],
            'select_all_filtered' => ['nullable', 'boolean'],
            'satuan_kerja_kode' => ['nullable', 'string', 'max:20'],
            'search' => ['nullable', 'string', 'max:150'],
            'roles' => ['required', 'array', 'min:1'],
            'roles.*' => ['string', 'exists:roles,name'],
            'mode' => ['required', 'in:add,replace,remove'],
        ];
    }

    public function messages(): array
    {
        return [
            'roles.required' => 'Pilih minimal satu role yang akan diterapkan.',
            'roles.min' => 'Pilih minimal satu role yang akan diterapkan.',
            'roles.*.exists' => 'Salah satu role yang dipilih tidak ditemukan.',
            'mode.required' => 'Mode aksi role wajib dipilih.',
            'mode.in' => 'Mode aksi role tidak valid (pilih tambah, ganti, atau cabut).',
        ];
    }
}
