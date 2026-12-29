<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BmnRekanan extends Model
{
    protected $guarded = ['id'];

    protected $casts = ['aktif' => 'boolean'];

    public function penugasans()
    {
        return $this->hasMany(BmnPengajuanRekanan::class, 'rekanan_id');
    }
}
