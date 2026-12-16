<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AktivitasKegiatan extends Model
{
    use HasFactory;

    public const JENIS = ['cuti', 'wfh', 'lapangan', 'pelatihan', 'lainnya'];

    protected $guarded = ['id'];

    protected $casts = [
        'tanggal_mulai' => 'date:Y-m-d',
        'tanggal_selesai' => 'date:Y-m-d',
    ];

    public function pegawai()
    {
        return $this->belongsTo(Pegawai::class, 'nip_baru', 'nip_baru');
    }
}
