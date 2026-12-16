<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class KeuanganBlast extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'total_penerima' => 'integer',
    ];

    public function kategori()
    {
        return $this->belongsTo(KeuanganKategori::class, 'kategori_id');
    }

    public function notifikasis()
    {
        return $this->hasMany(KeuanganNotifikasi::class, 'blast_id');
    }
}
