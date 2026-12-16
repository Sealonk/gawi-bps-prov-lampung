<?php

namespace App\Models;

use App\Support\RoleGroups;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Diskusi extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $appends = ['author_name'];

    public function getAuthorNameAttribute(): string
    {
        $user = $this->user;
        if (! $user) {
            return 'Nama Pegawai';
        }

        if (RoleGroups::hasGroup($user, 'admin')) {
            return 'Mimin';
        }

        return $user->pegawai?->nama 
            ?? $user->nama 
            ?? $user->name 
            ?? $user->username 
            ?? 'Nama Pegawai';
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_email', 'email');
    }

    public function parent()
    {
        return $this->belongsTo(Diskusi::class, 'parent_id');
    }

    public function replies()
    {
        return $this->hasMany(Diskusi::class, 'parent_id');
    }

    public function votes()
    {
        return $this->hasMany(DiskusiVote::class, 'discussion_id');
    }
}
