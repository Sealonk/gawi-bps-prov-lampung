<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Pegawai extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'status' => 'boolean',
    ];

    protected $appends = ['tim_kerja_id'];

    public function getTimKerjaIdAttribute()
    {
        if ($this->relationLoaded('timKerja')) {
            return $this->getRelation('timKerja')?->id;
        }

        if (empty($this->tim_kerja_kode)) {
            return null;
        }

        return TimKerja::where('kode', $this->tim_kerja_kode)->value('id');
    }

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function timKerja()
    {
        return $this->belongsTo(TimKerja::class, 'tim_kerja_kode', 'kode');
    }

    public function kepalaSatuanKerja()
    {
        return $this->hasOne(SatuanKerja::class, 'kepala_nip_baru', 'nip_baru');
    }

    public function ketuaTimKerja()
    {
        return $this->hasMany(TimKerja::class, 'ketua_nip_baru', 'nip_baru');
    }

    public function user()
    {
        return $this->hasOne(User::class, 'email', 'email_bps');
    }

    public function perjadinPelaksanas()
    {
        return $this->hasMany(PerjadinPelaksana::class, 'nip_nik', 'nip_baru')->where('tipe_pelaksana', 'Organik');
    }

    public function perjadinLaporans()
    {
        return $this->hasMany(PerjadinLaporan::class, 'pembuat_laporan_nip_baru', 'nip_baru');
    }
}
