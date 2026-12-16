<?php

namespace App\Http\Requests\PerjalananDinas;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Form Request untuk validasi pembuatan Surat Tugas Perjalanan Dinas baru.
 */
class StoreSuratTugasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'no_surat' => 'required|string|max:100|unique:perjadin_surat_tugas,no_surat',
            'tgl_surat' => 'required|date',
            'judul' => 'required|string',
            'tujuan_kegiatan' => 'required|string',
            'output_kegiatan' => 'nullable|string',
            'lokasi_tujuan' => 'required|string',
            'tgl_berangkat' => 'required|date',
            'tgl_pulang' => 'required|date|after_or_equal:tgl_berangkat',
            'file_surat_tugas' => 'nullable|file|mimes:pdf|max:2048',
            'sumber_anggaran' => 'nullable|string|max:100',
            'kode_anggaran' => 'nullable|string|max:100',
            'menimbang' => 'nullable|string',
            'mengingat' => 'nullable',
            'pelaksana' => 'nullable',
            'permohonan_id' => 'nullable|string',
            'status' => 'boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'satuan_kerja_kode.required' => 'Satuan Kerja wajib dipilih.',
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'no_surat.required' => 'Nomor surat tugas wajib diisi.',
            'no_surat.unique' => 'Nomor surat sudah digunakan.',
            'tgl_surat.required' => 'Tanggal surat wajib diisi.',
            'judul.required' => 'Judul kegiatan wajib diisi.',
            'tujuan_kegiatan.required' => 'Tujuan kegiatan wajib diisi.',
            'lokasi_tujuan.required' => 'Lokasi tujuan wajib diisi.',
            'tgl_berangkat.required' => 'Tanggal berangkat wajib diisi.',
            'tgl_pulang.required' => 'Tanggal pulang wajib diisi.',
            'tgl_pulang.after_or_equal' => 'Tanggal pulang tidak boleh lebih awal dari tanggal berangkat.',
            'file_surat_tugas.mimes' => 'File Surat Tugas harus berformat PDF.',
            'file_surat_tugas.max' => 'Ukuran file Surat Tugas maksimal 2 MB.',
        ];
    }
}
