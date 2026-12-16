<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AppSetting extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    public function ownerSatker()
    {
        return $this->belongsTo(SatuanKerja::class, 'owner_satker_kode', 'kode');
    }
}
