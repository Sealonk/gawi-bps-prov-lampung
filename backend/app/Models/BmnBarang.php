<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class BmnBarang extends Model
{
    use HasFactory, SoftDeletes;

    protected $guarded = ['id'];

    protected $casts = [
        'tanggal_perolehan'   => 'date',
        'tanggal_psp'         => 'date',
        'bast_tanggal'        => 'date',
        'tanggal_penghapusan' => 'date',
        'nilai_perolehan'     => 'float',
    ];

    protected $appends = [
        'nama_satker',
        'nama_pemegang',
        'bast_url',
        'foto_url',
        'qr_scan_url',
    ];

    /**
     * Otomatis buat token QR unik saat registrasi aset baru.
     */
    protected static function booted(): void
    {
        static::creating(function (BmnBarang $barang) {
            if (empty($barang->qr_token)) {
                $barang->qr_token = self::generateUniqueQrToken();
            }
        });
    }

    /**
     * Hasilkan token QR unik untuk label inventaris BMN.
     */
    public static function generateUniqueQrToken(): string
    {
        do {
            $token = 'BMN-' . strtoupper(Str::random(10));
        } while (self::withTrashed()->where('qr_token', $token)->exists());

        return $token;
    }

    /**
     * Scope aset yang masih aktif (belum dihapuskan/dimusnahkan).
     */
    public function scopeAktif(Builder $query): Builder
    {
        return $query->whereNull('tanggal_penghapusan')
            ->where(function (Builder $q) {
                $q->whereNull('status_penggunaan')
                  ->orWhere('status_penggunaan', 'not like', '%Dihapuskan%');
            });
    }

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

    public function riwayats()
    {
        return $this->hasMany(BmnBarangRiwayat::class, 'bmn_barang_id')
            ->orderByDesc('tanggal_pencatatan')
            ->orderByDesc('id');
    }

    public function getNamaSatkerAttribute(): string
    {
        return $this->satuanKerja->nama ?? ($this->satuan_kerja_kode ?: '-');
    }

    public function getNamaPemegangAttribute(): ?string
    {
        return $this->nama_pengguna ?: ($this->pegawai->nama_lengkap ?? $this->pegawai->nama ?? null);
    }

    public function getBastUrlAttribute(): ?string
    {
        return $this->resolveStorageUrl($this->bast_file);
    }

    public function getFotoUrlAttribute(): ?string
    {
        return $this->resolveStorageUrl($this->foto_barang);
    }

    public function getQrScanUrlAttribute(): string
    {
        $frontendUrl = rtrim((string) config('app.frontend_url', config('app.url')), '/');

        return "{$frontendUrl}/bmn/scan/{$this->qr_token}";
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