<?php

namespace App\Http\Requests\Dokumentasi;

use App\Http\Requests\ApiFormRequest;

/**
 * Form Request untuk validasi pembuatan, balasan, dan pembaruan Diskusi.
 */
class SaveDiskusiRequest extends ApiFormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->routeIs('*reply*') || str_ends_with($this->path(), '/reply')) {
            $parentId = $this->route('id');
            if ($parentId !== null && ! $this->has('parent_id')) {
                $this->merge(['parent_id' => $parentId]);
            }
        }
    }

    public function rules(): array
    {
        $isUpdate = $this->isMethod('put') || $this->isMethod('patch');
        if ($isUpdate) {
            return [
                'judul' => 'nullable|string|max:255',
                'konten' => 'required|string',
            ];
        }

        return [
            'judul' => 'nullable|required_without:parent_id|string|max:255',
            'konten' => 'required|string',
            'parent_id' => 'nullable|exists:diskusis,id',
        ];
    }

    public function messages(): array
    {
        return [
            'judul.required_without' => 'Judul diskusi wajib diisi untuk topik baru.',
            'konten.required' => 'Isi konten diskusi wajib diisi.',
            'parent_id.exists' => 'Topik diskusi tujuan tidak ditemukan.',
        ];
    }
}
