<?php

namespace App\Http\Requests\Aktivitas;

use App\Http\Requests\ApiFormRequest;
use App\Models\AktivitasKegiatan;

/**
 * Validasi penyimpanan kegiatan manual aktivitas pegawai.
 */
class StoreAktivitasKegiatanRequest extends ApiFormRequest
{
    public function rules(): array
    {
        return [
            'nip_baru' => ['required', 'exists:pegawais,nip_baru'],
            'jenis' => ['required', 'in:'.implode(',', AktivitasKegiatan::JENIS)],
            'judul' => ['required', 'string', 'max:200'],
            'tanggal_mulai' => ['required', 'date'],
            'tanggal_selesai' => ['required', 'date', 'after_or_equal:tanggal_mulai'],
            'waktu_mulai' => ['nullable', 'date_format:H:i'],
            'waktu_selesai' => ['nullable', 'date_format:H:i'],
            'lokasi' => ['nullable', 'string', 'max:200'],
            'keterangan' => ['nullable', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'nip_baru.required' => 'Pegawai wajib dipilih.',
            'nip_baru.exists' => 'Data pegawai tidak ditemukan.',
            'jenis.required' => 'Jenis kegiatan wajib dipilih.',
            'jenis.in' => 'Jenis kegiatan tidak valid.',
            'judul.required' => 'Judul kegiatan wajib diisi.',
            'judul.max' => 'Judul kegiatan maksimal 200 karakter.',
            'tanggal_mulai.required' => 'Tanggal mulai wajib diisi.',
            'tanggal_mulai.date' => 'Format tanggal mulai tidak valid.',
            'tanggal_selesai.required' => 'Tanggal selesai wajib diisi.',
            'tanggal_selesai.date' => 'Format tanggal selesai tidak valid.',
            'tanggal_selesai.after_or_equal' => 'Tanggal selesai harus sama atau setelah tanggal mulai.',
            'waktu_mulai.date_format' => 'Format jam mulai harus HH:MM.',
            'waktu_selesai.date_format' => 'Format jam selesai harus HH:MM.',
            'lokasi.max' => 'Lokasi maksimal 200 karakter.',
        ];
    }
}
