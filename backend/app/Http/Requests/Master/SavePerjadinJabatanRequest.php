<?php

namespace App\Http\Requests\Master;

use App\Http\Requests\ApiFormRequest;

/**
 * Form Request untuk validasi simpan/ubah Master Jabatan Perjadin.
 */
class SavePerjadinJabatanRequest extends ApiFormRequest
{
    public function rules(): array
    {
        $isUpdate = $this->route('id') !== null || $this->isMethod('put') || $this->isMethod('patch');
        $req = $isUpdate ? 'sometimes|required|' : 'required|';

        return [
            'satuan_kerja_kode' => $req.'exists:satuan_kerjas,kode',
            'tahun' => $req.'integer|min:2000|max:2099',
            'nip_kpa' => 'nullable|exists:pegawais,nip_baru',
            'nip_ppk' => 'nullable|exists:pegawais,nip_baru',
            'nip_ppk_ppis' => 'nullable|exists:pegawais,nip_baru',
            'nip_ppk_dukman' => 'nullable|exists:pegawais,nip_baru',
            'nip_bendahara_pengeluaran' => 'nullable|exists:pegawais,nip_baru',
            'catatan' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'satuan_kerja_kode.required' => 'Satuan Kerja wajib dipilih.',
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'tahun.required' => 'Tahun wajib diisi.',
            'nip_kpa.exists' => 'Data KPA tidak ditemukan.',
            'nip_ppk_ppis.exists' => 'Data PPK PPIS tidak ditemukan.',
            'nip_ppk_dukman.exists' => 'Data PPK Dukman tidak ditemukan.',
            'nip_bendahara_pengeluaran.exists' => 'Data Bendahara Pengeluaran tidak ditemukan.',
        ];
    }
}
