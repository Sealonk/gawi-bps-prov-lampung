<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RapatBookingPeserta extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    public function rapatBooking()
    {
        return $this->belongsTo(RapatBooking::class);
    }

    public function pegawai()
    {
        return $this->belongsTo(Pegawai::class, 'nip_baru', 'nip_baru');
    }
}
