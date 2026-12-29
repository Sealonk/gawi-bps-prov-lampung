<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BmnBarangRiwayat extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'tanggal_pencatatan' => 'datetime',
        'lampiran' => 'array', // [{label, berkas: {id, nama, ukuran, tipe}}]
    ];

    public function barang()
    {
        return $this->belongsTo(BmnBarang::class, 'bmn_barang_id');
    }

    public function pengajuan()
    {
        return $this->belongsTo(BmnPengajuan::class, 'bmn_pengajuan_id');
    }
}
