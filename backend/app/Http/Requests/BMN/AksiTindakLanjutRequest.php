<?php

namespace App\Http\Requests\BMN;

use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnReferensi;
use Illuminate\Validation\Rule;

/** Aksi petugas pada satu pengajuan. Isian yang wajib mengikuti metode controller yang dipanggil. */
class AksiTindakLanjutRequest extends BmnFormRequest
{
    private const TEKS_WAJIB = 'required|string|max:1000';

    private const TEKS = 'nullable|string|max:1000';

    /** Rekomendasi hanya dari Admin TI; aksi lainnya hanya dari Admin BMN. */
    protected function periksaIzin(BmnAkses $akses): void
    {
        $this->aksi() === 'rekomendasi' ? $akses->wajibAdminTi() : $akses->wajibAdminBmn();
    }

    public function rules(): array
    {
        return match ($this->aksi()) {
            'setujui' => ['catatan' => self::TEKS, 'bast_nomor' => 'nullable|string|max:150'],
            'tolak', 'tidakBisa' => ['alasan' => self::TEKS_WAJIB],
            'rekomendasi' => ['rekomendasi' => 'required|string|max:2000'],
            'teruskan' => ['rekanan_id' => 'required|integer', 'catatan' => self::TEKS],
            'gantiRekanan' => ['rekanan_id' => 'required|integer', 'alasan' => self::TEKS_WAJIB],
            'tunda' => ['alasan' => self::TEKS_WAJIB, 'tutup' => 'nullable|boolean'],
            'selesaiLangsung' => [
                'hasil' => ['required', Rule::in(array_keys(BmnReferensi::PENYELESAIAN))],
                'catatan' => self::TEKS_WAJIB,
                'nota_id' => 'nullable|uuid',
            ],
            'selesai' => ['catatan' => self::TEKS, 'nota_id' => 'nullable|uuid'],
            'nota' => ['nota_id' => 'nullable|uuid'],
            'serahKembali' => ['catatan' => self::TEKS],
        };
    }

    public function messages(): array
    {
        return [...parent::messages(), 'hasil.required' => 'Kondisi akhir barang wajib dipilih.'];
    }

    public function attributes(): array
    {
        return [
            ...parent::attributes(),
            'alasan' => match ($this->aksi()) {
                'tolak' => 'alasan penolakan',
                'gantiRekanan' => 'alasan pindah rekanan',
                'tunda' => 'alasan penundaan',
                default => 'alasan',
            },
            'rekomendasi' => 'rekomendasi Tim TI',
            'rekanan_id' => 'rekanan',
            'hasil' => 'kondisi akhir barang',
            'nota_id' => 'nota perbaikan',
            'bast_nomor' => 'nomor BAST',
            'tutup' => 'pilihan penundaan',
        ];
    }

    private function aksi(): string
    {
        return $this->route()->getActionMethod();
    }
}
