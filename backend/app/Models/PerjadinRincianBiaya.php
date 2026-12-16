<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PerjadinRincianBiaya extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'jumlah' => 'integer',
        'satuan' => 'decimal:2',
        'biaya' => 'decimal:2',
        'status' => 'boolean',
    ];

    public function laporan()
    {
        return $this->belongsTo(PerjadinLaporan::class, 'laporan_id');
    }

    public function pelaksana()
    {
        return $this->belongsTo(PerjadinPelaksana::class, 'pelaksana_id');
    }
}
