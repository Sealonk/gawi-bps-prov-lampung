<?php

namespace App\Http\Requests\BMN;

/** Pemeriksaan NUP: usulan nomor berikutnya, atau daftar `kode.nup` dari pratinjau import. */
class CekNupRequest extends BmnAdminRequest
{
    public function rules(): array
    {
        $satker = ['satuan_kerja_kode' => 'nullable|string|max:20'];

        return $this->isMethod('GET')
            ? [...$satker, 'kode_barang' => 'required|digits:10']
            : [...$satker, 'kunci' => 'present|array|max:'.config('bmn.maks_baris_import'), 'kunci.*' => 'string|max:40'];
    }

    public function attributes(): array
    {
        return [...parent::attributes(), 'kode_barang' => 'kode barang', 'kunci' => 'daftar NUP', 'kunci.*' => 'NUP'];
    }
}
