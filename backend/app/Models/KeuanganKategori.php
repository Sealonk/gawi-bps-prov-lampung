<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class KeuanganKategori extends Model
{
    use HasFactory;

    public const DEFAULT_TEMPLATE = "Halo Bapak/Ibu *{nama}*,\n\n"
        . "Berikut kami sampaikan rincian *{kategori}* periode *{periode}*:\n\n"
        . "{rincian}\n\n"
        . "💰 *Total Diterima:* {total_bersih}\n\n"
        . "{keterangan}\n\n"
        . "_Terima kasih atas kerja sama dan dedikasi Anda._\n"
        . "*Tim Keuangan BPS*";

    protected $guarded = ['id'];

    protected $casts = [
        'is_active' => 'boolean',
        'urutan'    => 'integer',
    ];

    protected $appends = ['is_rekap'];

    public function details()
    {
        return $this->hasMany(KeuanganNotifikasiDetail::class, 'kategori_id');
    }

    public function notifikasis()
    {
        return $this->hasMany(KeuanganNotifikasi::class, 'kategori_id');
    }

    /**
     * Kategori sistem (REKAP) tidak boleh dipakai untuk blast per kategori.
     */
    public function getIsRekapAttribute(): bool
    {
        return $this->kode === 'REKAP';
    }
}
