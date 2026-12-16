<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, HasRoles, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $guarded = ['id'];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $appends = ['role_names', 'pegawai_id', 'nip_baru'];

    public function getRoleNamesAttribute()
    {
        return $this->roles->pluck('name');
    }

    public function getPegawaiIdAttribute()
    {
        if ($this->relationLoaded('pegawai')) {
            return $this->getRelation('pegawai')?->id;
        }

        if (empty($this->email)) {
            return null;
        }

        return Pegawai::where('email_bps', $this->email)->value('id');
    }

    public function getNipBaruAttribute()
    {
        if (! empty($this->attributes['pegawai_nip_baru'])) {
            return $this->attributes['pegawai_nip_baru'];
        }

        if ($this->relationLoaded('pegawai')) {
            return $this->getRelation('pegawai')?->nip_baru;
        }

        if (empty($this->email)) {
            return null;
        }

        return Pegawai::where('email_bps', $this->email)->value('nip_baru');
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'status' => 'boolean',
        ];
    }

    public function pegawai()
    {
        return $this->belongsTo(Pegawai::class, 'email', 'email_bps');
    }

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }
}
