<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Salinan Daftar Barang Ruangan yang terkunci untuk satu periode. */
class BmnDbrSnapshot extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'barangs' => 'array',
        'total' => 'integer',
        'pdf_diunggah_pada' => 'datetime',
        'dibuat_pada' => 'datetime',
    ];

    public function ruangan()
    {
        return $this->belongsTo(BmnRuangan::class, 'ruangan_id');
    }

    public function pdf()
    {
        return $this->belongsTo(BmnBerkas::class, 'pdf_berkas_id');
    }
}
