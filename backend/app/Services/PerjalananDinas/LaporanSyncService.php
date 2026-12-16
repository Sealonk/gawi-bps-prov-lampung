<?php

namespace App\Services\PerjalananDinas;

use App\Models\PerjadinLaporan;
use App\Models\PerjadinLaporanFoto;
use App\Models\PerjadinPelaksana;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Service Layer untuk menyinkronkan data relasi Laporan Perjalanan Dinas:
 * rincian biaya, foto dokumentasi, dan checklist kehadiran pelaksana.
 */
class LaporanSyncService
{
    /**
     * Sinkronkan daftar rincian biaya dan file bukti pembayaran pada laporan.
     */
    public function syncRincianBiayas(PerjadinLaporan $laporan, array $items, array $biayaFiles): void
    {
        $hasAnyId = collect($items)->contains(fn ($i) => is_array($i) && ! empty($i['id']));
        $existingRincian = $hasAnyId
            ? $laporan->rincianBiayas()->get()->keyBy('id')
            : $laporan->rincianBiayas()->orderBy('id')->get()->values();
        $processedIds = [];

        foreach ($items as $idx => $item) {
            if (! is_array($item)) {
                continue;
            }

            $pelaksanaId = $item['pelaksana_id'] ?? null;
            $rincianId = $item['id'] ?? null;
            $jumlah = isset($item['jumlah']) ? (int) $item['jumlah'] : 0;
            $satuan = isset($item['satuan']) ? (float) $item['satuan'] : 0;
            $total = ($jumlah > 0 && $satuan > 0) ? $jumlah * $satuan : ((float) ($item['total'] ?? ($item['biaya'] ?? 0)));

            if (! $pelaksanaId || $total <= 0) {
                continue;
            }

            $existing = $hasAnyId
                ? ($rincianId && isset($existingRincian[$rincianId]) ? $existingRincian[$rincianId] : null)
                : $existingRincian->get($idx);

            $newPaths = $this->storeBuktiFiles($laporan->id, $pelaksanaId, $item['index'] ?? null, $biayaFiles);
            $payload = [
                'pelaksana_id' => $pelaksanaId,
                'jenis_biaya' => $item['jenis'] ?? ($item['jenis_biaya'] ?? null),
                'jumlah' => $jumlah,
                'satuan' => $satuan,
                'biaya' => $total,
                'keterangan' => array_key_exists('keterangan', $item) ? $item['keterangan'] : ($existing ? $existing->keterangan : null),
                'status' => $existing ? (bool) $existing->status : false,
            ];

            if (! empty($newPaths)) {
                $existingPaths = ($existing && $existing->bukti_file) ? (json_decode($existing->bukti_file, true) ?: []) : [];
                if ($existing && ! empty($existingPaths)) {
                    $uploader = app(\App\Services\UploaderStorageService::class);
                    foreach ($existingPaths as $oldPath) {
                        $uploader->delete($oldPath);
                    }
                }
                $payload['bukti_file'] = json_encode($newPaths);
            }

            if ($existing) {
                $existing->update($payload);
                $processedIds[] = $existing->id;
            } else {
                $payload['created_category'] = 'reguler';
                $processedIds[] = $laporan->rincianBiayas()->create($payload)->id;
            }
        }

        $idsToDelete = $hasAnyId
            ? $existingRincian->keys()->diff($processedIds)
            : $existingRincian->pluck('id')->diff($processedIds);

        if ($idsToDelete->isNotEmpty()) {
            $laporan->rincianBiayas()->whereIn('id', $idsToDelete->all())->delete();
        }
    }

    /**
     * Sinkronkan foto dokumentasi laporan (maksimal 4 foto) pada mode managed maupun slot.
     */
    public function syncFotos(PerjadinLaporan $laporan, Request $request): void
    {
        if ($request->has('deleted_foto_ids')) {
            $delIds = $this->decodeJsonArray($request->input('deleted_foto_ids'));
            if (! empty($delIds)) {
                $laporan->fotos()->whereIn('id', $delIds)->get()->each(fn ($foto) => $this->deleteFotoRecord($foto));
            }
        }

        if ($request->has('kept_foto_ids')) {
            $keptIds = $this->decodeJsonArray($request->input('kept_foto_ids'));
            $laporan->fotos()->whereNotIn('id', $keptIds)->get()->each(fn ($foto) => $this->deleteFotoRecord($foto));
        }

        $currentFotos = $laporan->fotos()->orderBy('id')->get();
        while ($currentFotos->count() > 4) {
            $this->deleteFotoRecord($currentFotos->pop());
        }

        if ($request->has('kept_foto_ids') || $request->has('deleted_foto_ids')) {
            $this->syncManagedFotos($laporan, $request, $currentFotos);

            return;
        }

        $this->syncSlotFotos($laporan, $request, $currentFotos);
    }

    /**
     * Sinkronkan status kehadiran pelaksana dan nonaktifkan surat tugas jika semua tidak berangkat.
     */
    public function syncPelaksanaChecklist(PerjadinLaporan $laporan, Request $request): void
    {
        if (! $request->has('pelaksana_checklist')) {
            return;
        }

        $list = $this->decodeJsonArray($request->input('pelaksana_checklist'));
        $ids = collect($list)->pluck('id')->filter()->values()->all();
        $pelaksanaMap = ! empty($ids) ? PerjadinPelaksana::whereIn('id', $ids)->get()->keyBy('id') : collect();
        $allNotDeparted = ! empty($list);

        foreach ($list as $pItem) {
            $pelaksana = ! empty($pItem['id']) ? $pelaksanaMap->get($pItem['id']) : null;
            if (! $pelaksana) {
                continue;
            }

            $hadir = ! empty($pItem['status_kehadiran']);
            if ($hadir) {
                $allNotDeparted = false;
            }
            $pelaksana->status_kehadiran = $hadir ? 1 : 0;

            if (array_key_exists('alasan', $pItem) || array_key_exists('keterangan', $pItem)) {
                $pelaksana->fillAlasanTidakBerangkat($pItem['alasan'] ?? $pItem['keterangan']);
            }
            $pelaksana->save();
        }

        if ($allNotDeparted && $laporan->suratTugas) {
            $laporan->suratTugas->update(['status' => false]);
        }
    }

    /**
     * Unggah kumpulan file bukti biaya baru untuk satu item rincian.
     */
    private function storeBuktiFiles(int|string $laporanId, $pelaksanaId, $index, array $biayaFiles): array
    {
        if ($index === null || ! isset($biayaFiles[$index]) || ! is_array($biayaFiles[$index])) {
            return [];
        }

        $uploader = app(\App\Services\UploaderStorageService::class);
        $laporan = PerjadinLaporan::with('suratTugas:id,satuan_kerja_kode,tgl_surat')->find($laporanId);
        $satkerKode = $laporan?->suratTugas?->satuan_kerja_kode ?: '0000';
        $tahun = $laporan?->suratTugas?->tgl_surat
            ? \Carbon\Carbon::parse($laporan->suratTugas->tgl_surat)->format('Y')
            : date('Y');

        $paths = [];
        foreach ($biayaFiles[$index] as $file) {
            if (! $file) {
                continue;
            }
            $ext = $file->getClientOriginalExtension();
            $fname = 'laporan-'.$laporanId.'-pelaksana-'.$pelaksanaId.'-index-'.$index.'-'.time().'-'.Str::random(6).($ext ? '.'.$ext : '');
            $paths[] = $uploader->upload($file, 'perjadin/laporan/bukti', $satkerKode, $tahun, $fname);
        }

        return $paths;
    }

    /**
     * Sinkronkan foto dokumentasi pada mode manajemen eksplisit (kept/deleted IDs).
     */
    private function syncManagedFotos(PerjadinLaporan $laporan, Request $request, $currentFotos): void
    {
        $incoming = [];
        for ($i = 1; $i <= 4; $i++) {
            if ($request->hasFile("foto_{$i}")) {
                $incoming[] = [
                    'file' => $request->file("foto_{$i}"),
                    'caption' => $request->input("foto_{$i}_caption", ''),
                ];
            }
        }

        if ($currentFotos->count() + count($incoming) > 4) {
            abort(response()->json(['status' => 'error', 'message' => 'Maksimal 4 foto dokumentasi per laporan.'], 422));
        }

        if ($request->has('fotos_meta')) {
            foreach ($this->decodeJsonArray($request->input('fotos_meta')) as $meta) {
                if (! empty($meta['id']) && isset($meta['caption'])) {
                    $laporan->fotos()->where('id', $meta['id'])->update(['caption' => $meta['caption']]);
                }
            }
        }

        foreach ($incoming as $idx => $item) {
            $path = $this->storeFotoFile($laporan->id, $item['file'], $currentFotos->count() + $idx + 1);
            PerjadinLaporanFoto::create([
                'laporan_id' => $laporan->id,
                'file_path' => $path,
                'caption' => $item['caption'],
            ]);
        }
    }

    /**
     * Sinkronkan foto dokumentasi berdasarkan slot indeks 1 sampai 4.
     */
    private function syncSlotFotos(PerjadinLaporan $laporan, Request $request, $currentFotos): void
    {
        for ($i = 1; $i <= 4; $i++) {
            $slot = $currentFotos->get($i - 1);
            if ($request->hasFile("foto_{$i}")) {
                if ($slot && $slot->file_path) {
                    app(\App\Services\UploaderStorageService::class)->delete($slot->file_path);
                }
                $path = $this->storeFotoFile($laporan->id, $request->file("foto_{$i}"), $i);
                $caption = $request->input("foto_{$i}_caption");

                if ($slot) {
                    $slot->update(['file_path' => $path, 'caption' => $caption]);
                } else {
                    PerjadinLaporanFoto::create(['laporan_id' => $laporan->id, 'file_path' => $path, 'caption' => $caption]);
                }
            } elseif ($slot && $request->has("foto_{$i}_caption")) {
                $slot->update(['caption' => $request->input("foto_{$i}_caption")]);
            }
        }
    }

    private function storeFotoFile(int|string $laporanId, $file, int $slotNumber): string
    {
        $uploader = app(\App\Services\UploaderStorageService::class);
        $laporan = PerjadinLaporan::with('suratTugas:id,satuan_kerja_kode,tgl_surat')->find($laporanId);
        $satkerKode = $laporan?->suratTugas?->satuan_kerja_kode ?: '0000';
        $tahun = $laporan?->suratTugas?->tgl_surat
            ? \Carbon\Carbon::parse($laporan->suratTugas->tgl_surat)->format('Y')
            : date('Y');

        $ext = $file->getClientOriginalExtension();
        $name = 'laporan-'.$laporanId."-foto-{$slotNumber}-".time().'-'.Str::random(6).($ext ? '.'.$ext : '');

        return $uploader->upload($file, 'perjadin/laporan/foto', $satkerKode, $tahun, $name);
    }

    private function deleteFotoRecord(PerjadinLaporanFoto $foto): void
    {
        if ($foto->file_path) {
            app(\App\Services\UploaderStorageService::class)->delete($foto->file_path);
        }
        $foto->delete();
    }

    private function decodeJsonArray($raw): array
    {
        if (is_array($raw)) {
            return $raw;
        }

        return json_decode((string) $raw, true) ?: [];
    }
}
