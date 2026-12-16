<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PerjadinSuratTugasAddition extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    public function suratTugas()
    {
        return $this->belongsTo(PerjadinSuratTugas::class, 'surat_tugas_id');
    }
}
