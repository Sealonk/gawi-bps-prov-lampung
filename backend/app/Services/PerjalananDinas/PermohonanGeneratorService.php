<?php

namespace App\Services\PerjalananDinas;

use App\Models\Mitra;
use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinPermohonan;
use App\Models\PerjadinPermohonanPelaksana;
use App\Models\PerjadinSuratTugas;
use App\Models\PerjadinSuratTugasAddition;
use App\Models\Stakeholder;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Service Layer untuk pembuatan (generate) dan sinkronisasi Surat Tugas
 * serta penyimpanan pelaksana dari Permohonan Surat Tugas.
 */
class PermohonanGeneratorService
{
    protected PelaksanaParserService $parser;

    public function __construct(?PelaksanaParserService $parser = null)
    {
        $this->parser = $parser ?? new PelaksanaParserService;
    }

    /**
     * Generate satu atau beberapa Surat Tugas dari permohonan yang telah disetujui.
     */
    public function generateSuratTugas(PerjadinPermohonan $permohonan, array $input, ?string $executorNipBaru, callable $logStatus): array
    {
        return DB::transaction(function () use ($permohonan, $input, $executorNipBaru, $logStatus) {
            $tglSurat = Carbon::parse($input['tgl_surat']);
            $groups = $this->groupPelaksanasForGeneration($permohonan->pelaksanas);

            $noSuratList = PerjadinSuratTugas::where('satuan_kerja_kode', $permohonan->satuan_kerja_kode)
                ->whereYear('tgl_surat', $tglSurat->year)
                ->pluck('no_surat');

            $sequence = $this->parser->extractMaxSequence($noSuratList, $tglSurat->year)['max_number'];
            $createdSurats = [];

            foreach ($groups as $group) {
                $sequence++;
                $noSurat = $this->parser->generateNoSuratFromSequence(
                    $permohonan->satuanKerja?->kode,
                    $tglSurat,
                    $sequence
                );

                $surat = $this->createSuratTugasFromGroup($permohonan, $input, $group, $tglSurat, $noSurat);
                $createdSurats[] = $surat;
            }

            $permohonan->status = 'created';
            if (! empty($input['menimbang'])) {
                $permohonan->menimbang = $input['menimbang'];
            }
            if (isset($input['mengingat'])) {
                $permohonan->mengingat = is_array($input['mengingat']) ? json_encode($input['mengingat']) : $input['mengingat'];
            }
            if ($executorNipBaru) {
                $permohonan->generated_by_nip_baru = $executorNipBaru;
            }
            $permohonan->generated_at = Carbon::now();
            $permohonan->save();

            $logStatus($permohonan->id, 'generate', $executorNipBaru);

            return $createdSurats;
        });
    }

    /**
     * Sinkronkan perubahan data permohonan ke seluruh Surat Tugas terkait yang sudah terbit.
     */
    public function syncLinkedSuratTugas(PerjadinPermohonan $permohonan): void
    {
        $suratTugasList = PerjadinSuratTugas::where('permohonan_id', $permohonan->id)->get();
        if ($suratTugasList->isEmpty()) {
            return;
        }

        $allPermohonanPelaksanas = PerjadinPermohonanPelaksana::where('permohonan_id', $permohonan->id)->get();

        foreach ($suratTugasList as $surat) {
            $surat->update([
                'judul' => $permohonan->judul,
                'tujuan_kegiatan' => $permohonan->tujuan_kegiatan,
                'output_kegiatan' => $permohonan->output_kegiatan,
                'sumber_anggaran' => $permohonan->sumber_anggaran,
                'kode_anggaran' => $permohonan->kode_anggaran,
            ]);

            $addition = PerjadinSuratTugasAddition::firstOrNew(['surat_tugas_id' => $surat->id]);
            $addition->menimbang = $permohonan->menimbang;
            $addition->mengingat = $permohonan->mengingat;
            $addition->save();

            PerjadinPelaksana::where('surat_tugas_id', $surat->id)->delete();

            $matching = $allPermohonanPelaksanas->filter(fn ($pp) => (string) $pp->lokasi_tujuan === (string) $surat->lokasi_tujuan
                && (string) $pp->tgl_berangkat === (string) $surat->tgl_berangkat
                && (string) $pp->tgl_pulang === (string) $surat->tgl_pulang);

            $this->copyPelaksanasToSurat($surat, $matching);
        }
    }

    /**
     * Simpan daftar pelaksana permohonan dengan preload Pegawai & Mitra untuk mencegah N+1.
     */
    public function savePermohonanPelaksanas(int|string $permohonanId, array $parsed): void
    {
        $pegawaiIds = collect($parsed['pegawai'] ?? [])->pluck('pegawai_id')->filter()->unique()->values()->all();
        $pegawaiMap = ! empty($pegawaiIds) ? Pegawai::whereIn('id', $pegawaiIds)->get()->keyBy('id') : collect();

        foreach ($parsed['pegawai'] ?? [] as $p) {
            $pegawai = $pegawaiMap->get($p['pegawai_id']);
            PerjadinPermohonanPelaksana::create([
                'permohonan_id' => $permohonanId,
                'block_index' => $p['block_index'] ?? 0,
                'nip_nik' => $pegawai?->nip_baru,
                'tipe_pelaksana' => 'Organik',
                'jabatan' => $pegawai?->jabatan,
                'pangkat_golongan' => $pegawai ? $pegawai->pangkat.' ('.$pegawai->golongan.')' : null,
                'satuan_kerja_kode' => $pegawai?->satuan_kerja_kode,
                'is_ketua_tim' => $p['is_ketua_tim'] ?? false,
                'tgl_berangkat' => $p['tgl_berangkat'],
                'tgl_pulang' => $p['tgl_pulang'],
                'lokasi_tujuan' => $p['lokasi_tujuan'],
            ]);
        }

        $mitraIds = collect($parsed['mitra'] ?? [])->pluck('mitra_id')->filter()->unique()->values()->all();
        $mitraMap = ! empty($mitraIds) ? Mitra::whereIn('id', $mitraIds)->get()->keyBy('id') : collect();

        foreach ($parsed['mitra'] ?? [] as $m) {
            $mitra = $mitraMap->get($m['mitra_id']);
            PerjadinPermohonanPelaksana::create([
                'permohonan_id' => $permohonanId,
                'block_index' => $m['block_index'] ?? 0,
                'nip_nik' => $mitra?->nik_nip,
                'tipe_pelaksana' => 'Mitra',
                'is_ketua_tim' => $m['is_ketua_tim'] ?? false,
                'tgl_berangkat' => $m['tgl_berangkat'],
                'tgl_pulang' => $m['tgl_pulang'],
                'lokasi_tujuan' => $m['lokasi_tujuan'],
            ]);
        }

        $stakeholderIds = collect($parsed['stakeholder'] ?? [])->pluck('stakeholder_id')->filter()->unique()->values()->all();
        $stakeholderMap = ! empty($stakeholderIds) ? Stakeholder::whereIn('id', $stakeholderIds)->get()->keyBy('id') : collect();

        foreach ($parsed['stakeholder'] ?? [] as $s) {
            $stakeholder = $stakeholderMap->get($s['stakeholder_id']);
            PerjadinPermohonanPelaksana::create([
                'permohonan_id' => $permohonanId,
                'block_index' => $s['block_index'] ?? 0,
                'nip_nik' => $stakeholder?->nip ?: ($stakeholder ? 'STK-'.$stakeholder->id : null),
                'tipe_pelaksana' => 'Stakeholder',
                'jabatan' => $stakeholder?->jabatan,
                'pangkat_golongan' => $stakeholder?->golongan_pangkat,
                'is_ketua_tim' => $s['is_ketua_tim'] ?? false,
                'tgl_berangkat' => $s['tgl_berangkat'],
                'tgl_pulang' => $s['tgl_pulang'],
                'lokasi_tujuan' => $s['lokasi_tujuan'],
            ]);
        }
    }

    private function groupPelaksanasForGeneration($pelaksanas)
    {
        $groupMap = [];
        $groupOrder = [];

        foreach ($pelaksanas as $p) {
            $key = implode('|', [
                $p->block_index ?? 0,
                (string) ($p->tgl_berangkat ?? ''),
                (string) ($p->tgl_pulang ?? ''),
                (string) ($p->lokasi_tujuan ?? ''),
            ]);

            if (! isset($groupMap[$key])) {
                $groupOrder[] = $key;
                $groupMap[$key] = [
                    'lokasi_tujuan' => $p->lokasi_tujuan,
                    'tgl_berangkat' => $p->tgl_berangkat,
                    'tgl_pulang' => $p->tgl_pulang,
                    'items' => [],
                ];
            }
            $groupMap[$key]['items'][] = $p;
        }

        $groups = collect();
        foreach ($groupOrder as $k) {
            if (isset($groupMap[$k])) {
                $groups->push((object) $groupMap[$k]);
            }
        }

        return $groups->sortBy('tgl_berangkat')->values();
    }

    private function createSuratTugasFromGroup(
        PerjadinPermohonan $permohonan,
        array $input,
        object $group,
        Carbon $tglSurat,
        string $noSurat
    ): PerjadinSuratTugas {
        $now = Carbon::now();
        $timestamp = $tglSurat->copy()->setTime($now->hour, $now->minute, $now->second);

        $surat = new PerjadinSuratTugas([
            'satuan_kerja_kode' => $input['satuan_kerja_kode'] ?? $permohonan->satuan_kerja_kode,
            'permohonan_id' => $permohonan->id,
            'slug' => (string) Str::uuid(),
            'no_surat' => $noSurat,
            'tgl_surat' => $tglSurat->toDateString(),
            'judul' => $input['judul'] ?? $permohonan->judul,
            'tujuan_kegiatan' => $input['tujuan_kegiatan'] ?? $permohonan->tujuan_kegiatan,
            'output_kegiatan' => $input['output_kegiatan'] ?? $permohonan->output_kegiatan,
            'lokasi_tujuan' => $group->lokasi_tujuan,
            'tgl_berangkat' => $group->tgl_berangkat,
            'tgl_pulang' => $group->tgl_pulang,
            'sumber_anggaran' => $input['sumber_anggaran'] ?? $permohonan->sumber_anggaran,
            'kode_anggaran' => $input['kode_anggaran'] ?? $permohonan->kode_anggaran,
            'pembuat_nip_baru' => $permohonan->pembuat_nip_baru,
            'status' => true,
        ]);
        $surat->created_at = $timestamp;
        $surat->updated_at = $timestamp;
        $surat->save();

        if (! empty($surat->sumber_anggaran) && ! empty($surat->kode_anggaran)) {
            PerjadinLaporan::create([
                'surat_tugas_id' => $surat->id,
                'slug' => (string) Str::uuid(),
                'status_laporan' => 'draft',
            ]);
        }

        $this->copyPelaksanasToSurat($surat, $group->items);

        return $surat;
    }

    private function copyPelaksanasToSurat(PerjadinSuratTugas $surat, iterable $pelaksanas): void
    {
        $defaultStatus = trim((string) $surat->kode_anggaran) !== '' ? 0 : 1;

        foreach ($pelaksanas as $pp) {
            PerjadinPelaksana::create([
                'surat_tugas_id' => $surat->id,
                'nip_nik' => $pp->nip_nik,
                'tipe_pelaksana' => $pp->tipe_pelaksana,
                'jabatan' => $pp->jabatan,
                'pangkat_golongan' => $pp->pangkat_golongan,
                'satuan_kerja_kode' => $pp->satuan_kerja_kode,
                'is_ketua_tim' => $pp->is_ketua_tim,
                'status_kehadiran' => $defaultStatus,
            ]);
        }
    }
}
