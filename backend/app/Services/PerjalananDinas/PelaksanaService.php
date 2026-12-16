<?php

namespace App\Services\PerjalananDinas;

use App\Models\Mitra;
use App\Models\Pegawai;
use App\Models\PerjadinPelaksana;
use App\Models\Stakeholder;
use App\Support\RoleGroups;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Service PelaksanaService
 * Menangani sinkronisasi pelaksana perjalanan dinas (Organik dan Mitra) serta data SPD
 */
class PelaksanaService
{
    /**
     * Memeriksa otorisasi pengelolaan SPD
     */
    public function canManageSpd($user): bool
    {
        return RoleGroups::hasGroup($user, 'rincian_biaya_bypass');
    }

    /**
     * Memeriksa otorisasi pembaruan kehadiran pelaksana
     */
    public function canUpdateAttendance($user, PerjadinPelaksana $pelaksana): bool
    {
        if (!$user) {
            return false;
        }

        if (RoleGroups::hasGroup($user, 'perjadin_attendance_manager')) {
            return true;
        }

        if ($pelaksana->nip_nik && $pelaksana->tipe_pelaksana === 'Organik') {
            if ($user->nip_baru && $user->nip_baru === $pelaksana->nip_nik) {
                return true;
            }
        }

        if ($user->nip_baru) {
            $pelaksana->load('suratTugas.pelaksanas');
            if ($pelaksana->suratTugas && $pelaksana->suratTugas->pelaksanas) {
                return $pelaksana->suratTugas->pelaksanas->contains(function ($p) use ($user) {
                    return $p->nip_nik === $user->nip_baru
                        && strtolower($p->tipe_pelaksana) === 'organik';
                });
            }
        }

        return false;
    }

    /**
     * Sinkronisasi daftar pelaksana surat tugas (Organik, Mitra, dan Stakeholder)
     */
    public function syncPelaksana($suratTugasId, array $pegawaiList, array $mitraList, array $stakeholderList = []): array
    {
        return DB::transaction(function () use ($suratTugasId, $pegawaiList, $mitraList, $stakeholderList) {
            PerjadinPelaksana::where('surat_tugas_id', $suratTugasId)->delete();

            if (empty($pegawaiList) && empty($mitraList) && empty($stakeholderList)) {
                return [];
            }

            $saved = [];

            // Preload Pegawai, Mitra, dan Stakeholder sekaligus untuk mencegah N+1 query
            $pegawaiIds = collect($pegawaiList)->pluck('pegawai_id')->filter()->unique()->values()->all();
            $pegawaiMap = ! empty($pegawaiIds) ? Pegawai::whereIn('id', $pegawaiIds)->get()->keyBy('id') : collect();

            $mitraIds = collect($mitraList)->pluck('mitra_id')->filter()->unique()->values()->all();
            $mitraMap = ! empty($mitraIds) ? Mitra::whereIn('id', $mitraIds)->get()->keyBy('id') : collect();

            $stakeholderIds = collect($stakeholderList)->pluck('stakeholder_id')->filter()->unique()->values()->all();
            $stakeholderMap = ! empty($stakeholderIds) ? Stakeholder::whereIn('id', $stakeholderIds)->get()->keyBy('id') : collect();

            // Proses Pegawai Organik
            foreach ($pegawaiList as $p) {
                $pegawai = $pegawaiMap->get($p['pegawai_id']);
                $saved[] = PerjadinPelaksana::updateOrCreate(
                    [
                        'surat_tugas_id' => $suratTugasId,
                        'nip_nik' => $pegawai ? $pegawai->nip_baru : null,
                        'tipe_pelaksana' => 'Organik',
                    ],
                    [
                        'jabatan' => $pegawai ? $pegawai->jabatan : null,
                        'pangkat_golongan' => $pegawai ? $pegawai->pangkat . ' (' . $pegawai->golongan . ')' : null,
                        'satuan_kerja_kode' => $pegawai ? $pegawai->satuan_kerja_kode : null,
                        'status_kehadiran' => $p['status_kehadiran'] ?? 0,
                        'is_ketua_tim' => $p['is_ketua_tim'] ?? false,
                    ]
                );
            }

            // Proses Mitra
            foreach ($mitraList as $m) {
                $mitra = $mitraMap->get($m['mitra_id']);
                $saved[] = PerjadinPelaksana::updateOrCreate(
                    [
                        'surat_tugas_id' => $suratTugasId,
                        'nip_nik' => $mitra ? $mitra->nik_nip : null,
                        'tipe_pelaksana' => 'Mitra',
                    ],
                    [
                        'status_kehadiran' => $m['status_kehadiran'] ?? 0,
                        'is_ketua_tim' => $m['is_ketua_tim'] ?? false,
                    ]
                );
            }

            // Proses Stakeholder
            foreach ($stakeholderList as $s) {
                $stakeholder = $stakeholderMap->get($s['stakeholder_id']);
                $nipNik = $stakeholder?->nip ?: ($stakeholder ? 'STK-' . $stakeholder->id : null);
                $saved[] = PerjadinPelaksana::updateOrCreate(
                    [
                        'surat_tugas_id' => $suratTugasId,
                        'nip_nik' => $nipNik,
                        'tipe_pelaksana' => 'Stakeholder',
                    ],
                    [
                        'jabatan' => $stakeholder?->jabatan,
                        'pangkat_golongan' => $stakeholder?->golongan_pangkat,
                        'status_kehadiran' => $s['status_kehadiran'] ?? 0,
                        'is_ketua_tim' => $s['is_ketua_tim'] ?? false,
                    ]
                );
            }

            return $saved;
        });
    }

    /**
     * Update data kehadiran dan alasan pelaksana
     */
    public function updatePelaksana(PerjadinPelaksana $pelaksana, array $data): PerjadinPelaksana
    {
        if (isset($data['status_kehadiran'])) {
            $pelaksana->status_kehadiran = (bool) $data['status_kehadiran'];
        }

        if (isset($data['is_ketua_tim'])) {
            $pelaksana->is_ketua_tim = (bool) $data['is_ketua_tim'];
        }

        if (!empty($data['alasan']) || !empty($data['keterangan'])) {
            $alasan = $data['alasan'] ?? $data['keterangan'];
            if (is_string($alasan)) {
                $pelaksana->fillAlasanTidakBerangkat($alasan);
            } elseif (is_array($alasan)) {
                $payload = array_merge($pelaksana->getKeteranganPayload(), $alasan);
                $pelaksana->keterangan = $payload;
            }
        }

        $pelaksana->save();
        return $pelaksana;
    }

    /**
     * Simpan nomor dan tanggal SPD pelaksana
     */
    public function saveSpd(PerjadinPelaksana $pelaksana, string $no, string $tgl): PerjadinPelaksana
    {
        $normalizedDate = Carbon::parse($tgl)->format('Y-m-d');
        $pelaksana->fillSpdPayload($no, $normalizedDate);
        $pelaksana->save();
        return $pelaksana;
    }
}
