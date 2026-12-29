<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BmnPerpindahan extends Model
{
    public const MENUNGGU = 'menunggu';

    public const DISETUJUI = 'disetujui';

    public const DITOLAK = 'ditolak';

    protected $guarded = ['id'];

    protected $casts = ['dilaporkan_pada' => 'datetime', 'diputuskan_pada' => 'datetime'];

    public function barang()
    {
        return $this->belongsTo(BmnBarang::class, 'bmn_barang_id');
    }
}
