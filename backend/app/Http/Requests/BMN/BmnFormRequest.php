<?php

namespace App\Http\Requests\BMN;

use App\Http\Requests\ApiFormRequest;
use App\Support\Bmn\BmnAkses;

/** Dasar semua request BMN: identitas pengguna, izin, dan pesan validasi berbahasa Indonesia. */
abstract class BmnFormRequest extends ApiFormRequest
{
    private ?BmnAkses $akses = null;

    public function akses(): BmnAkses
    {
        return $this->akses ??= BmnAkses::dari($this);
    }

    /** Izin diperiksa sebelum validasi, sehingga pengguna tanpa hak tidak melihat pesan isian. */
    public function authorize(): bool
    {
        $this->periksaIzin($this->akses());

        return true;
    }

    /** Bawaan: semua pegawai yang punya satker. Request khusus petugas menimpa metode ini. */
    protected function periksaIzin(BmnAkses $akses): void {}

    /**
     * Isi formulir terkirim lewat `encodePayload`, jadi belum melewati middleware pemangkas teks.
     * Spasi di tepi dibuang dan teks kosong menjadi null di sini.
     */
    public function validationData(): array
    {
        $isi = $this->all();
        array_walk_recursive($isi, function (&$nilai) {
            if (is_string($nilai)) {
                $nilai = trim($nilai) === '' ? null : trim($nilai);
            }
        });

        return $isi;
    }

    /** Mengubah "true"/"false" pada query string menjadi boolean. */
    protected function ubahBoolean(string ...$fields): void
    {
        foreach ($fields as $field) {
            if ($this->has($field)) {
                $this->merge([$field => filter_var($this->input($field), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE)]);
            }
        }
    }

    public function messages(): array
    {
        return [
            'required' => ':Attribute wajib diisi.',
            'required_unless' => ':Attribute wajib diisi.',
            'required_if' => ':Attribute wajib diisi.',
            'present' => ':Attribute wajib disertakan.',
            'string' => ':Attribute harus berupa teks.',
            'integer' => ':Attribute harus berupa bilangan bulat.',
            'numeric' => ':Attribute harus berupa angka.',
            'boolean' => ':Attribute tidak valid.',
            'array' => ':Attribute tidak valid.',
            'uuid' => ':Attribute tidak valid.',
            'in' => ':Attribute tidak valid.',
            'date_format' => ':Attribute bukan tanggal yang valid.',
            'before_or_equal' => ':Attribute tidak boleh melewati hari ini.',
            'after_or_equal' => ':Attribute tidak boleh sebelum tanggal awal.',
            'digits' => ':Attribute harus :digits digit angka.',
            'exists' => ':Attribute tidak ditemukan.',
            'distinct' => ':Attribute tidak boleh berulang.',
            'regex' => ':Attribute tidak valid.',
            'min' => ['numeric' => ':Attribute minimal :min.', 'string' => ':Attribute minimal :min karakter.', 'array' => 'Pilih minimal :min :attribute.', 'file' => ':Attribute minimal :min KB.'],
            'max' => ['numeric' => ':Attribute maksimal :max.', 'string' => ':Attribute maksimal :max karakter.', 'array' => ':Attribute maksimal :max sekali proses.', 'file' => ':Attribute maksimal :max KB.'],
        ];
    }

    public function attributes(): array
    {
        return [
            'alasan' => 'alasan',
            'catatan' => 'catatan',
            'nama' => 'nama',
            'satuan_kerja_kode' => 'satuan kerja',
            'ruangan_id' => 'ruangan',
            'per_page' => 'jumlah baris',
            'page' => 'halaman',
            'search' => 'kata kunci',
        ];
    }
}
