<?php

namespace App\Http\Requests\Dokumentasi;

use App\Http\Requests\ApiFormRequest;

/**
 * Form Request untuk validasi simpan/ubah dokumen Panduan.
 */
class SavePanduanRequest extends ApiFormRequest
{
    public function rules(): array
    {
        return [
            'kategori' => 'required|in:perjadin,zoom,umum,lainnya,rapat,dokumen',
            'judul' => 'required|string|max:255',
            'konten' => 'nullable|string',
            'file' => 'nullable|file|mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,jpg,jpeg,png|max:10240',
            'is_active' => 'boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'kategori.required' => 'Kategori panduan wajib dipilih.',
            'kategori.in' => 'Kategori panduan tidak valid.',
            'judul.required' => 'Judul panduan wajib diisi.',
            'file.mimes' => 'Format file panduan tidak didukung.',
            'file.max' => 'Ukuran file panduan maksimal 10 MB.',
        ];
    }
}
