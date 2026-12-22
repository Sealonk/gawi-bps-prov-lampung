<?php

namespace App\Http\Requests\BMN;

use Illuminate\Foundation\Http\FormRequest;

class StoreBmnBarangRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $stringFields = [
            'kategori',
            'jenis_bmn',
            'satuan_kerja_kode',
            'kode_barang',
            'nup',
            'nama_barang',
            'merk',
            'tipe',
            'kondisi',
            'tanggal_perolehan',
            'nilai_perolehan',
            'status_penggunaan',
            'no_psp',
            'tanggal_psp',
            'nama_pengguna',
            'pegawai_nip_baru',
            'lokasi_ruangan',
            'bast_nomor',
            'bast_tanggal',
            'catatan',
        ];

        $normalized = [];
        foreach ($stringFields as $field) {
            if (! $this->has($field)) {
                continue;
            }
            $value = $this->input($field);
            if (is_string($value)) {
                $trimmed = trim($value);
                $normalized[$field] = $trimmed === '' ? null : $trimmed;
            }
        }

        if (! empty($normalized)) {
            $this->merge($normalized);
        }
    }

    public function rules(): array
    {
        $isUpdate = $this->isMethod('PUT')
            || $this->isMethod('PATCH')
            || $this->route('id') !== null
            || $this->route('barang') !== null;

        $req = $isUpdate ? 'sometimes|required' : 'required';

        return [
            'kategori'          => "{$req}|in:tik,non_tik",
            'jenis_bmn'         => "{$req}|string|max:100",
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'kode_barang'       => "{$req}|string|max:50",
            'nup'               => "{$req}|string|max:20",
            'nama_barang'       => "{$req}|string|max:255",
            'merk'              => 'nullable|string|max:100',
            'tipe'              => 'nullable|string|max:150',
            'kondisi'           => "{$req}|in:Baik,Rusak Ringan,Rusak Berat",
            'tanggal_perolehan' => 'nullable|date',
            'nilai_perolehan'   => 'nullable|numeric|min:0',
            'status_penggunaan' => 'nullable|string|max:100',
            'no_psp'            => 'nullable|string|max:100',
            'tanggal_psp'       => 'nullable|date',
            'nama_pengguna'     => 'nullable|string|max:150',
            'pegawai_nip_baru'  => 'nullable|exists:pegawais,nip_baru',
            'lokasi_ruangan'    => 'nullable|string|max:150',
            'bast_nomor'        => 'nullable|string|max:150',
            'bast_tanggal'      => 'nullable|date',
            'bast_file'         => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
            'foto_barang'       => 'nullable|file|mimes:jpg,jpeg,png|max:5120',
            'catatan'           => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'kategori.required'        => 'Kategori BMN (TIK / Non-TIK) wajib dipilih.',
            'kategori.in'              => 'Kategori BMN harus bernilai tik atau non_tik.',
            'jenis_bmn.required'       => 'Jenis BMN wajib diisi.',
            'satuan_kerja_kode.exists' => 'Satuan kerja yang dipilih tidak ditemukan.',
            'kode_barang.required'     => 'Kode barang BMN wajib diisi.',
            'nup.required'             => 'Nomor Urut Pendaftaran (NUP) wajib diisi.',
            'nama_barang.required'     => 'Nama barang BMN wajib diisi.',
            'kondisi.required'         => 'Kondisi fisik barang wajib dipilih.',
            'kondisi.in'               => 'Kondisi barang harus Baik, Rusak Ringan, atau Rusak Berat.',
            'tanggal_perolehan.date'   => 'Format tanggal perolehan tidak valid.',
            'nilai_perolehan.numeric'  => 'Nilai perolehan harus berupa angka.',
            'nilai_perolehan.min'      => 'Nilai perolehan tidak boleh bernilai negatif.',
            'tanggal_psp.date'         => 'Format tanggal PSP tidak valid.',
            'pegawai_nip_baru.exists'  => 'NIP pegawai pemegang tidak terdaftar di master pegawai.',
            'bast_tanggal.date'        => 'Format tanggal BAST tidak valid.',
            'bast_file.mimes'          => 'Format berkas BAST harus PDF, JPG, JPEG, atau PNG.',
            'bast_file.max'            => 'Ukuran berkas BAST maksimal 10 MB.',
            'foto_barang.mimes'        => 'Format foto barang harus JPG, JPEG, atau PNG.',
            'foto_barang.max'          => 'Ukuran foto barang maksimal 5 MB.',
        ];
    }
}