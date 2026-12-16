<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Mitra extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'status' => 'boolean',
        'tahun' => 'integer',
    ];

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function perjadinPelaksanas()
    {
        return $this->hasMany(PerjadinPelaksana::class, 'nip_nik', 'nik_nip')->where('tipe_pelaksana', 'Mitra');
    }
}
