<?php

namespace App\Http\Requests\BMN;

use App\Support\Bmn\BmnReferensi;
use Illuminate\Validation\Rule;

/** Formulir pengajuan. Draft boleh belum lengkap; kelengkapan diperiksa saat dikirim. */
class SimpanPengajuanRequest extends BmnFormRequest
{
    private const PESAN_FOTO = 'Foto barang dan foto stiker NUP wajib diunggah untuk perbaikan.';

    public function rules(): array
    {
        $kirim = $this->route()->getActionMethod() === 'kirim';
        $jenis = $this->input('jenis_pengajuan');
        $wajibBila = fn (bool $syarat) => $kirim && $syarat ? 'required' : 'nullable';
        $pengadaan = $jenis === BmnReferensi::PENGADAAN;
        $perbaikan = $jenis === BmnReferensi::PEMELIHARAAN;

        return [
            'jenis_pengajuan' => ['required', Rule::in(BmnReferensi::JENIS)],
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'pemohon_nip_baru' => 'nullable|string|max:50',
            'keperluan' => [$wajibBila(true), 'string', 'max:2000'],
            'daftar_barang_ids' => [$wajibBila(! $pengadaan), 'array', 'max:100', ...($kirim && $perbaikan ? ['size:1'] : [])],
            'daftar_barang_ids.*' => 'integer|distinct',
            'kondisi_kembali' => 'nullable|array|max:100',
            'kondisi_kembali.*' => ['nullable', Rule::in(BmnReferensi::KONDISI_KEMBALI)],
            'target_pemegang_nip' => [$wajibBila($jenis === BmnReferensi::PENYERAHAN), 'string', 'max:50'],
            'target_ruangan_id' => 'nullable|integer',
            'nama_barang' => [$wajibBila($pengadaan), 'string', 'max:255'],
            'kategori' => 'nullable|in:tik,non_tik',
            'merk_tipe' => 'nullable|string|max:150',
            'jumlah' => [$wajibBila($pengadaan), 'integer', 'min:1', 'max:1000'],
            'file_lampiran_id' => 'nullable|uuid',
            'foto_barang_id' => [$wajibBila($perbaikan), 'uuid'],
            'foto_nup_id' => [$wajibBila($perbaikan), 'uuid'],
        ];
    }

    public function messages(): array
    {
        return [
            ...parent::messages(),
            'daftar_barang_ids.required' => 'Pilih minimal satu barang.',
            'daftar_barang_ids.size' => 'Satu pengajuan perbaikan hanya untuk satu barang.',
            'foto_barang_id.required' => self::PESAN_FOTO,
            'foto_nup_id.required' => self::PESAN_FOTO,
        ];
    }

    public function attributes(): array
    {
        return [
            ...parent::attributes(),
            'jenis_pengajuan' => 'layanan',
            'pemohon_nip_baru' => 'pemohon',
            'keperluan' => 'keperluan',
            'daftar_barang_ids' => 'barang',
            'daftar_barang_ids.*' => 'barang',
            'kondisi_kembali' => 'kondisi pengembalian',
            'kondisi_kembali.*' => 'kondisi pengembalian',
            'target_pemegang_nip' => 'pemegang baru',
            'target_ruangan_id' => 'lokasi baru',
            'nama_barang' => 'nama barang',
            'kategori' => 'kategori',
            'merk_tipe' => 'merk / tipe',
            'jumlah' => 'jumlah',
            'file_lampiran_id' => 'lampiran',
            'foto_barang_id' => 'foto barang',
            'foto_nup_id' => 'foto stiker NUP',
        ];
    }
}
