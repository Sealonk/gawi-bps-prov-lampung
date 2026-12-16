<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RapatBooking extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'tanggal' => 'date:Y-m-d',
        'tanggal_selesai' => 'date:Y-m-d',
        'snack_corner' => 'boolean',
        'snack_box' => 'boolean',
        'kopi_teh' => 'boolean',
    ];

    const STATUS_DRAF = 'draf';
    const STATUS_MENUNGGU_APPROVAL = 'menunggu_approval';
    const STATUS_DISETUJUI = 'disetujui';
    const STATUS_DITOLAK = 'ditolak';
    const STATUS_DOKUMENTASI = 'dokumentasi';
    const STATUS_TINDAK_LANJUT = 'tindak_lanjut';
    const STATUS_SELESAI = 'selesai';

    public function getStatusLabelAttribute()
    {
        return match ($this->status) {
            self::STATUS_DRAF => 'Draf',
            self::STATUS_MENUNGGU_APPROVAL => 'Menunggu Approval',
            self::STATUS_DISETUJUI => 'Disetujui',
            self::STATUS_DITOLAK => 'Ditolak',
            self::STATUS_DOKUMENTASI => 'Dokumentasi',
            self::STATUS_TINDAK_LANJUT => 'Tindak Lanjut',
            self::STATUS_SELESAI => 'Selesai',
            default => $this->status,
        };
    }

    public function getNotulenAttribute()
    {
        return $this->attributes['notulen_content'] ?? null;
    }

    public function setNotulenAttribute($value)
    {
        $this->attributes['notulen_content'] = $value;
    }

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function rapatRoom()
    {
        return $this->belongsTo(RapatRoom::class);
    }

    public function rapatRooms()
    {
        return $this->belongsToMany(RapatRoom::class, 'rapat_booking_rooms', 'rapat_booking_id', 'rapat_room_id')
            ->withTimestamps();
    }

    /**
     * Mengembalikan daftar ID ruangan yang digunakan oleh booking (pivot atau fallback rapat_room_id).
     *
     * @return array<int, int>
     */
    public function getResolvedRoomIds(): array
    {
        if ($this->relationLoaded('rapatRooms') && $this->rapatRooms->isNotEmpty()) {
            return $this->rapatRooms->pluck('id')->map(fn ($id) => (int) $id)->values()->all();
        }

        $pivotIds = $this->rapatRooms()->pluck('rapat_rooms.id')->map(fn ($id) => (int) $id)->values()->all();
        if (! empty($pivotIds)) {
            return $pivotIds;
        }

        return $this->rapat_room_id ? [(int) $this->rapat_room_id] : [];
    }

    /**
     * Mengembalikan gabungan nama ruangan (dipisahkan koma) untuk keperluan tampilan/ekspor.
     */
    public function getNamaRuanganLengkapAttribute(): string
    {
        if ($this->relationLoaded('rapatRooms') && $this->rapatRooms->isNotEmpty()) {
            return $this->rapatRooms->pluck('nama_room')->filter()->implode(', ');
        }

        return $this->rapatRoom?->nama_room ?? '';
    }

    public function zoomAccount()
    {
        return $this->belongsTo(ZoomAccount::class);
    }

    public function approvals()
    {
        return $this->hasMany(RapatApproval::class);
    }

    public function documents()
    {
        return $this->hasMany(RapatDocument::class);
    }

    public function tindakLanjut()
    {
        return $this->hasMany(RapatTindakLanjut::class);
    }

    public function peserta()
    {
        return $this->hasMany(RapatBookingPeserta::class);
    }

    public function logs()
    {
        return $this->hasMany(RapatBookingLog::class);
    }

    public function penanggungJawab()
    {
        return $this->belongsTo(Pegawai::class, 'penanggung_jawab_nip_baru', 'nip_baru');
    }

    public function pemimpinRapat()
    {
        return $this->belongsTo(Pegawai::class, 'pemimpin_rapat_nip_baru', 'nip_baru');
    }

    public function notulis()
    {
        return $this->belongsTo(Pegawai::class, 'notulis_nip_baru', 'nip_baru');
    }

    public function pembuatBooking()
    {
        return $this->belongsTo(Pegawai::class, 'pembuat_booking_nip_baru', 'nip_baru');
    }
}
