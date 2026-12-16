<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SatuanKerja extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'status' => 'boolean',
    ];

    protected $appends = ['nama_kepala'];

    protected static function booted()
    {
        static::creating(function ($model) {
            if (empty($model->slug)) {
                $model->slug = \Illuminate\Support\Str::slug($model->nama ?? $model->kode ?? uniqid());
            }
        });
    }

    public function getNamaKepalaAttribute()
    {
        if ($this->relationLoaded('kepalaPegawai')) {
            return $this->getRelation('kepalaPegawai')?->nama;
        }

        if (empty($this->kepala_nip_baru)) {
            return null;
        }

        return Pegawai::where('nip_baru', $this->kepala_nip_baru)->value('nama');
    }

    public function kepalaPegawai()
    {
        return $this->belongsTo(Pegawai::class, 'kepala_nip_baru', 'nip_baru');
    }

    public function pegawais()
    {
        return $this->hasMany(Pegawai::class, 'satuan_kerja_kode', 'kode');
    }

    public function timKerjas()
    {
        return $this->hasMany(TimKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function mitras()
    {
        return $this->hasMany(Mitra::class, 'satuan_kerja_kode', 'kode');
    }

    public function appSettings()
    {
        return $this->hasMany(AppSetting::class, 'owner_satker_kode', 'kode');
    }

    public function perjadinSuratTugas()
    {
        return $this->hasMany(PerjadinSuratTugas::class, 'satuan_kerja_kode', 'kode');
    }

    public function zoomAccounts()
    {
        return $this->hasMany(ZoomAccount::class, 'satuan_kerja_kode', 'kode');
    }

    public function rapatRooms()
    {
        return $this->hasMany(RapatRoom::class, 'satuan_kerja_kode', 'kode');
    }

    public function rapatBookings()
    {
        return $this->hasMany(RapatBooking::class, 'satuan_kerja_kode', 'kode');
    }
}
