<?php

namespace App\Http\Requests\Master;

use App\Http\Requests\ApiFormRequest;

/**
 * Form Request untuk validasi simpan/ubah Master Akun Zoom.
 */
class SaveZoomAccountRequest extends ApiFormRequest
{
    public function rules(): array
    {
        return [
            'satuan_kerja_kode' => 'required',
            'nama_akun' => 'required|string|max:100',
            'email_akun' => 'nullable|email|max:100',
            'deskripsi' => 'nullable|string',
            'kapasitas' => 'required|integer|min:1',
            'jumlah_lisensi' => 'required|integer|min:1',
            'status' => 'boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'satuan_kerja_kode.required' => 'Satuan Kerja wajib dipilih.',
            'nama_akun.required' => 'Nama akun Zoom wajib diisi.',
            'email_akun.email' => 'Format email akun Zoom tidak valid.',
            'kapasitas.required' => 'Kapasitas peserta wajib diisi.',
            'jumlah_lisensi.required' => 'Jumlah lisensi wajib diisi.',
        ];
    }
}
