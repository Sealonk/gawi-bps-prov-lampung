<?php

namespace App\Services\PerjalananDinas;

use App\Imports\SuratTugasImport;
use App\Models\Mitra;
use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinSuratTugas;
use App\Models\PerjadinSuratTugasAddition;
use App\Models\Stakeholder;
use App\Services\UploaderStorageService;
use App\Support\RoleGroups;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;

/**
 * Service Layer untuk operasi mutasi (simpan, ubah, hapus, unggah file, dan import Excel)
 * pada entitas Surat Tugas Perjalanan Dinas.
 */
class SuratTugasMutationService
{
    protected PelaksanaParserService $parser;

    protected UploaderStorageService $uploader;

    public function __construct(?PelaksanaParserService $parser = null, ?UploaderStorageService $uploader = null)
    {
        $this->parser = $parser ?? new PelaksanaParserService;
        $this->uploader = $uploader ?? app(UploaderStorageService::class);
    }

    /**
     * Simpan Surat Tugas baru beserta data tambahan dan draft laporan (jika beranggaran).
     */
    public function store(array $data, $user, $fileSuratTugas = null): PerjadinSuratTugas
    {
        $data['no_surat'] = $this->parser->formatSuratTugasNoSurat(
            $data['no_surat'] ?? null,
            $data['satuan_kerja_kode'] ?? null,
            $data['tgl_surat'] ?? null
        );
        $data['slug'] = (string) Str::uuid();
        $data['public_token'] = Str::random(32);

        if (PerjadinSuratTugas::where('no_surat', $data['no_surat'])->exists()) {
            throw new \InvalidArgumentException('Nomor surat sudah digunakan.');
        }

        if ($user && $user->nip_baru) {
            $data['pembuat_nip_baru'] = $user->nip_baru;
        }

        $data['output_kegiatan'] = $data['output_kegiatan'] ?? '-';

        if ($fileSuratTugas) {
            $tahun = ! empty($data['tgl_surat']) ? Carbon::parse($data['tgl_surat'])->format('Y') : date('Y');
            $data['file_path'] = $this->storeSuratFile(
                $fileSuratTugas,
                $data['no_surat'],
                $data['satuan_kerja_kode'] ?? ($user?->satuan_kerja_kode ?? '0000'),
                $tahun
            );
        }

        $menimbang = $data['menimbang'] ?? null;
        $mengingat = $data['mengingat'] ?? null;
        unset($data['file_surat_tugas'], $data['menimbang'], $data['mengingat']);

        return DB::transaction(function () use ($data, $menimbang, $mengingat) {
            $tglSurat = Carbon::parse($data['tgl_surat']);
            $now = Carbon::now();
            $timestamp = $tglSurat->copy()->setTime($now->hour, $now->minute, $now->second);

            $suratTugas = new PerjadinSuratTugas($data);
            $suratTugas->created_at = $timestamp;
            $suratTugas->updated_at = $timestamp;
            $suratTugas->save();

            $this->upsertAddition($suratTugas->id, $menimbang, $mengingat);

            if (! empty($suratTugas->sumber_anggaran) && ! empty($suratTugas->kode_anggaran)) {
                PerjadinLaporan::create([
                    'surat_tugas_id' => $suratTugas->id,
                    'slug' => (string) Str::uuid(),
                    'status_laporan' => 'draft',
                ]);
            }

            return $suratTugas;
        });
    }

    /**
     * Perbarui data Surat Tugas, file PDF, data tambahan, dan daftar pelaksana.
     */
    public function update(PerjadinSuratTugas $suratTugas, array $data, $user, $fileSuratTugas = null): PerjadinSuratTugas
    {
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_manager');
        $userNipBaru = $user?->nip_baru ?? $user?->pegawai?->nip_baru;

        if (! $isAdmin && (! $userNipBaru || (string) $suratTugas->pembuat_nip_baru !== (string) $userNipBaru)) {
            throw new \DomainException('Forbidden');
        }

        if (! $isAdmin && $suratTugas->laporan && $suratTugas->laporan->status_laporan === 'finish') {
            throw new \LogicException('Surat Tugas cannot be edited because linked Laporan is already finished');
        }

        if (array_key_exists('no_surat', $data) || array_key_exists('tgl_surat', $data) || array_key_exists('satuan_kerja_kode', $data)) {
            $data['no_surat'] = $this->parser->formatSuratTugasNoSurat(
                $data['no_surat'] ?? $suratTugas->no_surat,
                $data['satuan_kerja_kode'] ?? $suratTugas->satuan_kerja_kode,
                $data['tgl_surat'] ?? $suratTugas->tgl_surat
            );

            $exists = PerjadinSuratTugas::where('no_surat', $data['no_surat'])
                ->where('id', '!=', $suratTugas->id)
                ->exists();

            if ($exists) {
                throw new \InvalidArgumentException('Nomor surat sudah digunakan.');
            }
        }

        return DB::transaction(function () use ($suratTugas, $data, $fileSuratTugas) {
            if ($fileSuratTugas) {
                $this->deleteStoredFile($suratTugas->file_path);
                $data['file_path'] = $this->storeSuratFile($fileSuratTugas, $data['no_surat'] ?? $suratTugas->no_surat);
            }

            $rawPelaksana = $data['pelaksana'] ?? null;
            $menimbang = $data['menimbang'] ?? null;
            $mengingat = $data['mengingat'] ?? null;
            unset($data['file_surat_tugas'], $data['menimbang'], $data['mengingat'], $data['pelaksana']);

            $suratTugas->update($data);
            $this->upsertAddition($suratTugas->id, $menimbang, $mengingat);

            if ($rawPelaksana !== null) {
                $this->syncPelaksanas($suratTugas, $rawPelaksana);
            }

            return $suratTugas->load(['addition', 'pelaksanas']);
        });
    }

    /**
     * Hapus Surat Tugas beserta berkas PDF yang tersimpan di storage.
     */
    public function destroy(PerjadinSuratTugas $suratTugas, $user): bool
    {
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_destroy_admin');
        if (! $isAdmin && $suratTugas->laporan && $suratTugas->laporan->status_laporan === 'finish') {
            throw new \LogicException('Surat Tugas cannot be deleted because linked Laporan is already finished');
        }

        $this->deleteStoredFile($suratTugas->file_path);

        return (bool) $suratTugas->delete();
    }

    /**
     * Unggah file PDF E-TTD untuk Surat Tugas yang sudah ada.
     */
    public function uploadFile(PerjadinSuratTugas $suratTugas, $file): PerjadinSuratTugas
    {
        $this->deleteStoredFile($suratTugas->file_path);
        $noSurat = $suratTugas->no_surat ?: ('surat-tugas-'.$suratTugas->id);
        $suratTugas->file_path = $this->storeSuratFile($file, $noSurat);
        $suratTugas->save();

        return $suratTugas;
    }

    /**
     * Import data Surat Tugas secara massal melalui file Excel dalam satu transaksi database.
     */
    public function importExcel($file): array
    {
        DB::beginTransaction();
        try {
            $import = new SuratTugasImport;
            Excel::import($import, $file);

            if (count($import->errors) > 0) {
                DB::rollBack();

                return [
                    'success' => false,
                    'code' => 422,
                    'message' => 'Gagal import data. Terdapat kesalahan validasi.',
                    'errors' => $import->errors,
                ];
            }

            DB::commit();

            return [
                'success' => true,
                'message' => 'Import berhasil. '.$import->importedCount.' data diproses.',
            ];
        } catch (\Throwable $e) {
            DB::rollBack();

            return [
                'success' => false,
                'code' => 500,
                'message' => 'Gagal import data: '.$e->getMessage(),
            ];
        }
    }

    private function upsertAddition(int|string $suratTugasId, $menimbang, $mengingat): void
    {
        $payload = [];
        if ($menimbang !== null) {
            $payload['menimbang'] = $menimbang;
        }
        if ($mengingat !== null) {
            $payload['mengingat'] = is_array($mengingat) ? json_encode($mengingat) : $mengingat;
        }

        if (empty($payload)) {
            return;
        }

        $addition = PerjadinSuratTugasAddition::firstOrNew(['surat_tugas_id' => $suratTugasId]);
        $addition->fill($payload);
        $addition->save();
    }

    /**
     * Sinkronkan pelaksana Surat Tugas dengan preload Pegawai & Mitra untuk mencegah N+1.
     */
    private function syncPelaksanas(PerjadinSuratTugas $suratTugas, $rawPelaksana): void
    {
        $parsed = $this->parser->parsePelaksanaInput($rawPelaksana);
        if (! $parsed) {
            return;
        }

        PerjadinPelaksana::where('surat_tugas_id', $suratTugas->id)->delete();
        $hasPembebanan = ! empty($suratTugas->sumber_anggaran) || ! empty($suratTugas->kode_anggaran);
        $defaultStatus = $hasPembebanan ? 0 : 1;

        $pegawaiIds = collect($parsed['pegawai'] ?? [])->pluck('pegawai_id')->filter()->unique()->values()->all();
        $pegawaiMap = ! empty($pegawaiIds) ? Pegawai::whereIn('id', $pegawaiIds)->get()->keyBy('id') : collect();

        foreach ($parsed['pegawai'] ?? [] as $p) {
            $pegawai = $pegawaiMap->get($p['pegawai_id']);
            PerjadinPelaksana::create([
                'surat_tugas_id' => $suratTugas->id,
                'nip_nik' => $pegawai ? $pegawai->nip_baru : null,
                'tipe_pelaksana' => 'Organik',
                'jabatan' => $pegawai ? $pegawai->jabatan : null,
                'pangkat_golongan' => $pegawai ? $pegawai->pangkat.' ('.$pegawai->golongan.')' : null,
                'satuan_kerja_kode' => $pegawai ? $pegawai->satuan_kerja_kode : null,
                'is_ketua_tim' => $p['is_ketua_tim'] ?? false,
                'status_kehadiran' => $defaultStatus,
            ]);
        }

        $mitraIds = collect($parsed['mitra'] ?? [])->pluck('mitra_id')->filter()->unique()->values()->all();
        $mitraMap = ! empty($mitraIds) ? Mitra::whereIn('id', $mitraIds)->get()->keyBy('id') : collect();

        foreach ($parsed['mitra'] ?? [] as $m) {
            $mitra = $mitraMap->get($m['mitra_id']);
            PerjadinPelaksana::create([
                'surat_tugas_id' => $suratTugas->id,
                'nip_nik' => $mitra ? $mitra->nik_nip : null,
                'tipe_pelaksana' => 'Mitra',
                'is_ketua_tim' => $m['is_ketua_tim'] ?? false,
                'status_kehadiran' => $defaultStatus,
            ]);
        }

        $stakeholderIds = collect($parsed['stakeholder'] ?? [])->pluck('stakeholder_id')->filter()->unique()->values()->all();
        $stakeholderMap = ! empty($stakeholderIds) ? Stakeholder::whereIn('id', $stakeholderIds)->get()->keyBy('id') : collect();

        foreach ($parsed['stakeholder'] ?? [] as $s) {
            $stakeholder = $stakeholderMap->get($s['stakeholder_id']);
            PerjadinPelaksana::create([
                'surat_tugas_id' => $suratTugas->id,
                'nip_nik' => $stakeholder?->nip ?: ($stakeholder ? 'STK-'.$stakeholder->id : null),
                'tipe_pelaksana' => 'Stakeholder',
                'jabatan' => $stakeholder?->jabatan,
                'pangkat_golongan' => $stakeholder?->golongan_pangkat,
                'is_ketua_tim' => $s['is_ketua_tim'] ?? false,
                'status_kehadiran' => $defaultStatus,
            ]);
        }
    }

    private function storeSuratFile($file, string $noSurat, ?string $satkerKode = null, ?string $tahun = null): string
    {
        $extension = $file->getClientOriginalExtension() ?: 'pdf';
        $safeNoSurat = str_replace(['/', '\\'], '-', $noSurat);
        $filename = 'Surat-Tugas_'.$safeNoSurat.'.'.$extension;

        return $this->uploader->upload(
            $file,
            'penugasan/surat-tugas',
            $satkerKode,
            $tahun ?: date('Y'),
            $filename
        );
    }

    private function deleteStoredFile(?string $path): void
    {
        if ($path) {
            $this->uploader->delete($path);
        }
    }
}
