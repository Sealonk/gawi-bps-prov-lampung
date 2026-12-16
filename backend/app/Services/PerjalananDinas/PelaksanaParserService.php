<?php

namespace App\Services\PerjalananDinas;

use App\Models\SatuanKerja;
use App\Models\Stakeholder;
use Carbon\Carbon;

/**
 * Service Helper bersama untuk parsing blok pelaksana, pengelompokan pelaksana,
 * serta pemformatan nomor urut Surat Tugas Perjalanan Dinas.
 */
class PelaksanaParserService
{
    /**
     * Format nomor surat tugas ke format baku B-XX/SATKER/KP.650/YYYY.
     */
    public function formatSuratTugasNoSurat(?string $inputNoSurat, ?string $kodeSatker, $tglSurat): ?string
    {
        $raw = trim((string) ($inputNoSurat ?? ''));
        if ($raw === '') {
            return null;
        }

        $year = $tglSurat ? Carbon::parse($tglSurat)->format('Y') : Carbon::now()->format('Y');
        $satkerCode = $this->normalizeSatkerCode($kodeSatker);

        $parts = explode('/', $raw);
        $head = trim((string) ($parts[0] ?? $raw));
        // Hapus prefix "B-" di awal agar nomor sisipan (mis. B-123.a atau 123.a) tetap terjaga
        $sequenceSource = (string) preg_replace('/^B-\s*/i', '', $head);

        if (preg_match('/^(\d+)(.*)$/', $sequenceSource, $matches)) {
            $paddedNumber = str_pad((string) ((int) $matches[1]), 2, '0', STR_PAD_LEFT);
            $suffix = trim($matches[2]);
            $sequence = $paddedNumber.$suffix;
        } else {
            $sequence = trim($sequenceSource);
        }

        return 'B-'.$sequence.'/'.$satkerCode.'/KP.650/'.$year;
    }

    /**
     * Bangun nomor surat tugas dari angka urutan (sequence) secara langsung.
     */
    public function generateNoSuratFromSequence(?string $kodeSatker, Carbon $tglSurat, int $sequence): string
    {
        $year = $tglSurat->format('Y');
        $satkerCode = $this->normalizeSatkerCode($kodeSatker);
        $seqStr = str_pad((string) $sequence, 2, '0', STR_PAD_LEFT);

        return 'B-'.$seqStr.'/'.$satkerCode.'/KP.650/'.$year;
    }

    /**
     * Normalisasi kode satuan kerja menjadi minimal 5 digit sesuai standar penomoran BPS.
     */
    public function normalizeSatkerCode(?string $kodeSatker): string
    {
        $digits = preg_replace('/\D+/', '', (string) ($kodeSatker ?? ''));
        if ($digits === '') {
            return '0000';
        }
        if (strlen($digits) === 4) {
            return $digits.'0';
        }

        return $digits;
    }

    /**
     * Ekstrak nomor urut tertinggi dan nomor surat terakhir dari daftar nomor surat pada tahun tertentu.
     */
    public function extractMaxSequence(iterable $noSuratList, int $year): array
    {
        $maxNumber = 0;
        $lastNoSurat = null;
        $pattern = '/^B-(\d+)[^\/]*\/.+\/KP\.650\/'.$year.'$/';

        foreach ($noSuratList as $noSurat) {
            if (preg_match($pattern, (string) $noSurat, $matches)) {
                $number = (int) $matches[1];
                if ($number > $maxNumber) {
                    $maxNumber = $number;
                    $lastNoSurat = $noSurat;
                }
            }
        }

        return [
            'max_number' => $maxNumber,
            'last_no_surat' => $lastNoSurat,
        ];
    }

    /**
     * Parsing input pelaksana dari form (format array blok maupun format daftar pegawai/mitra).
     */
    public function parsePelaksanaInput($rawPelaksana, bool $resolveSatkerTujuan = false): ?array
    {
        if (! is_array($rawPelaksana) || empty($rawPelaksana)) {
            return null;
        }

        $isArrayOfBlocks = isset($rawPelaksana[0]) && is_array($rawPelaksana[0])
            && (isset($rawPelaksana[0]['pegawai_ids']) || isset($rawPelaksana[0]['mitra_ids']) || isset($rawPelaksana[0]['stakeholder_ids']));

        if (! $isArrayOfBlocks) {
            if ($resolveSatkerTujuan) {
                return null;
            }
            $pegawaiList = $rawPelaksana['pegawai'] ?? [];
            $mitraList = $rawPelaksana['mitra'] ?? [];
            $stakeholderList = $rawPelaksana['stakeholder'] ?? [];

            return (! empty($pegawaiList) || ! empty($mitraList) || ! empty($stakeholderList))
                ? ['pegawai' => $pegawaiList, 'mitra' => $mitraList, 'stakeholder' => $stakeholderList]
                : null;
        }

        // Preload nama Satuan Kerja sekaligus untuk mencegah query N+1 di dalam loop blok
        $satkerNameMap = [];
        if ($resolveSatkerTujuan) {
            $codes = collect($rawPelaksana)
                ->pluck('tujuan_satuan_kerja_kode')
                ->filter()
                ->unique()
                ->values()
                ->all();

            if (! empty($codes)) {
                $satkerNameMap = SatuanKerja::whereIn('kode', $codes)->pluck('nama', 'kode')->all();
            }
        }

        $pegawaiList = [];
        $mitraList = [];
        $stakeholderList = [];

        foreach ($rawPelaksana as $blockIndex => $block) {
            $tglBerangkat = $block['tgl_berangkat'] ?? null;
            $tglPulang = $block['tgl_pulang'] ?? null;
            $lokasiTujuan = $this->resolveBlockLokasiTujuan($block, $resolveSatkerTujuan, $satkerNameMap);
            $ketuaId = $block['ketua_pelaksana_id'] ?? null;
            $blockIsKetua = $block['is_ketua_tim'] ?? false;

            foreach ($block['pegawai_ids'] ?? [] as $pid) {
                $pegawaiList[] = [
                    'pegawai_id' => $pid,
                    'is_ketua_tim' => $blockIsKetua && $ketuaId && (string) $pid === (string) $ketuaId,
                    'tgl_berangkat' => $tglBerangkat,
                    'tgl_pulang' => $tglPulang,
                    'lokasi_tujuan' => $lokasiTujuan,
                    'block_index' => $blockIndex,
                ];
            }

            foreach ($block['mitra_ids'] ?? [] as $mid) {
                $mitraList[] = [
                    'mitra_id' => $mid,
                    'is_ketua_tim' => $blockIsKetua && $ketuaId && (string) $mid === (string) $ketuaId,
                    'tgl_berangkat' => $tglBerangkat,
                    'tgl_pulang' => $tglPulang,
                    'lokasi_tujuan' => $lokasiTujuan,
                    'block_index' => $blockIndex,
                ];
            }

            foreach ($block['stakeholder_ids'] ?? [] as $sid) {
                $stakeholderList[] = [
                    'stakeholder_id' => $sid,
                    'is_ketua_tim' => $blockIsKetua && $ketuaId && (string) $sid === (string) $ketuaId,
                    'tgl_berangkat' => $tglBerangkat,
                    'tgl_pulang' => $tglPulang,
                    'lokasi_tujuan' => $lokasiTujuan,
                    'block_index' => $blockIndex,
                ];
            }
        }

        return (! empty($pegawaiList) || ! empty($mitraList) || ! empty($stakeholderList))
            ? ['pegawai' => $pegawaiList, 'mitra' => $mitraList, 'stakeholder' => $stakeholderList]
            : null;
    }

    /**
     * Kelompokkan koleksi model pelaksana permohonan kembali ke struktur blok form frontend.
     */
    public function groupPelaksanasToBlocks($pelaksanas): array
    {
        if (! $pelaksanas || $pelaksanas->isEmpty()) {
            return [];
        }

        $groups = [];
        $keyOrder = [];

        foreach ($pelaksanas as $p) {
            $bIdxRaw = $p->block_index ?? 0;
            $groupKey = implode('|', [$bIdxRaw, $p->tgl_berangkat ?? '', $p->tgl_pulang ?? '', $p->lokasi_tujuan ?? '']);

            $tipeRaw = $p->tipe_pelaksana ?? 'Organik';
            $isMitra = $tipeRaw === 'Mitra';
            $isStakeholder = $tipeRaw === 'Stakeholder';

            if (! isset($groups[$groupKey])) {
                $keyOrder[] = $groupKey;
                $groups[$groupKey] = [
                    'type' => $isMitra ? 'mitra' : ($isStakeholder ? 'stakeholder' : 'pegawai'),
                    'tipe_pelaksana' => $tipeRaw,
                    'tgl_berangkat' => $p->tgl_berangkat,
                    'tgl_pulang' => $p->tgl_pulang,
                    'lokasi_tujuan' => $p->lokasi_tujuan,
                    'ketua_pelaksana_id' => null,
                    'pegawai_ids' => [],
                    'mitra_ids' => [],
                    'stakeholder_ids' => [],
                    'pelaksana_label' => '',
                    'display_names' => [],
                ];
            }

            if ($isMitra) {
                $id = $p->mitra_id ?? ($p->mitra?->id ?: $p->nip_nik);
                $namaBersih = $p->mitra?->nama ?: ($p->nip_nik ?: '');
                $labelGelar = $namaBersih;
                if ($id) {
                    $groups[$groupKey]['mitra_ids'][] = (string) $id;
                }
            } elseif ($isStakeholder) {
                $stk = $p->stakeholder;
                if (! $stk && is_string($p->nip_nik) && str_starts_with($p->nip_nik, 'STK-')) {
                    $stk = Stakeholder::find((int) substr($p->nip_nik, 4));
                }
                $id = $stk?->id ?: $p->nip_nik;
                $namaBersih = $stk?->nama ?: ($p->nip_nik ?: '');
                $labelGelar = $stk?->nama_gelar ?: $namaBersih;
                if ($id) {
                    $groups[$groupKey]['stakeholder_ids'][] = (string) $id;
                }
            } else {
                $id = $p->pegawai_id ?? ($p->pegawai?->id ?: $p->nip_nik);
                $namaBersih = $p->pegawai?->nama ?: ($p->nip_nik ?: '');
                $labelGelar = $p->pegawai?->nama_gelar ?: $namaBersih;
                if ($id) {
                    $groups[$groupKey]['pegawai_ids'][] = (string) $id;
                }
            }

            if (! empty($p->is_ketua_tim) && $id) {
                $groups[$groupKey]['ketua_pelaksana_id'] = (string) $id;
            }
            if ($namaBersih && ! in_array($namaBersih, $groups[$groupKey]['display_names'], true)) {
                $groups[$groupKey]['display_names'][] = $namaBersih;
            }
            if ($labelGelar) {
                $labels = $groups[$groupKey]['pelaksana_label'] ? explode(', ', $groups[$groupKey]['pelaksana_label']) : [];
                if (! in_array($labelGelar, $labels, true)) {
                    $labels[] = $labelGelar;
                }
                $groups[$groupKey]['pelaksana_label'] = implode(', ', $labels);
            }
        }

        $ordered = [];
        foreach ($keyOrder as $k) {
            if (isset($groups[$k])) {
                $ordered[] = $groups[$k];
            }
        }

        return $ordered;
    }

    private function resolveBlockLokasiTujuan(array $block, bool $resolveSatkerTujuan, array $satkerNameMap): ?string
    {
        if (! $resolveSatkerTujuan) {
            return $block['lokasi_tujuan'] ?? $block['tujuan_lainnya'] ?? null;
        }

        $lokasiTujuan = $block['tujuan_lainnya'] ?? null;
        if (! $lokasiTujuan && ! empty($block['tujuan_satuan_kerja_kode'])) {
            $namaSatker = $satkerNameMap[$block['tujuan_satuan_kerja_kode']] ?? null;
            $lokasiTujuan = $namaSatker ? trim(str_ireplace('BPS', '', $namaSatker)) : null;
        }

        return $lokasiTujuan ?: ($block['lokasi_tujuan'] ?? null);
    }
}
