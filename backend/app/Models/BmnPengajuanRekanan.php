<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Penugasan rekanan pada satu perbaikan. Nama disalin agar rekap lama tidak berubah. */
class BmnPengajuanRekanan extends Model
{
    public $timestamps = false;

    protected $guarded = ['id'];

    protected $casts = ['mulai' => 'datetime', 'selesai' => 'datetime'];
}
