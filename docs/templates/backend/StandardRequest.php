<?php

namespace App\Http\Requests\Master;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Class StandardStoreRequest
 * 
 * Memisahkan aturan validasi dan pesan kustom dari Controller.
 * Standar baris kode file ini: 40 - 80 baris.
 */
class StandardStoreRequest extends FormRequest
{
    /**
     * Tentukan apakah pengguna diizinkan melakukan request ini.
     * [PENTING] Otorisasi peran dapat diintegrasikan dengan spatie permission di sini.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Aturan validasi yang berlaku untuk request ini.
     */
    public function rules(): array
    {
        $id = $this->route('id'); // ID entitas jika sedang mode update

        return [
            'kode' => 'required|string|max:50|unique:mitras,kode,' . $id,
            'nama' => 'required|string|max:255',
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'status' => 'boolean',
            'keterangan' => 'nullable|string|max:500',
        ];
    }

    /**
     * Pesan kesalahan khusus dalam Bahasa Indonesia yang ramah pengguna.
     */
    public function messages(): array
    {
        return [
            'kode.required' => 'Kode entitas wajib diisi.',
            'kode.unique' => 'Kode entitas sudah digunakan, gunakan kode lain.',
            'nama.required' => 'Nama entitas wajib diisi.',
            'satuan_kerja_kode.exists' => 'Satuan Kerja yang dipilih tidak terdaftar di sistem.',
        ];
    }
}
