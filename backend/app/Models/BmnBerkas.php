<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

/**
 * Metadata foto dan dokumen BMN. `path` tidak pernah dikirim ke frontend;
 * isinya hanya dibaca lewat endpoint berkas BMN yang memeriksa hak akses.
 */
class BmnBerkas extends Model
{
    use HasUuids;

    public const FOTO_BARANG = 'foto_barang';

    public const FOTO_KERUSAKAN = 'foto_kerusakan';

    public const FOTO_NUP = 'foto_nup';

    public const NOTA_PEMBELIAN = 'nota_pembelian';

    public const NOTA_PERBAIKAN = 'nota_perbaikan';

    public const LAMPIRAN = 'lampiran';

    public const DBR = 'dbr';

    public const SK = 'sk';

    /** Konteks yang hanya menerima gambar. */
    public const KHUSUS_GAMBAR = [self::FOTO_BARANG, self::FOTO_KERUSAKAN, self::FOTO_NUP];

    /** Tampil pada detail dan histori barang, jadi boleh dibuka semua pegawai satker yang sama. */
    public const TERBUKA_SATKER = [
        self::FOTO_BARANG, self::FOTO_KERUSAKAN, self::FOTO_NUP, self::NOTA_PEMBELIAN, self::NOTA_PERBAIKAN, self::DBR,
    ];

    protected $table = 'bmn_berkas';

    protected $guarded = [];

    protected $hidden = ['path', 'diunggah_oleh_id'];

    protected $casts = ['ukuran' => 'integer'];

    /** Bentuk ringkas yang dipakai komponen berkas di frontend. */
    public function ringkas(): array
    {
        return ['id' => $this->id, 'nama' => $this->nama, 'ukuran' => $this->ukuran, 'tipe' => $this->tipe];
    }
}
