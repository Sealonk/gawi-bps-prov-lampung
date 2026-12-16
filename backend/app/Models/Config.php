<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Config extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'value' => 'array',
    ];

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public static function getValue(string $key, ?string $satuanKerjaKode = null, $default = null)
    {
        $normalizedKey = strtoupper($key);
        $config = static::whereRaw('UPPER(`key`) = ?', [$normalizedKey])
            ->where(function ($q) use ($satuanKerjaKode) {
                if ($satuanKerjaKode) {
                    $q->where('satuan_kerja_kode', $satuanKerjaKode)
                      ->orWhereNull('satuan_kerja_kode');
                } else {
                    $q->whereNull('satuan_kerja_kode');
                }
            })
            ->orderBy('satuan_kerja_kode', 'desc')
            ->first();

        return $config ? $config->value : $default;
    }
}
