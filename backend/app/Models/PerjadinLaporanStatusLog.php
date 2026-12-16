<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PerjadinLaporanStatusLog extends Model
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

    public function laporan()
    {
        return $this->belongsTo(PerjadinLaporan::class, 'laporan_id');
    }

    public function pegawai()
    {
        return $this->belongsTo(Pegawai::class, 'eksekutor_nip_baru', 'nip_baru');
    }
}
