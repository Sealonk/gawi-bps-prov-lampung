<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Informasi extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'cloud_tags' => 'array',
        'is_tampil' => 'boolean',
        'tampil_dari' => 'datetime',
        'tampil_sampai' => 'datetime',
        'approved_at' => 'datetime',
    ];

    /**
     * Status flow:
     * - draft: baru dibuat, belum diajukan
     * - pending: diajukan oleh operator, menunggu persetujuan admin/superadmin
     * - approved: disetujui oleh admin/superadmin
     * - published: dipublikasikan (tampil di dashboard popup)
     * - rejected: ditolak oleh admin/superadmin
     * - archived: diarsipkan
     */

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * Scope: only active informasi for dashboard popup
     * Must be published, is_tampil=true, within duration range
     */
    public function scopeAktif($query)
    {
        $now = now();
        return $query->where('is_tampil', true)
            ->where('status', 'published')
            ->where(function ($q) use ($now) {
                $q->where(function ($q2) use ($now) {
                    $q2->whereNull('tampil_dari')
                        ->whereNull('tampil_sampai');
                })->orWhere(function ($q2) use ($now) {
                    $q2->where('tampil_dari', '<=', $now)
                        ->where('tampil_sampai', '>=', $now);
                })->orWhere(function ($q2) use ($now) {
                    $q2->where('tampil_dari', '<=', $now)
                        ->whereNull('tampil_sampai');
                })->orWhere(function ($q2) use ($now) {
                    $q2->whereNull('tampil_dari')
                        ->where('tampil_sampai', '>=', $now);
                });
            });
    }
}
