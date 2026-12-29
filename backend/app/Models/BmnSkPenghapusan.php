<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BmnSkPenghapusan extends Model
{
    public const DRAF = 'draf';

    public const SELESAI = 'selesai';

    protected $guarded = ['id'];

    protected $casts = ['tanggal_sk' => 'date', 'diselesaikan_pada' => 'datetime'];

    public function barangs()
    {
        return $this->belongsToMany(BmnBarang::class, 'bmn_sk_penghapusan_barangs', 'sk_penghapusan_id', 'bmn_barang_id');
    }

    public function dokumen()
    {
        return $this->belongsTo(BmnBerkas::class, 'dokumen_berkas_id');
    }
}
