<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Satu langkah perjalanan posisi pengajuan; dasar hitungan SLA hari kerja. */
class BmnPengajuanLog extends Model
{
    public $timestamps = false;

    protected $guarded = ['id'];

    protected $casts = ['pada' => 'datetime'];

    public function pengajuan()
    {
        return $this->belongsTo(BmnPengajuan::class, 'bmn_pengajuan_id');
    }
}
