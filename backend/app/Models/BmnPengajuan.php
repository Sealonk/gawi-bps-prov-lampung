<?php

namespace App\Models;

use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnReferensi;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BmnPengajuan extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'tanggal_mulai' => 'date',
        'tanggal_selesai' => 'date',
        'tanggal_penghapusan' => 'date',
        'bast_tanggal' => 'date',
        'disetujui_pada' => 'datetime',
        'rekomendasi_ti_pada' => 'datetime',
        'diajukan_pada' => 'datetime',
        'selesai_pada' => 'datetime',
        'daftar_barang_ids' => 'array',
        'jumlah' => 'integer',
    ];

    /** Pilihan barang diambil dari tabel relasi agar bisa di-index; kolom JSON lama tidak lagi diisi. */
    public function barangs()
    {
        return $this->belongsToMany(BmnBarang::class, 'bmn_pengajuan_barangs')
            ->withTrashed()
            ->withPivot(['urutan', 'kondisi_serah', 'kondisi_kembali', 'dikembalikan_pada'])
            ->orderByPivot('urutan');
    }

    public function barangDidaftarkan()
    {
        return $this->hasMany(BmnBarang::class, 'asal_pengajuan_id');
    }

    public function logs()
    {
        return $this->hasMany(BmnPengajuanLog::class, 'bmn_pengajuan_id')->orderBy('id');
    }

    public function riwayatRekanan()
    {
        return $this->hasMany(BmnPengajuanRekanan::class, 'bmn_pengajuan_id')->orderBy('id');
    }

    public function rekanan()
    {
        return $this->belongsTo(BmnRekanan::class, 'rekanan_id');
    }

    public function targetRuangan()
    {
        return $this->belongsTo(BmnRuangan::class, 'target_ruangan_id');
    }

    public function fotoBarang()
    {
        return $this->belongsTo(BmnBerkas::class, 'foto_barang_berkas_id');
    }

    public function fotoNup()
    {
        return $this->belongsTo(BmnBerkas::class, 'foto_nup_berkas_id');
    }

    public function nota()
    {
        return $this->belongsTo(BmnBerkas::class, 'nota_berkas_id');
    }

    public function lampiran()
    {
        return $this->belongsTo(BmnBerkas::class, 'lampiran_berkas_id');
    }

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function pemohonPegawai()
    {
        return $this->belongsTo(Pegawai::class, 'pemohon_nip_baru', 'nip_baru');
    }

    /** Relasi untuk menampilkan pengajuan lengkap tanpa N+1. */
    public function scopeDenganRelasi(Builder $query): Builder
    {
        return $query->with([
            'barangs', 'barangDidaftarkan:id,asal_pengajuan_id', 'logs', 'riwayatRekanan', 'rekanan',
            'targetRuangan', 'fotoBarang', 'fotoNup', 'nota', 'lampiran',
        ]);
    }

    /** Pengajuan yang sudah dikirim dan belum selesai. */
    public function scopeBerjalan(Builder $query): Builder
    {
        return $query->whereNotIn('posisi', BmnReferensi::POSISI_TIDAK_AKTIF);
    }

    /** Pengajuan yang diajukan atau dibuatkan oleh pengguna sendiri. */
    public function scopeMilik(Builder $query, BmnAkses $akses): Builder
    {
        return $query->where(fn (Builder $q) => $q
            ->where('dibuat_oleh_id', $akses->user->id)
            ->when($akses->nip, fn (Builder $w, string $nip) => $w->orWhere('pemohon_nip_baru', $nip)));
    }

    /**
     * Admin BMN melihat semua pengajuan satkernya, Admin TI perbaikan barang TIK di satkernya,
     * dan pegawai miliknya sendiri. Draft hanya terlihat oleh pembuatnya.
     */
    public function scopeTerlihatOleh(Builder $query, BmnAkses $akses): Builder
    {
        return $query->where(fn (Builder $q) => $q
            ->where(fn (Builder $milik) => $milik->milik($akses))
            ->when($akses->adminBmn || $akses->adminTi, fn (Builder $w) => $w
                ->orWhere(fn (Builder $antrean) => $antrean->antrean($akses))));
    }

    /** Pengajuan terkirim yang menjadi tanggung jawab petugas. */
    public function scopeAntrean(Builder $query, BmnAkses $akses): Builder
    {
        $akses->batasiSatker($query)->where('posisi', '!=', BmnReferensi::DRAFT);

        return $akses->adminBmn
            ? $query
            : $query->where('jenis_pengajuan', BmnReferensi::PEMELIHARAAN)->where('kategori', 'tik');
    }

    public function milikSendiri(BmnAkses $akses): bool
    {
        return $this->dibuat_oleh_id === $akses->user->id
            || ($akses->nip !== null && $this->pemohon_nip_baru === $akses->nip);
    }

    public function perbaikan(): bool
    {
        return $this->jenis_pengajuan === BmnReferensi::PEMELIHARAAN;
    }

    /** Usulan pengadaan yang sudah diterima dan barangnya belum didaftarkan. */
    public function bisaDidaftarkan(): bool
    {
        return $this->jenis_pengajuan === BmnReferensi::PENGADAAN
            && $this->status === 'selesai'
            && ! $this->barangDidaftarkan()->exists();
    }
}
