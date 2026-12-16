<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PerjadinJabatan extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'status' => 'boolean',
        'tahun' => 'integer',
    ];

    public function satuanKerja(): BelongsTo
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function kpa(): BelongsTo
    {
        return $this->belongsTo(Pegawai::class, 'nip_kpa', 'nip_baru');
    }

    public function ppkPpis(): BelongsTo
    {
        return $this->belongsTo(Pegawai::class, 'nip_ppk_ppis', 'nip_baru');
    }

    public function ppkDukman(): BelongsTo
    {
        return $this->belongsTo(Pegawai::class, 'nip_ppk_dukman', 'nip_baru');
    }

    public function bendahara(): BelongsTo
    {
        return $this->belongsTo(Pegawai::class, 'nip_bendahara_pengeluaran', 'nip_baru');
    }
}
