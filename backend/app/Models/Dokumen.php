<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Dokumen extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'detail' => 'array',
        'ettd' => 'boolean',
        'tahun' => 'integer',
        'nomor_urut' => 'integer',
        'verified_at' => 'datetime',
    ];

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function kodeSurat()
    {
        return $this->belongsTo(DokumenSuratKode::class, 'kode_surat_id');
    }

    public function pembuat()
    {
        return $this->belongsTo(User::class, 'created_by', 'email');
    }

    public function verifier()
    {
        return $this->belongsTo(User::class, 'verified_by', 'email');
    }
}
