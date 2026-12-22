<?php

namespace App\Http\Requests\BMN;

use Illuminate\Foundation\Http\FormRequest;

class StoreBmnPengajuanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $scalarFields = [
            'kategori',
            'jenis_pengajuan',
            'bmn_barang_id',
            'satuan_kerja_kode',
            'nama_barang',
            'jenis_bmn',
            'merk_tipe',
            'jumlah',
            'pemohon_nama',
            'pemohon_nip_baru',
            'pemohon_email',
            'keperluan',
            'tanggal_mulai',
            'tanggal_selesai',
            'nomor_sk_penghapusan',
            'tanggal_penghapusan',
            'pbj_paket_id',
            'nomor_kontrak',
            'status',
        ];

        $normalized = [];
        foreach ($scalarFields as $field) {
            if (! $this->has($field)) {
                continue;
            }
            $value = $this->input($field);
            if (is_string($value)) {
                $trimmed = trim($value);
                $normalized[$field] = $trimmed === '' ? null : $trimmed;
            }
        }

        if ($this->has('daftar_barang_ids')) {
            $rawIds = $this->input('daftar_barang_ids');

            if (is_string($rawIds)) {
                $trimmed = trim($rawIds);
                if ($trimmed === '') {
                    $normalized['daftar_barang_ids'] = null;
                } else {
                    $decoded = json_decode($trimmed, true);
                    if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                        $rawIds = $decoded;
                    } else {
                        $rawIds = array_map('trim', explode(',', $trimmed));
                    }
                }
            }

            if (is_array($rawIds)) {
                $cleaned = [];
                foreach ($rawIds as $val) {
                    if ($val === '' || $val === null) {
                        continue;
                    }
                    $cleaned[] = is_numeric($val) ? (int) $val : $val;
                }
                $normalized['daftar_barang_ids'] = empty($cleaned)
                    ? null
                    : array_values(array_unique($cleaned, SORT_REGULAR));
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
            || $this->route('pengajuan') !== null;

        $req = $isUpdate ? 'sometimes|required' : 'required';

        return [
            'kategori'             => "{$req}|in:tik,non_tik",
            'jenis_pengajuan'      => "{$req}|in:peminjaman,penyerahan,pemeliharaan,pengadaan_baru,penghapusan",
            'bmn_barang_id'        => 'nullable|integer|exists:bmn_barangs,id',
            'daftar_barang_ids'    => 'nullable|array',
            'daftar_barang_ids.*'  => 'integer|distinct|exists:bmn_barangs,id',
            'satuan_kerja_kode'    => 'nullable|exists:satuan_kerjas,kode',
            'nama_barang'          => "{$req}|string|max:255",
            'jenis_bmn'            => 'nullable|string|max:100',
            'merk_tipe'            => 'nullable|string|max:150',
            'jumlah'               => 'nullable|integer|min:1',
            'pemohon_nama'         => "{$req}|string|max:150",
            'pemohon_nip_baru'     => 'nullable|exists:pegawais,nip_baru',
            'pemohon_email'        => 'nullable|email|max:100',
            'keperluan'            => "{$req}|string",
            'tanggal_mulai'        => 'nullable|date',
            'tanggal_selesai'      => $this->filled('tanggal_mulai')
                ? 'nullable|date|after_or_equal:tanggal_mulai'
                : 'nullable|date',
            'nomor_sk_penghapusan' => 'nullable|string|max:150',
            'tanggal_penghapusan'  => 'nullable|date',
            'pbj_paket_id'         => 'nullable|integer',
            'nomor_kontrak'        => 'nullable|string|max:150',
            'status'               => 'nullable|in:draf,menunggu_persetujuan',
            'file_lampiran'        => 'nullable|file|mimes:pdf,jpg,jpeg,png,doc,docx|max:10240',
        ];
    }

    public function messages(): array
    {
        return [
            'kategori.required'              => 'Kategori BMN (TIK / Non-TIK) wajib dipilih.',
            'kategori.in'                    => 'Kategori BMN harus bernilai tik atau non_tik.',
            'jenis_pengajuan.required'       => 'Jenis pengajuan wajib dipilih.',
            'jenis_pengajuan.in'             => 'Jenis pengajuan tidak valid (peminjaman, penyerahan, pemeliharaan, pengadaan_baru, atau penghapusan).',
            'bmn_barang_id.exists'           => 'Aset BMN yang dipilih tidak ditemukan.',
            'daftar_barang_ids.array'        => 'Daftar aset BMN tidak valid.',
            'daftar_barang_ids.*.integer'    => 'ID aset pada daftar pengajuan harus berupa angka.',
            'daftar_barang_ids.*.distinct'   => 'Terdapat duplikasi aset pada daftar pengajuan.',
            'daftar_barang_ids.*.exists'     => 'Salah satu aset BMN pada daftar pengajuan tidak ditemukan.',
            'satuan_kerja_kode.exists'       => 'Satuan kerja yang dipilih tidak ditemukan.',
            'nama_barang.required'           => 'Nama barang pada pengajuan wajib diisi.',
            'jumlah.integer'                 => 'Jumlah barang harus berupa angka bulat.',
            'jumlah.min'                     => 'Jumlah barang minimal 1 unit.',
            'pemohon_nama.required'          => 'Nama pemohon / penanggung jawab wajib diisi.',
            'pemohon_nip_baru.exists'        => 'NIP pemohon tidak terdaftar di master pegawai.',
            'pemohon_email.email'            => 'Format email pemohon tidak valid.',
            'keperluan.required'             => 'Keperluan atau alasan pengajuan wajib diisi.',
            'tanggal_mulai.date'             => 'Format tanggal mulai tidak valid.',
            'tanggal_selesai.date'           => 'Format tanggal selesai tidak valid.',
            'tanggal_selesai.after_or_equal' => 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.',
            'tanggal_penghapusan.date'       => 'Format tanggal penghapusan tidak valid.',
            'status.in'                      => 'Status pengajuan awal hanya boleh draf atau menunggu_persetujuan.',
            'file_lampiran.mimes'            => 'Format lampiran harus PDF, JPG, JPEG, PNG, DOC, atau DOCX.',
            'file_lampiran.max'              => 'Ukuran lampiran pengajuan maksimal 10 MB.',
        ];
    }
}