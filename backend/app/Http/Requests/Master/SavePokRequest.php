<?php

namespace App\Http\Requests\Master;

use App\Http\Requests\ApiFormRequest;

/**
 * Form Request untuk validasi simpan/ubah Master POK.
 */
class SavePokRequest extends ApiFormRequest
{
    public function rules(): array
    {
        return [
            'tahun_anggaran' => 'required|digits:4',
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'kode_program' => 'required|string',
            'nama_program' => 'required|string',
            'kode_kegiatan' => 'required|string',
            'nama_kegiatan' => 'required|string',
            'kode_komponen' => 'required|string',
            'nama_komponen' => 'required|string',
            'kode_output' => 'nullable|string',
            'nama_output' => 'nullable|string',
            'kode_sub_output' => 'nullable|string',
            'nama_sub_output' => 'nullable|string',
            'kode_sub_komponen' => 'nullable|string',
            'nama_sub_komponen' => 'nullable|string',
            'kode_akun' => 'nullable|string',
            'nama_akun' => 'nullable|string',
            'detil' => 'nullable|string',
            'full_code' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'tahun_anggaran.required' => 'Tahun anggaran wajib diisi.',
            'tahun_anggaran.digits' => 'Tahun anggaran harus 4 digit.',
            'satuan_kerja_kode.required' => 'Satuan Kerja wajib dipilih.',
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'kode_program.required' => 'Kode program wajib diisi.',
            'nama_program.required' => 'Nama program wajib diisi.',
            'kode_kegiatan.required' => 'Kode kegiatan wajib diisi.',
            'nama_kegiatan.required' => 'Nama kegiatan wajib diisi.',
            'kode_komponen.required' => 'Kode komponen wajib diisi.',
            'nama_komponen.required' => 'Nama komponen wajib diisi.',
        ];
    }
}
