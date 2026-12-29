<?php

namespace App\Http\Requests\BMN;

use App\Support\Bmn\BmnReferensi;
use Illuminate\Validation\Rule;

/** Filter semua daftar BMN. Setiap endpoint hanya memakai filter yang relevan. */
class FilterBmnRequest extends BmnFormRequest
{
    protected function prepareForValidation(): void
    {
        $this->ubahBoolean('arsip', 'hanya_lewat');
    }

    public function rules(): array
    {
        return [
            'search' => 'nullable|string|max:100',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:500',
            'satuan_kerja_kode' => 'nullable|string|max:20',
            'status' => 'nullable|string|in:semua,aktif,nonaktif,belum,diusulkan,draf,selesai',
            'kategori' => 'nullable|in:tik,non_tik',
            'kondisi' => ['nullable', Rule::in(BmnReferensi::KONDISI)],
            'tipe' => 'nullable|string|max:100',
            'arsip' => 'nullable|boolean',
            'hanya_lewat' => 'nullable|boolean',
            'jenis' => ['nullable', Rule::in(BmnReferensi::JENIS)],
            'posisi' => ['nullable', Rule::in(['semua', ...BmnReferensi::POSISI])],
            'kelompok' => 'nullable|string|in:orang,ruangan,semua,draf,proses,dipinjam,selesai,ditolak',
            'kunci' => 'nullable|string|max:200',
        ];
    }
}
