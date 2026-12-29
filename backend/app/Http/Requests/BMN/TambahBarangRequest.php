<?php

namespace App\Http\Requests\BMN;

/** Penambahan barang: satuan, bulk, import Excel, dan dari usulan pengadaan. */
class TambahBarangRequest extends BmnAdminRequest
{
    public function rules(): array
    {
        return [
            'metode' => 'nullable|in:manual,import',
            'pengajuan_id' => 'nullable|integer',
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'barangs' => 'required|array|min:1|max:'.config('bmn.maks_baris_import'),
            ...SimpanBarangRequest::aturan('barangs.*.'),
            'barangs.*.kode_barang' => 'required|digits:10',
            'barangs.*.nup' => 'required|integer|min:1|max:999999999',
            'barangs.*.kondisi' => ['nullable', ...array_slice(SimpanBarangRequest::aturan()['kondisi'], 1)],
            'barangs.*.lokasi_ruangan' => 'nullable|string|max:150',
            'barangs.*.pegawai_nip_baru' => 'nullable|string|max:50',
        ];
    }

    public function attributes(): array
    {
        return [...parent::attributes(), 'barangs' => 'barang', ...SimpanBarangRequest::label('barangs.*.')];
    }
}
