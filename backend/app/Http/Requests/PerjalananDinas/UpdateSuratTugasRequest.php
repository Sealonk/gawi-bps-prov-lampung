<?php

namespace App\Http\Requests\PerjalananDinas;

use App\Models\PerjadinSuratTugas;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Form Request untuk validasi pembaruan Surat Tugas Perjalanan Dinas.
 */
class UpdateSuratTugasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $identifier = (string) ($this->route('id') ?? $this->route('surat_tugas') ?? '');
        $existing = $identifier !== ''
            ? PerjadinSuratTugas::where('slug', $identifier)->orWhere('id', $identifier)->first()
            : null;

        return [
            'satuan_kerja_kode' => 'sometimes|exists:satuan_kerjas,kode',
            'no_surat' => [
                'sometimes',
                'string',
                'max:100',
                Rule::unique('perjadin_surat_tugas', 'no_surat')->ignore($existing?->id),
            ],
            'tgl_surat' => 'sometimes|date',
            'judul' => 'sometimes|string',
            'tujuan_kegiatan' => 'sometimes|string',
            'output_kegiatan' => 'nullable|string',
            'lokasi_tujuan' => 'sometimes|string',
            'tgl_berangkat' => 'sometimes|date',
            'tgl_pulang' => 'sometimes|date|after_or_equal:tgl_berangkat',
            'file_surat_tugas' => 'nullable|file|mimes:pdf|max:2048',
            'sumber_anggaran' => 'nullable|string|max:100',
            'kode_anggaran' => 'nullable|string|max:100',
            'menimbang' => 'nullable|string',
            'mengingat' => 'nullable',
            'pelaksana' => 'nullable',
            'status' => 'boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'no_surat.unique' => 'Nomor surat sudah digunakan.',
            'tgl_pulang.after_or_equal' => 'Tanggal pulang tidak boleh lebih awal dari tanggal berangkat.',
            'file_surat_tugas.mimes' => 'File Surat Tugas harus berformat PDF.',
            'file_surat_tugas.max' => 'Ukuran file Surat Tugas maksimal 2 MB.',
        ];
    }
}
