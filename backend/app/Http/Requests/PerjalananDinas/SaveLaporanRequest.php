<?php

namespace App\Http\Requests\PerjalananDinas;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Form Request untuk validasi simpan/ubah Laporan Perjalanan Dinas.
 * Menghapus field foto non-file sebelum validasi agar unggahan parsial tetap valid.
 */
class SaveLaporanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        for ($i = 1; $i <= 4; $i++) {
            if (! $this->hasFile("foto_{$i}")) {
                $this->request->remove("foto_{$i}");
            }
        }
    }

    public function rules(): array
    {
        $isUpdate = $this->route('id') !== null || $this->isMethod('put') || $this->isMethod('patch');

        return [
            'surat_tugas_id' => $isUpdate
                ? 'nullable|exists:perjadin_surat_tugas,id'
                : 'required|exists:perjadin_surat_tugas,id',
            'agenda' => 'nullable',
            'daftar_pejabat' => 'nullable',
            'status_laporan' => 'in:draft,submit,approve,reject',
            'ketua_tim_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'rincian_biaya' => 'nullable',
            'foto_1' => 'nullable|image|max:2048',
            'foto_2' => 'nullable|image|max:2048',
            'foto_3' => 'nullable|image|max:2048',
            'foto_4' => 'nullable|image|max:2048',
            'foto_1_caption' => 'nullable|string|max:255',
            'foto_2_caption' => 'nullable|string|max:255',
            'foto_3_caption' => 'nullable|string|max:255',
            'foto_4_caption' => 'nullable|string|max:255',
            'deleted_foto_ids' => 'nullable',
            'kept_foto_ids' => 'nullable',
            'fotos_meta' => 'nullable',
        ];
    }

    public function messages(): array
    {
        return [
            'surat_tugas_id.required' => 'Surat Tugas wajib dipilih.',
            'surat_tugas_id.exists' => 'Surat Tugas tidak ditemukan.',
            'status_laporan.in' => 'Status laporan tidak valid.',
            'ketua_tim_nip_baru.exists' => 'Data Ketua Tim tidak ditemukan.',
            'foto_1.image' => 'Lampiran Foto 1 harus berupa gambar.',
            'foto_2.image' => 'Lampiran Foto 2 harus berupa gambar.',
            'foto_3.image' => 'Lampiran Foto 3 harus berupa gambar.',
            'foto_4.image' => 'Lampiran Foto 4 harus berupa gambar.',
            'foto_1.max' => 'Ukuran Foto 1 maksimal 2 MB.',
            'foto_2.max' => 'Ukuran Foto 2 maksimal 2 MB.',
            'foto_3.max' => 'Ukuran Foto 3 maksimal 2 MB.',
            'foto_4.max' => 'Ukuran Foto 4 maksimal 2 MB.',
        ];
    }
}
