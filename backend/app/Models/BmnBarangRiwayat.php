<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BmnBarangRiwayat extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'tanggal_pencatatan' => 'datetime',
    ];

    protected $appends = [
        'foto_bukti_url',
        'label_aktivitas',
    ];

    public function barang()
    {
        return $this->belongsTo(BmnBarang::class, 'bmn_barang_id');
    }

    public function pengajuan()
    {
        return $this->belongsTo(BmnPengajuan::class, 'bmn_pengajuan_id');
    }

    public function getFotoBuktiUrlAttribute(): ?string
    {
        if (! $this->foto_bukti) {
            return null;
        }

        if (str_starts_with($this->foto_bukti, 'http://') || str_starts_with($this->foto_bukti, 'https://')) {
            return $this->foto_bukti;
        }

        return app(\App\Services\UploaderStorageService::class)->fileUrl($this->foto_bukti);
    }

    public function getLabelAktivitasAttribute(): string
    {
        return match ($this->jenis_aktivitas) {
            'registrasi_awal' => 'Registrasi Awal Aset',
            'kondisi_berkala' => 'Pemeriksaan Kondisi Berkala',
            'mutasi_pemegang' => 'Mutasi / Alih Pemegang Barang',
            'peminjaman'      => 'Peminjaman Operasional',
            'pengembalian'    => 'Pengembalian Barang Pinjaman',
            'pemeliharaan'    => 'Pemeliharaan / Perbaikan',
            'penghapusan'     => 'Penghapusan / Pemusnahan BMN',
            default           => ucfirst(str_replace('_', ' ', (string) $this->jenis_aktivitas)),
        };
    }
}