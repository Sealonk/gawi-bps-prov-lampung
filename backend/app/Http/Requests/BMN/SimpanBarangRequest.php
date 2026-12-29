<?php

namespace App\Http\Requests\BMN;

use App\Support\Bmn\BmnReferensi;
use Illuminate\Validation\Rule;

/** Perubahan satu barang di Data Master. */
class SimpanBarangRequest extends BmnAdminRequest
{
    public function rules(): array
    {
        return self::aturan();
    }

    /** Aturan isi barang. `$awalan` dipakai saat barang dikirim dalam daftar. */
    public static function aturan(string $awalan = ''): array
    {
        $aturan = [
            'kategori' => 'required|in:tik,non_tik',
            'jenis_bmn' => 'required|string|max:100',
            'nama_barang' => 'required|string|max:255',
            'merk' => 'nullable|string|max:100',
            'tipe' => 'nullable|string|max:150',
            'spesifikasi' => 'nullable|string|max:2000',
            'nama_lain' => 'nullable|string|max:255',
            'kondisi' => ['required', Rule::in(BmnReferensi::KONDISI)],
            'tanggal_perolehan' => 'nullable|date_format:Y-m-d|before_or_equal:today',
            'nilai_perolehan' => 'nullable|numeric|min:0|max:9999999999999',
            'ruangan_id' => 'nullable|integer',
            'foto_id' => 'nullable|uuid',
            'nota_pembelian_id' => 'nullable|uuid',
            'software' => 'nullable|array|max:50',
            'software.*.nama' => 'required|string|max:150',
            'software.*.jenis' => 'required|in:lisensi,subscription',
            'software.*.keterangan' => 'nullable|string|max:255',
            'software.*.berlaku_sampai' => 'nullable|date_format:Y-m-d',
        ];

        return self::beriAwalan($aturan, $awalan);
    }

    public static function label(string $awalan = ''): array
    {
        return self::beriAwalan([
            'kategori' => 'kategori',
            'jenis_bmn' => 'tipe / jenis barang',
            'kode_barang' => 'kode barang',
            'nup' => 'NUP',
            'nama_barang' => 'nama barang',
            'merk' => 'merk',
            'tipe' => 'model / seri',
            'spesifikasi' => 'spesifikasi',
            'nama_lain' => 'nama lain',
            'kondisi' => 'kondisi',
            'tanggal_perolehan' => 'tanggal perolehan',
            'nilai_perolehan' => 'harga perolehan',
            'ruangan_id' => 'ruangan',
            'lokasi_ruangan' => 'lokasi',
            'pegawai_nip_baru' => 'pemegang',
            'foto_id' => 'foto barang',
            'nota_pembelian_id' => 'nota pembelian',
            'software' => 'software terinstal',
            'software.*.nama' => 'nama software',
            'software.*.jenis' => 'jenis software',
            'software.*.keterangan' => 'keterangan software',
            'software.*.berlaku_sampai' => 'masa berlaku software',
        ], $awalan);
    }

    public function attributes(): array
    {
        return [...parent::attributes(), ...self::label()];
    }

    private static function beriAwalan(array $isi, string $awalan): array
    {
        return array_combine(array_map(fn ($kunci) => $awalan.$kunci, array_keys($isi)), $isi);
    }
}
