<?php

namespace App\Http\Requests\Master;

use App\Http\Requests\ApiFormRequest;

/**
 * Form Request untuk validasi simpan/ubah Master Informasi/Berita.
 */
class SaveInformasiRequest extends ApiFormRequest
{
    public function rules(): array
    {
        $isUpdate = $this->route('id') !== null || $this->isMethod('put') || $this->isMethod('patch');
        $req = $isUpdate ? 'sometimes|required|' : 'required|';

        return [
            'judul' => $req.'string|max:255',
            'kategori' => 'nullable|string|max:100',
            'isi_berita' => $req.'string',
            'cloud_tags' => 'nullable|array',
            'cloud_tags.*' => 'string|max:100',
            'pembuat_berita' => 'nullable|string|max:255',
            'is_tampil' => 'boolean',
            'status' => $isUpdate
                ? 'in:draft,pending,approved,published,rejected,archived'
                : 'in:draft,pending,approved,published,archived',
            'tampil_dari' => 'nullable|date',
            'tampil_sampai' => 'nullable|date|after_or_equal:tampil_dari',
        ];
    }

    public function messages(): array
    {
        return [
            'judul.required' => 'Judul informasi wajib diisi.',
            'isi_berita.required' => 'Isi berita wajib diisi.',
            'tampil_sampai.after_or_equal' => 'Tanggal selesai tampil tidak boleh sebelum tanggal mulai.',
        ];
    }
}
