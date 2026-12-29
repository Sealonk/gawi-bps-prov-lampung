<?php

namespace App\Http\Requests\BMN;

use App\Support\Bmn\BmnAkses;

class RekapPemeliharaanRequest extends BmnFormRequest
{
    protected function periksaIzin(BmnAkses $akses): void
    {
        $akses->wajibPetugas();
    }

    public function rules(): array
    {
        return [
            'dari' => 'nullable|date_format:Y-m-d',
            'sampai' => ['nullable', 'date_format:Y-m-d', ...($this->filled('dari') ? ['after_or_equal:dari'] : [])],
            'satuan_kerja_kode' => 'nullable|string|max:20',
        ];
    }

    public function attributes(): array
    {
        return [...parent::attributes(), 'dari' => 'tanggal awal', 'sampai' => 'tanggal akhir'];
    }
}
