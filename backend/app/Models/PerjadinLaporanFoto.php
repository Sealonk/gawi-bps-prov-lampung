<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PerjadinLaporanFoto extends Model
{
    protected $guarded = ['id'];

    public function laporan()
    {
        return $this->belongsTo(PerjadinLaporan::class, 'laporan_id');
    }
}
