<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RapatTindakLanjut extends Model
{
    use HasFactory;

    protected $table = 'rapat_tindak_lanjut';

    protected $guarded = ['id'];

    protected $casts = [
        'deadline' => 'date',
        'progress' => 'integer',
        'approved_at' => 'datetime',
    ];

    public function rapatBooking()
    {
        return $this->belongsTo(RapatBooking::class);
    }

    public function pic()
    {
        return $this->belongsTo(Pegawai::class, 'pic_nip_baru', 'nip_baru');
    }

    public function penanggungJawab()
    {
        return $this->belongsTo(Pegawai::class, 'pic_nip_baru', 'nip_baru');
    }

    public function approvedBy()
    {
        return $this->belongsTo(Pegawai::class, 'approved_by_nip_baru', 'nip_baru');
    }

    public function getPenanggungJawabNipBaruAttribute()
    {
        return $this->attributes['pic_nip_baru'] ?? null;
    }

    public function setPenanggungJawabNipBaruAttribute($value)
    {
        $this->attributes['pic_nip_baru'] = $value;
    }
}
