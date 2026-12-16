<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BmnBarang extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'tanggal_perolehan' => 'date',
        'tanggal_psp'       => 'date',
        'bast_tanggal'      => 'date',
        'nilai_perolehan'   => 'float',
    ];

    protected $appends = [
        'nama_satker',
        'nama_pemegang',
        'bast_url',
    ];

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function pegawai()
    {
        return $this->belongsTo(Pegawai::class, 'pegawai_nip_baru', 'nip_baru');
    }

    public function pengajuans()
    {
        return $this->hasMany(BmnPengajuan::class, 'bmn_barang_id');
    }

    public function getNamaSatkerAttribute(): string
    {
        return $this->satuanKerja->nama ?? ($this->satuan_kerja_kode ?: '-');
    }

    public function getNamaPemegangAttribute(): ?string
    {
        return $this->nama_pengguna ?: ($this->pegawai->nama ?? null);
    }

    public function getBastUrlAttribute(): ?string
    {
        if (! $this->bast_file) {
            return null;
        }

        if (str_starts_with($this->bast_file, 'http://') || str_starts_with($this->bast_file, 'https://')) {
            return $this->bast_file;
        }

        return app(\App\Services\UploaderStorageService::class)->fileUrl($this->bast_file);
    }
}
