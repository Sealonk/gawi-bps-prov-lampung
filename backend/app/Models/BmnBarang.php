<?php

namespace App\Models;

use App\Support\Bmn\BmnReferensi;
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
        'tanggal_perolehan' => 'date',
        'tanggal_psp' => 'date',
        'bast_tanggal' => 'date',
        'tanggal_penghapusan' => 'date',
        'usulan_penghapusan_pada' => 'datetime',
        'nilai_perolehan' => 'float',
        'software' => 'array',
        'terkunci' => 'boolean',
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
            $token = 'BMN-'.strtoupper(Str::random(10));
        } while (self::withTrashed()->where('qr_token', $token)->exists());

        return $token;
    }

    /**
     * Scope aset yang masih aktif (belum dihapuskan/dimusnahkan).
     */
    public function scopeAktif(Builder $query): Builder
    {
        return $query->where('terkunci', false);
    }

    /** Relasi yang dibutuhkan untuk menampilkan barang beserta larangan aksinya tanpa N+1. */
    public function scopeDenganKonteks(Builder $query): Builder
    {
        return $query->with(['foto', 'nota', 'tiketAktif.logs', 'perpindahanMenunggu', 'skDraft']);
    }

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function pegawai()
    {
        return $this->belongsTo(Pegawai::class, 'pegawai_nip_baru', 'nip_baru');
    }

    public function ruangan()
    {
        return $this->belongsTo(BmnRuangan::class, 'ruangan_id');
    }

    public function foto()
    {
        return $this->belongsTo(BmnBerkas::class, 'foto_berkas_id');
    }

    public function nota()
    {
        return $this->belongsTo(BmnBerkas::class, 'nota_berkas_id');
    }

    public function pengajuans()
    {
        return $this->belongsToMany(BmnPengajuan::class, 'bmn_pengajuan_barangs')
            ->withPivot(['kondisi_kembali', 'dikembalikan_pada']);
    }

    /** Tiket yang sedang berjalan untuk barang ini, termasuk peminjaman yang belum dikembalikan. */
    public function tiketAktif()
    {
        return $this->pengajuans()
            ->wherePivotNull('dikembalikan_pada')
            ->whereNotIn('bmn_pengajuans.posisi', BmnReferensi::POSISI_TIDAK_AKTIF)
            ->orderBy('bmn_pengajuans.id');
    }

    public function perpindahanMenunggu()
    {
        return $this->hasOne(BmnPerpindahan::class, 'bmn_barang_id')->where('status', BmnPerpindahan::MENUNGGU);
    }

    public function skDraft()
    {
        return $this->belongsToMany(BmnSkPenghapusan::class, 'bmn_sk_penghapusan_barangs', 'bmn_barang_id', 'sk_penghapusan_id')
            ->where('bmn_sk_penghapusans.status', BmnSkPenghapusan::DRAF);
    }

    public function riwayats()
    {
        return $this->hasMany(BmnBarangRiwayat::class, 'bmn_barang_id')
            ->orderByDesc('tanggal_pencatatan')
            ->orderByDesc('id');
    }

    /** Sebutan singkat pada pesan kesalahan. */
    public function getSebutanAttribute(): string
    {
        return "{$this->nama_barang} (NUP {$this->nup})";
    }

    public function getQrScanUrlAttribute(): string
    {
        $frontendUrl = rtrim((string) config('app.frontend_url', config('app.url')), '/');

        return "{$frontendUrl}/bmn/scan/{$this->qr_token}";
    }
}
