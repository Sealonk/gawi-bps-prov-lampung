<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

class PerjadinPelaksana extends Model
{
    use HasFactory;

    protected $table = 'perjadin_surat_tugas_pelaksanas';

    protected $guarded = ['id'];

    protected $casts = [
        'is_ketua_tim' => 'boolean',
        'status_kehadiran' => 'boolean',
        'keterangan' => 'array',
    ];

    protected $appends = [
        'alasan_tidak_berangkat',
    ];

    public function getAlasanTidakBerangkatAttribute(): ?string
    {
        return $this->getAlasanTidakBerangkat();
    }

    public function getAlasanTidakBerangkat(): ?string
    {
        $payload = $this->getKeteranganPayload();
        $alasan = $payload['alasan_tidak_berangkat'] ?? ($payload['alasan'] ?? ($payload['catatan'] ?? null));
        if ($alasan !== null && trim((string) $alasan) !== '') {
            return trim((string) $alasan);
        }

        $raw = $this->getRawOriginal('keterangan');
        if (is_string($raw) && trim($raw) !== '' && ! str_starts_with(trim($raw), '{') && ! str_starts_with(trim($raw), '[')) {
            return trim($raw);
        }

        return null;
    }

    public function fillAlasanTidakBerangkat(?string $alasan): array
    {
        $payload = $this->getKeteranganPayload();
        $payload['alasan_tidak_berangkat'] = trim((string) $alasan);
        $this->keterangan = $payload;

        return $payload;
    }

    public function getKeteranganPayload(): array
    {
        $value = $this->keterangan;
        if (is_array($value)) {
            return $value;
        }

        $raw = $this->getRawOriginal('keterangan');
        if (! is_string($raw) || trim($raw) === '') {
            return [];
        }

        $decoded = json_decode($raw, true);

        return is_array($decoded) ? $decoded : [];
    }

    public function getSpdPayload(): array
    {
        $spd = $this->getKeteranganPayload()['spd'] ?? [];

        return [
            'no' => trim((string) ($spd['no'] ?? '')),
            'tgl' => trim((string) ($spd['tgl'] ?? '')),
            'created_at' => trim((string) ($spd['created_at'] ?? '')),
            'updated_at' => trim((string) ($spd['updated_at'] ?? '')),
        ];
    }

    public function fillSpdPayload(string $no, string $tgl): array
    {
        $payload = $this->getKeteranganPayload();
        $existing = $this->getSpdPayload();
        $now = Carbon::now()->format('Y-m-d H:i:s');

        $payload['spd'] = [
            'no' => trim($no),
            'tgl' => trim($tgl),
            'created_at' => $existing['created_at'] !== '' ? $existing['created_at'] : $now,
            'updated_at' => $now,
        ];

        $this->keterangan = $payload;

        return $payload['spd'];
    }

    public function suratTugas()
    {
        return $this->belongsTo(PerjadinSuratTugas::class, 'surat_tugas_id');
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

    /**
     * Resolusi relasi Stakeholder termasuk fallback format STK-{id} jika NIP kosong.
     */
    public function resolveStakeholder(): ?Stakeholder
    {
        if ($this->relationLoaded('stakeholder') && $this->getRelation('stakeholder')) {
            return $this->getRelation('stakeholder');
        }

        if ($this->stakeholder) {
            return $this->stakeholder;
        }

        $nipNik = (string) ($this->nip_nik ?? '');
        if (str_starts_with($nipNik, 'STK-')) {
            return Stakeholder::find((int) substr($nipNik, 4));
        }

        return null;
    }

    /**
     * Resolusi nama pelaksana untuk tipe Organik, Mitra, maupun Stakeholder.
     */
    public function resolveNama(): string
    {
        $tipeLower = strtolower(trim((string) ($this->tipe_pelaksana ?? '')));

        if ($tipeLower === 'stakeholder') {
            $stk = $this->resolveStakeholder();
            if ($stk) {
                return trim((string) ($stk->nama_gelar ?? '')) ?: (trim((string) ($stk->nama ?? '')) ?: '-');
            }
        }

        if ($tipeLower === 'mitra' && $this->mitra) {
            return trim((string) ($this->mitra->nama ?? '')) ?: '-';
        }

        if ($this->pegawai) {
            return trim((string) ($this->pegawai->nama_gelar ?? '')) ?: (trim((string) ($this->pegawai->nama ?? '')) ?: '-');
        }

        if ($this->mitra) {
            return trim((string) ($this->mitra->nama ?? '')) ?: '-';
        }

        $stk = $this->resolveStakeholder();
        if ($stk) {
            return trim((string) ($stk->nama_gelar ?? '')) ?: (trim((string) ($stk->nama ?? '')) ?: '-');
        }

        return '-';
    }

    public function satuanKerjaSnapshot()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function rincianBiaya()
    {
        return $this->hasOne(PerjadinRincianBiaya::class, 'pelaksana_id');
    }
}
