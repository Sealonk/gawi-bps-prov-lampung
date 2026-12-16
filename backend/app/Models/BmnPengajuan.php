<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BmnPengajuan extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'tanggal_mulai'   => 'date',
        'tanggal_selesai' => 'date',
        'disetujui_pada'  => 'datetime',
        'jumlah'          => 'integer',
    ];

    protected $appends = [
        'nama_satker',
        'lampiran_url',
        'bast_url',
    ];

    public function barang()
    {
        return $this->belongsTo(BmnBarang::class, 'bmn_barang_id');
    }

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function pemohonPegawai()
    {
        return $this->belongsTo(Pegawai::class, 'pemohon_nip_baru', 'nip_baru');
    }

    public function getNamaSatkerAttribute(): string
    {
        return $this->satuanKerja->nama ?? ($this->satuan_kerja_kode ?: '-');
    }

    public function getLampiranUrlAttribute(): ?string
    {
        if (! $this->file_lampiran) {
            return null;
        }

        if (str_starts_with($this->file_lampiran, 'http://') || str_starts_with($this->file_lampiran, 'https://')) {
            return $this->file_lampiran;
        }

        return app(\App\Services\UploaderStorageService::class)->fileUrl($this->file_lampiran);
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
