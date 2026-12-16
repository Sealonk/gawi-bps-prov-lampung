<?php

namespace App\Http\Requests\Master;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Form Request: PegawaiStoreRequest
 * 
 * Memvalidasi input saat pembuatan data pegawai baru.
 */
class PegawaiStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'tim_kerja_id' => 'nullable|exists:tim_kerjas,id',
            'tim_kerja_kode' => 'nullable|exists:tim_kerjas,kode',
            'nama' => 'required|string|max:255',
            'nama_gelar' => 'nullable|string',
            'jenis_kelamin' => 'required|in:L,P',
            'nip_baru' => 'nullable|string|max:50|unique:pegawais,nip_baru',
            'nip_lama' => 'nullable|string|max:50',
            'email_bps' => 'required|email|max:255|unique:pegawais,email_bps',
            'email_personal' => 'nullable|email|max:255',
            'nomor_hp' => 'nullable|string|max:20',
            'jabatan' => 'nullable|string|max:255',
            'golongan' => 'nullable|string|max:50',
            'pangkat' => 'nullable|string|max:100',
            'status' => 'boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'satuan_kerja_kode.required' => 'Satuan Kerja wajib dipilih.',
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'nama.required' => 'Nama Pegawai wajib diisi.',
            'jenis_kelamin.required' => 'Jenis Kelamin wajib dipilih.',
            'nip_baru.unique' => 'NIP Baru sudah digunakan.',
            'email_bps.required' => 'Email BPS wajib diisi.',
            'email_bps.unique' => 'Email BPS sudah digunakan.',
            'email_bps.email' => 'Format Email BPS tidak valid.',
        ];
    }
}
