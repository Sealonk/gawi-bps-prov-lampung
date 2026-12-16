<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RapatDocument extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    public function rapatBooking()
    {
        return $this->belongsTo(RapatBooking::class);
    }

    public function uploader()
    {
        return $this->belongsTo(User::class, 'uploaded_by', 'email');
    }
}
