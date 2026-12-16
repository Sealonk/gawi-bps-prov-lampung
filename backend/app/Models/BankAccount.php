<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BankAccount extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'status' => 'boolean',
    ];

    public function pegawai()
    {
        return $this->belongsTo(Pegawai::class, 'nip_baru', 'nip_baru');
    }

    public function mitra()
    {
        return $this->belongsTo(Mitra::class, 'nik_nip', 'nik_nip');
    }

    public function stakeholder()
    {
        return $this->belongsTo(Stakeholder::class, 'stakeholder_id');
    }

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function getNamaPemilikAttribute(): string
    {
        if ($this->tipe_pemilik === 'Mitra' && $this->mitra) {
            return $this->mitra->nama ?? '-';
        }
        if ($this->tipe_pemilik === 'Stakeholder' && $this->stakeholder) {
            return $this->stakeholder->nama_gelar ?? $this->stakeholder->nama ?? '-';
        }
        return $this->pegawai->nama_gelar ?? $this->pegawai->nama ?? '-';
    }

    public function getNikNipDisplayAttribute(): string
    {
        if ($this->tipe_pemilik === 'Stakeholder') {
            return $this->stakeholder?->nip ?: ($this->nik_nip ?: '-');
        }
        return $this->nik_nip ?? $this->nip_baru ?? '-';
    }
}
