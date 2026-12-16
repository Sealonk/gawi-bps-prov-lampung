<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PerjadinPermohonan extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    public $incrementing = false;

    protected $keyType = 'string';

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            if (empty($model->{$model->getKeyName()})) {
                $model->{$model->getKeyName()} = (string) \Illuminate\Support\Str::uuid();
            }
        });

        static::deleting(function ($permohonan) {
            $permohonan->pelaksanas()->delete();
        });
    }

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function pembuat()
    {
        return $this->belongsTo(Pegawai::class, 'pembuat_nip_baru', 'nip_baru');
    }

    public function pelaksanas()
    {
        return $this->hasMany(PerjadinPermohonanPelaksana::class, 'permohonan_id');
    }

    public function suratTugas()
    {
        return $this->hasOne(PerjadinSuratTugas::class, 'permohonan_id');
    }
}
