<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TimKerja extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $appends = ['nama_ketua'];

    public function getNamaKetuaAttribute()
    {
        if ($this->relationLoaded('ketuaPegawai')) {
            return $this->getRelation('ketuaPegawai')?->nama;
        }

        if (empty($this->ketua_nip_baru)) {
            return null;
        }

        return Pegawai::where('nip_baru', $this->ketua_nip_baru)->value('nama');
    }

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function ketuaPegawai()
    {
        return $this->belongsTo(Pegawai::class, 'ketua_nip_baru', 'nip_baru');
    }

    public function pegawais()
    {
        return $this->hasMany(Pegawai::class, 'tim_kerja_kode', 'kode');
    }
}
