<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RapatApproval extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'approved_at' => 'datetime',
    ];

    public function rapatBooking()
    {
        return $this->belongsTo(RapatBooking::class);
    }

    public function approvedBy()
    {
        return $this->belongsTo(User::class, 'approved_by_email', 'email');
    }
}
