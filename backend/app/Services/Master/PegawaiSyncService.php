<?php

namespace App\Services\Master;

use App\Models\Pegawai;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Service Layer untuk sinkronisasi data Pegawai secara massal dari sumber eksternal (API Wawai).
 */
class PegawaiSyncService
{
    /**
     * Sinkronisasi daftar pegawai massal dalam satu transaksi database.
     */
    public function sync(array $allRows): array
    {
        @set_time_limit(600);
        ini_set('memory_limit', '512M');

        $totalSource = count($allRows);
        if ($totalSource === 0) {
            return ['status' => 'success', 'created' => 0, 'updated' => 0, 'skipped' => 0, 'total_source' => 0];
        }

        DB::beginTransaction();
        try {
            $validSatkerKodes = DB::table('satuan_kerjas')->pluck('kode')->flip()->all();
            $nips = collect($allRows)
                ->map(fn ($r) => trim((string) ($r['nip_baru'] ?? $r['nip'] ?? '')))
                ->filter()
                ->unique()
                ->values()
                ->all();

            // Preload pegawai eksisting sekaligus untuk mencegah query N+1
            $existingByNip = ! empty($nips)
                ? Pegawai::whereIn('nip_baru', $nips)->get()->keyBy('nip_baru')
                : collect();

            $created = 0;
            $updated = 0;
            $skipped = 0;
            $errors = [];

            foreach ($allRows as $idx => $row) {
                try {
                    $result = $this->syncSingleRow($row, $validSatkerKodes, $existingByNip);
                    if ($result === 'created') {
                        $created++;
                    } elseif ($result === 'updated') {
                        $updated++;
                    } else {
                        $skipped++;
                        if (is_string($result) && $result !== 'skipped') {
                            $errors[] = 'Baris '.($idx + 1).': '.$result;
                        }
                    }
                } catch (\Throwable $e) {
                    $skipped++;
                    $errors[] = 'Baris '.($idx + 1).': '.$e->getMessage();
                }
            }

            DB::commit();

            return [
                'status' => 'success',
                'created' => $created,
                'updated' => $updated,
                'skipped' => $skipped,
                'total_source' => $totalSource,
                'errors' => count($errors) ? array_slice($errors, 0, 50) : null,
            ];
        } catch (\Throwable $e) {
            DB::rollBack();
            Log::error('PegawaiSyncService::sync gagal: '.$e->getMessage());
            throw $e;
        }
    }

    private function syncSingleRow(array $row, array $validSatkerKodes, $existingByNip): string
    {
        $nipBaru = trim((string) ($row['nip_baru'] ?? $row['nip'] ?? ''));
        if ($nipBaru === '') {
            return 'skipped';
        }

        $namaTanpaGelar = trim((string) ($row['nama_tanpa_gelar'] ?? $row['nama'] ?? $row['nama_lengkap'] ?? ''));
        $namaDenganGelar = trim((string) ($row['nama_gelar'] ?? $row['nama_dengan_gelar'] ?? $row['nama_lengkap_gelar'] ?? ''));
        if ($namaDenganGelar === '' && ! empty($row['nama'])) {
            $namaDenganGelar = trim((string) $row['nama']);
        }
        if ($namaTanpaGelar === '' && $namaDenganGelar !== '') {
            $namaTanpaGelar = $namaDenganGelar;
        }
        if ($namaTanpaGelar === '') {
            return 'nama dan nip_baru kosong';
        }

        $satkerKode = trim((string) ($row['satuan_kerja_kode'] ?? $row['kode_satker'] ?? $row['satker'] ?? ''));
        if ($satkerKode === '' || ! isset($validSatkerKodes[$satkerKode])) {
            $satkerKode = null;
        }

        $existing = $existingByNip->get($nipBaru);
        $commonPayload = [
            'nama' => $namaTanpaGelar,
            'nama_gelar' => $namaDenganGelar !== '' ? $namaDenganGelar : null,
            'satuan_kerja_kode' => $satkerKode,
            'golongan' => trim((string) ($row['golongan'] ?? '')) ?: null,
            'pangkat' => trim((string) ($row['pangkat'] ?? '')) ?: null,
            'jabatan' => trim((string) ($row['nama_jabatan'] ?? $row['jabatan'] ?? '')) ?: null,
        ];

        if ($existing) {
            $changed = false;
            foreach ($commonPayload as $k => $v) {
                if ($existing->$k !== $v) {
                    $changed = true;
                    break;
                }
            }
            if (! $changed) {
                return 'skipped';
            }
            $existing->update($commonPayload);

            return 'updated';
        }

        $emailBps = trim((string) ($row['email_bps'] ?? '')) ?: strtolower($nipBaru).'@pegawai.local';
        $createdPegawai = Pegawai::create(array_merge($commonPayload, [
            'nip_baru' => $nipBaru,
            'nip_lama' => trim((string) ($row['nip_lama'] ?? '')) ?: null,
            'jenis_kelamin' => strtoupper(trim((string) ($row['jenis_kelamin'] ?? 'L'))),
            'email_bps' => $this->makeUniqueEmailBps($emailBps),
            'email_personal' => trim((string) ($row['email_personal'] ?? '')) ?: null,
            'nomor_hp' => trim((string) ($row['nomor_hp'] ?? '')) ?: null,
            'status' => true,
            'slug' => Str::uuid(),
        ]));
        $existingByNip->put($nipBaru, $createdPegawai);

        return 'created';
    }

    /**
     * Pastikan email_bps unik agar tidak melanggar constraint unique index.
     */
    private function makeUniqueEmailBps(string $email): string
    {
        $base = $email;
        $i = 1;
        while (DB::table('pegawais')->where('email_bps', $base)->exists()) {
            if (str_contains($email, '@')) {
                [$name, $domain] = explode('@', $email, 2);
                $base = $name.'_'.$i.'@'.$domain;
            } else {
                $base = $email.'_'.$i;
            }
            $i++;
            if ($i > 1000) {
                break;
            }
        }

        return $base;
    }
}
