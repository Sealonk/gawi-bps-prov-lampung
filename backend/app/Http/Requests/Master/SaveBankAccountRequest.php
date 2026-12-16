<?php

namespace App\Http\Requests\Master;

use App\Http\Requests\ApiFormRequest;

/**
 * Form Request untuk validasi simpan/ubah Master Akun Bank.
 */
class SaveBankAccountRequest extends ApiFormRequest
{
    public function rules(): array
    {
        return [
            'satuan_kerja_kode' => 'required|string|exists:satuan_kerjas,kode',
            'tipe_pemilik' => 'required|in:Pegawai,Mitra,Stakeholder',
            'nik_nip' => 'required_unless:tipe_pemilik,Stakeholder|nullable|string|max:50',
            'stakeholder_id' => 'required_if:tipe_pemilik,Stakeholder|nullable|integer|exists:stakeholders,id',
            'no_rekening' => 'required|string|max:100',
            'nama_rekening' => 'required|string|max:150',
            'nama_bank' => 'required|string|max:150',
            'status' => 'boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'satuan_kerja_kode.required' => 'Satuan Kerja wajib dipilih.',
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'tipe_pemilik.required' => 'Tipe pemilik wajib dipilih.',
            'tipe_pemilik.in' => 'Tipe pemilik harus Pegawai, Mitra, atau Stakeholder.',
            'nik_nip.required_unless' => 'NIP/NIK wajib diisi.',
            'stakeholder_id.required_if' => 'Stakeholder wajib dipilih.',
            'stakeholder_id.exists' => 'Stakeholder yang dipilih tidak ditemukan.',
            'no_rekening.required' => 'Nomor rekening wajib diisi.',
            'nama_rekening.required' => 'Nama rekening wajib diisi.',
            'nama_bank.required' => 'Nama bank wajib diisi.',
        ];
    }
}
