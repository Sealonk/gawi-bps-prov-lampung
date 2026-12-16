<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PerjadinPermohonanPelaksana extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    public function permohonan()
    {
        return $this->belongsTo(PerjadinPermohonan::class, 'permohonan_id');
    }

    public function pegawai()
    {
        return $this->belongsTo(Pegawai::class, 'nip_nik', 'nip_baru');
    }

    public function mitra()
    {
        return $this->belongsTo(Mitra::class, 'nip_nik', 'nik_nip');
    }

    public function stakeholder()
    {
        return $this->belongsTo(Stakeholder::class, 'nip_nik', 'nip');
    }

    public function satuanKerjaSnapshot()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }
}
