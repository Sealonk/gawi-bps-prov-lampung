<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BmnPengajuan extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'tanggal_mulai'       => 'date',
        'tanggal_selesai'     => 'date',
        'tanggal_penghapusan' => 'date',
        'disetujui_pada'      => 'datetime',
        'daftar_barang_ids'   => 'array',
        'jumlah'              => 'integer',
    ];

    protected $appends = [
        'nama_satker',
        'lampiran_url',
        'bast_url',
        'label_jenis_pengajuan',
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

    public function getLabelJenisPengajuanAttribute(): string
    {
        return match ($this->jenis_pengajuan) {
            'peminjaman'     => 'Peminjaman Aset',
            'penyerahan'     => 'Penyerahan BAST Pemegang',
            'pemeliharaan'   => 'Pemeliharaan / Perbaikan',
            'pengadaan_baru' => 'Pengadaan Aset Baru',
            'penghapusan'    => 'Penghapusan Barang Rusak Berat',
            default          => ucfirst((string) $this->jenis_pengajuan),
        };
    }

    public function getLampiranUrlAttribute(): ?string
    {
        return $this->resolveStorageUrl($this->file_lampiran);
    }

    public function getBastUrlAttribute(): ?string
    {
        return $this->resolveStorageUrl($this->bast_file);
    }

    private function resolveStorageUrl(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        return app(\App\Services\UploaderStorageService::class)->fileUrl($path);
    }
}