<?php

namespace App\Http\Requests\Master;

use App\Models\Pegawai;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Form Request: PegawaiUpdateRequest
 * 
 * Memvalidasi input saat memperbarui data pegawai.
 */
class PegawaiUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $id = $this->route('pegawai') ?? $this->route('id');
        $pegawaiId = is_numeric($id) ? $id : Pegawai::where('slug', $id)->value('id');

        return [
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'tim_kerja_id' => 'nullable|exists:tim_kerjas,id',
            'tim_kerja_kode' => 'nullable|exists:tim_kerjas,kode',
            'nama' => 'required|string|max:255',
            'nama_gelar' => 'nullable|string',
            'jenis_kelamin' => 'required|in:L,P',
            'nip_baru' => 'nullable|string|max:50|unique:pegawais,nip_baru,' . $pegawaiId,
            'nip_lama' => 'nullable|string|max:50',
            'email_bps' => 'required|email|max:255|unique:pegawais,email_bps,' . $pegawaiId,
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
            'email_bps.required' => 'Email BPS wajib diisi.',
            'email_bps.unique' => 'Email BPS sudah digunakan pegawai lain.',
        ];
    }
}
