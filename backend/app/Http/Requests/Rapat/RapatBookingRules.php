<?php

namespace App\Http\Requests\Rapat;

/**
 * Kumpulan aturan validasi standar untuk endpoint RapatBookingController.
 */
class RapatBookingRules
{
    public static function booking(bool $isCreate): array
    {
        $prefix = $isCreate ? 'required' : 'nullable';

        return [
            'satuan_kerja_kode' => "{$prefix}|exists:satuan_kerjas,kode",
            'jenis_rapat' => "{$prefix}|in:online,offline,hybrid",
            'nama_kegiatan' => "{$prefix}|string|max:200",
            'tanggal' => "{$prefix}|date",
            'tanggal_selesai' => 'nullable|date|after_or_equal:tanggal',
            'waktu_mulai' => $prefix,
            'waktu_selesai' => $prefix,
            'rapat_room_id' => 'nullable|exists:rapat_rooms,id',
            'zoom_account_id' => 'nullable|exists:zoom_accounts,id',
            'penanggung_jawab_nip_baru' => "{$prefix}|exists:pegawais,nip_baru",
            'pemimpin_rapat_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'notulis_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'jumlah_peserta' => 'nullable|integer',
            'snack_corner' => 'nullable|boolean',
            'snack_box' => 'nullable|boolean',
            'kopi_teh' => 'nullable|boolean',
            'jumlah_konsumsi' => 'nullable|integer',
            'catatan' => 'nullable|string',
            'peserta' => 'nullable|array',
            'peserta.*.kategori' => 'required_with:peserta|in:bps,non_bps',
            'peserta.*.nama' => 'required_with:peserta|string|max:255',
            'peserta.*.nip_baru' => 'nullable|string|max:50',
            'peserta.*.jabatan' => 'nullable|string|max:255',
            'peserta.*.satker' => 'nullable|string|max:255',
        ];
    }

    public static function document(): array
    {
        return [
            'notulensi' => 'nullable|string',
            'status_tindak_lanjut' => 'nullable|in:selesai,proses',
            'tindak_lanjut' => 'nullable|array',
            'tindak_lanjut.*.uraian' => 'required_with:tindak_lanjut|string',
            'undangan' => 'nullable|file|mimes:pdf|max:3072',
            'daftar_hadir' => 'nullable|file|mimes:pdf|max:3072',
            'notulensi_file' => 'nullable|file|mimes:pdf|max:3072',
            'dokumentasi' => 'nullable|array',
            'dokumentasi.*' => 'file|mimes:pdf|max:3072',
        ];
    }
}
