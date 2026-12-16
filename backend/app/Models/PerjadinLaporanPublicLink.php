<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PerjadinLaporanPublicLink extends Model
{
    use HasFactory;

    protected $table = 'perjadin_laporan_public_links';

    protected $guarded = ['id'];

    protected $hidden = [
        'pin_hash',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'pin_set_at' => 'datetime',
        'expires_at' => 'datetime',
    ];

    protected $appends = [
        'has_pin',
        'is_valid',
    ];

    public function getHasPinAttribute(): bool
    {
        return ! empty($this->attributes['pin_hash']);
    }

    public function getIsValidAttribute(): bool
    {
        if (! $this->is_active) {
            return false;
        }

        if (! $this->expires_at) {
            return false;
        }

        return $this->expires_at->isFuture();
    }

    public function suratTugas()
    {
        return $this->belongsTo(PerjadinSuratTugas::class, 'surat_tugas_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
