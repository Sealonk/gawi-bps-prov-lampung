<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DiskusiVote extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_email', 'email');
    }

    public function diskusi()
    {
        return $this->belongsTo(Diskusi::class, 'discussion_id');
    }
}
