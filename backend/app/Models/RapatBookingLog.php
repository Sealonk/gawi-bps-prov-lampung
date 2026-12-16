<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RapatBookingLog extends Model
{
    use HasFactory;

    protected $table = 'rapat_booking_logs';

    protected $guarded = ['id'];

    protected $casts = [
        'approved_at' => 'datetime',
    ];

    public function rapatBooking()
    {
        return $this->belongsTo(RapatBooking::class);
    }

    public function actor()
    {
        return $this->belongsTo(Pegawai::class, 'actor_nip_baru', 'nip_baru');
    }
}
