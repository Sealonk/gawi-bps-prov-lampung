<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PerjadinLaporan extends Model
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
    }

    public function suratTugas()
    {
        return $this->belongsTo(PerjadinSuratTugas::class, 'surat_tugas_id');
    }

    public function pembuatLaporan()
    {
        return $this->belongsTo(Pegawai::class, 'pembuat_laporan_nip_baru', 'nip_baru');
    }

    public function ketuaTim()
    {
        return $this->belongsTo(Pegawai::class, 'ketua_tim_nip_baru', 'nip_baru');
    }

    public function rincianBiayas()
    {
        return $this->hasMany(PerjadinRincianBiaya::class, 'laporan_id');
    }

    public function fotos()
    {
        return $this->hasMany(PerjadinLaporanFoto::class, 'laporan_id');
    }

    public function statusLogs()
    {
        return $this->hasMany(PerjadinLaporanStatusLog::class, 'laporan_id');
    }
}
