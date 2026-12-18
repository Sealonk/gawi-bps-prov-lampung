<?php

namespace App\Http\Requests\BMN;

use Illuminate\Foundation\Http\FormRequest;

class StoreBmnPengajuanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isUpdate = $this->isMethod('PUT') || $this->isMethod('PATCH');
        $req = $isUpdate ? 'sometimes|required' : 'required';

        return [
            'kategori'            => "{$req}|in:tik,non_tik",
            'jenis_pengajuan'     => "{$req}|in:peminjaman,penyerahan,pemeliharaan,pengadaan_baru,penghapusan",
            'bmn_barang_id'       => 'nullable|exists:bmn_barangs,id',
            'daftar_barang_ids'   => 'nullable|array',
            'daftar_barang_ids.*' => 'integer|exists:bmn_barangs,id',
            'satuan_kerja_kode'   => 'nullable|exists:satuan_kerjas,kode',
            'nama_barang'         => "{$req}|string|max:255",
            'jenis_bmn'           => 'nullable|string|max:100',
            'merk_tipe'           => 'nullable|string|max:150',
            'jumlah'              => 'nullable|integer|min:1',
            'pemohon_nama'        => "{$req}|string|max:150",
            'pemohon_nip_baru'    => 'nullable|exists:pegawais,nip_baru',
            'pemohon_email'       => 'nullable|email|max:100',
            'keperluan'           => "{$req}|string",
            'tanggal_mulai'       => 'nullable|date',
            'tanggal_selesai'     => 'nullable|date|after_or_equal:tanggal_mulai',
            'nomor_sk_penghapusan'=> 'nullable|string|max:150',
            'tanggal_penghapusan' => 'nullable|date',
            'pbj_paket_id'        => 'nullable|integer',
            'nomor_kontrak'       => 'nullable|string|max:150',
            'status'              => 'nullable|in:draf,menunggu_persetujuan',
            'file_lampiran'       => 'nullable|file|mimes:pdf,jpg,jpeg,png,doc,docx|max:10240',
        ];
    }

    public function messages(): array
    {
        return [
            'jenis_pengajuan.in'             => 'Jenis pengajuan tidak valid (peminjaman, penyerahan, pemeliharaan, pengadaan_baru, atau penghapusan).',
            'nama_barang.required'           => 'Nama barang pada pengajuan wajib diisi.',
            'pemohon_nama.required'          => 'Nama pemohon / penanggung jawab wajib diisi.',
            'keperluan.required'             => 'Keperluan atau alasan pengajuan wajib diisi.',
            'tanggal_selesai.after_or_equal' => 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.',
            'file_lampiran.max'              => 'Ukuran lampiran pengajuan maksimal 10 MB.',
        ];
    }
}