<?php

namespace App\Models;

use App\Support\Bmn\BmnReferensi;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class BmnRuangan extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'lantai' => 'integer',
        'is_gudang' => 'boolean',
        'aktif' => 'boolean',
    ];

    protected static function booted(): void
    {
        static::creating(function (BmnRuangan $ruangan) {
            $ruangan->token_publik ??= self::tokenBaru();
        });
    }

    /** Token QR pintu: acak 40 karakter, jadi tidak bisa ditebak dari kode ruangan. */
    public static function tokenBaru(): string
    {
        return Str::random(40);
    }

    /** Nama lokasi seperti yang tersimpan pada `bmn_barangs.lokasi_ruangan`. */
    public function getLabelAttribute(): string
    {
        return $this->lantai === null ? $this->nama : "Lantai {$this->lantai} - {$this->nama}";
    }

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function barangs()
    {
        return $this->hasMany(BmnBarang::class, 'ruangan_id');
    }

    public function snapshots()
    {
        return $this->hasMany(BmnDbrSnapshot::class, 'ruangan_id');
    }

    /** Gudang satker; dibuat otomatis bila belum ada agar penarikan barang pertama tidak gagal. */
    public static function gudang(string $satker): self
    {
        $gudang = self::where('satuan_kerja_kode', $satker)->where('is_gudang', true)->orderByDesc('aktif')->orderBy('id')->first();
        if ($gudang) {
            return $gudang;
        }

        return self::firstOrCreate(
            ['satuan_kerja_kode' => $satker, 'kode' => 'GUDANG'],
            ['nama' => BmnReferensi::NAMA_GUDANG, 'is_gudang' => true, 'created_by' => 'sistem']
        );
    }
}
