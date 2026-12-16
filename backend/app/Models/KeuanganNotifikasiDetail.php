<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class KeuanganNotifikasiDetail extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'nominal' => 'decimal:2',
    ];

    public function notifikasi()
    {
        return $this->belongsTo(KeuanganNotifikasi::class, 'keuangan_notifikasi_id');
    }

    public function kategori()
    {
        return $this->belongsTo(KeuanganKategori::class, 'kategori_id');
    }
}
