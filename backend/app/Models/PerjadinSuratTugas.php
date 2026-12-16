<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PerjadinSuratTugas extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    public $incrementing = false;

    protected $keyType = 'string';

    protected $casts = [
        'status' => 'boolean',
        'tgl_surat' => 'date:Y-m-d',
        'tgl_berangkat' => 'date:Y-m-d',
        'tgl_pulang' => 'date:Y-m-d',
    ];

    protected $appends = [
        'file_surat_tugas',
    ];

    public function getFileSuratTugasAttribute()
    {
        return $this->attributes['file_path'] ?? null;
    }

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            if (empty($model->{$model->getKeyName()})) {
                $model->{$model->getKeyName()} = (string) \Illuminate\Support\Str::uuid();
            }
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

    public function permohonan()
    {
        return $this->belongsTo(PerjadinPermohonan::class, 'permohonan_id');
    }

    public function pelaksanas()
    {
        return $this->hasMany(PerjadinPelaksana::class, 'surat_tugas_id');
    }

    public function laporan()
    {
        return $this->hasOne(PerjadinLaporan::class, 'surat_tugas_id');
    }

    public function addition()
    {
        return $this->hasOne(PerjadinSuratTugasAddition::class, 'surat_tugas_id');
    }

    public function publicLinks()
    {
        return $this->hasMany(PerjadinLaporanPublicLink::class, 'surat_tugas_id');
    }

    public function activePublicLink()
    {
        return $this->hasOne(PerjadinLaporanPublicLink::class, 'surat_tugas_id')
            ->where('is_active', true)
            ->where('expires_at', '>', now())
            ->latestOfMany('id');
    }
}
