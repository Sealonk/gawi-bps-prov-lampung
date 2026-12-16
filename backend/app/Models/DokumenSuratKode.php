<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DokumenSuratKode extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    public function dokumens()
    {
        return $this->hasMany(Dokumen::class, 'kode_surat_id');
    }
}
