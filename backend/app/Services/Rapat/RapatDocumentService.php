<?php

namespace App\Services\Rapat;

use App\Models\Pegawai;
use App\Models\RapatBooking;
use App\Models\RapatDocument;
use App\Models\RapatTindakLanjut;
use App\Support\RoleGroups;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use ZipArchive;

/**
 * Service Layer: RapatDocumentService
 * 
 * Mengelola berkas dokumen rapat (undangan, presensi, notulen, dokumentasi),
 * penyimpanan draft dokumen, pencatatan tindak lanjut, dan export arsip ZIP.
 */
class RapatDocumentService
{
    public function canSubmitDokumen($user, RapatBooking $booking): bool
    {
        if (!$user) return false;
        if (RoleGroups::hasGroup($user, 'rapat_admin')) return true;

        $userNip = (string) ($user->nip_baru ?? ($user->pegawai->nip_baru ?? ''));
        if ($userNip === '') return false;

        $candidates = [
            (string) ($booking->pembuat_booking_nip_baru ?? ''),
            (string) ($booking->notulis_nip_baru ?? ''),
            (string) ($booking->penanggung_jawab_nip_baru ?? ''),
        ];
        return in_array($userNip, $candidates, true);
    }

    public function submit(RapatBooking $booking, Request $request, $user): array
    {
        $uploaderEmail = (string) ($user->email ?? '');
        $tanggalRapat = $booking->tanggal
            ? (is_string($booking->tanggal) ? Carbon::parse($booking->tanggal) : $booking->tanggal)
            : now();
        $tahun = $tanggalRapat->format('Y');
        $bulan = $tanggalRapat->format('m');
        $folderBase = "rapat/{$tahun}/{$bulan}/{$booking->id}";

        DB::beginTransaction();
        try {
            if ($request->filled('notulensi')) {
                $booking->notulen_content = $request->notulensi;
                $booking->save();
            }

            $this->handleFileUploads($booking, $request, $folderBase, $uploaderEmail);
            $this->handleTindakLanjut($booking, $request->input('tindak_lanjut'));

            $booking->status = $request->status_tindak_lanjut === 'selesai'
                ? RapatBooking::STATUS_SELESAI
                : RapatBooking::STATUS_DOKUMENTASI;
            $booking->save();

            DB::commit();
            return ['success' => true, 'booking' => $booking->load(['documents', 'tindakLanjut'])];
        } catch (\Throwable $e) {
            DB::rollBack();
            return ['success' => false, 'message' => 'Gagal submit: ' . $e->getMessage()];
        }
    }

    public function saveDraft(RapatBooking $booking, Request $request, $user): array
    {
        $uploaderEmail = (string) ($user->email ?? '');
        $tanggalRapat = $booking->tanggal
            ? (is_string($booking->tanggal) ? Carbon::parse($booking->tanggal) : $booking->tanggal)
            : now();
        $tahun = $tanggalRapat->format('Y');
        $bulan = $tanggalRapat->format('m');
        $folderBase = "rapat/{$tahun}/{$bulan}/{$booking->id}";

        DB::beginTransaction();
        try {
            if ($request->filled('notulensi')) {
                $booking->notulen_content = $request->notulensi;
                $booking->save();
            }

            $this->handleFileUploads($booking, $request, $folderBase, $uploaderEmail);
            $this->handleTindakLanjut($booking, $request->input('tindak_lanjut'));

            DB::commit();
            return ['success' => true, 'booking' => $booking->load(['documents', 'tindakLanjut'])];
        } catch (\Throwable $e) {
            DB::rollBack();
            return ['success' => false, 'message' => 'Gagal menyimpan draf: ' . $e->getMessage()];
        }
    }

    private function handleFileUploads(RapatBooking $booking, Request $request, string $folderBase, string $uploaderEmail): void
    {
        $uploader = app(\App\Services\UploaderStorageService::class);
        $satkerKode = $booking->satuan_kerja_kode ?: '0000';
        $tahun = $booking->tanggal ? Carbon::parse($booking->tanggal)->format('Y') : date('Y');
        $prefix = "rapat-{$booking->id}";

        if ($request->hasFile('undangan')) {
            $file = $request->file('undangan');
            $nama = "{$prefix}-1-undangan.pdf";
            $stored = $uploader->upload($file, 'rapat/undangan', $satkerKode, $tahun, $nama);
            RapatDocument::create([
                'rapat_booking_id' => $booking->id,
                'jenis_dokumen' => 'undangan',
                'file_path' => $stored,
                'uploaded_by' => $uploaderEmail,
                'nama_file' => '1-undangan.pdf',
            ]);
        }

        if ($request->hasFile('daftar_hadir')) {
            $file = $request->file('daftar_hadir');
            $nama = "{$prefix}-2-daftar-hadir.pdf";
            $stored = $uploader->upload($file, 'rapat/daftar-hadir', $satkerKode, $tahun, $nama);
            RapatDocument::create([
                'rapat_booking_id' => $booking->id,
                'jenis_dokumen' => 'daftar_hadir',
                'file_path' => $stored,
                'uploaded_by' => $uploaderEmail,
                'nama_file' => '2-daftar-hadir.pdf',
            ]);
        }

        if ($request->hasFile('notulensi_file')) {
            $file = $request->file('notulensi_file');
            $nama = "{$prefix}-3-notulen.pdf";
            $stored = $uploader->upload($file, 'rapat/notulen', $satkerKode, $tahun, $nama);
            RapatDocument::create([
                'rapat_booking_id' => $booking->id,
                'jenis_dokumen' => 'notulensi',
                'file_path' => $stored,
                'uploaded_by' => $uploaderEmail,
                'nama_file' => '3-notulen.pdf',
            ]);
        }

        if ($request->hasFile('dokumentasi')) {
            $files = $request->file('dokumentasi');
            $counter = 1;
            foreach ($files as $file) {
                $namaAsli = '4-dokumentasi'.(count($files) > 1 ? '-'.$counter : '').'.pdf';
                $nama = "{$prefix}-{$namaAsli}";
                $stored = $uploader->upload($file, 'rapat/dokumentasi', $satkerKode, $tahun, $nama);
                RapatDocument::create([
                    'rapat_booking_id' => $booking->id,
                    'jenis_dokumen' => 'dokumentasi',
                    'file_path' => $stored,
                    'uploaded_by' => $uploaderEmail,
                    'nama_file' => $namaAsli,
                ]);
                $counter++;
            }
        }
    }

    private function handleTindakLanjut(RapatBooking $booking, $tindakLanjutList): void
    {
        if (!is_array($tindakLanjutList)) return;

        foreach ($tindakLanjutList as $tl) {
            if (!empty($tl['uraian'])) {
                $nipBaru = $tl['pic_nip_baru'] ?? $tl['penanggung_jawab_nip_baru'] ?? null;
                $namaPj = $tl['penanggung_jawab_nama'] ?? $tl['penanggung_jawab'] ?? null;

                if (empty($namaPj) && !empty($nipBaru)) {
                    $pegawai = Pegawai::where('nip_baru', $nipBaru)->first();
                    if ($pegawai) {
                        $namaPj = $pegawai->nama_gelar ?? $pegawai->nama;
                    }
                }

                $statusIn = $tl['status'] ?? 'proses';
                $tlStatus = $statusIn === 'selesai' ? 'selesai' : 'sedang';
                $progress = $tlStatus === 'selesai' ? 100 : 0;

                RapatTindakLanjut::create([
                    'rapat_booking_id' => $booking->id,
                    'uraian' => $tl['uraian'],
                    'pic_nip_baru' => $nipBaru,
                    'status' => $tlStatus,
                    'progress' => $progress,
                    'catatan' => null,
                ]);
            }
        }
    }

    public function downloadDokumenZip(RapatBooking $booking): ?string
    {
        $documents = RapatDocument::where('rapat_booking_id', $booking->id)->get();
        if ($documents->isEmpty()) return null;

        $zipFileName = 'dokumen_rapat_' . Str::slug($booking->nama_kegiatan) . '_' . date('Ymd_His') . '.zip';
        $tempDir = storage_path('app/temp');
        if (!file_exists($tempDir)) {
            mkdir($tempDir, 0755, true);
        }
        $tempZipPath = $tempDir . '/' . $zipFileName;

        $zip = new ZipArchive();
        if ($zip->open($tempZipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            return null;
        }

        $uploader = app(\App\Services\UploaderStorageService::class);
        foreach ($documents as $doc) {
            $fileContent = $uploader->getContents($doc->file_path);
            if ($fileContent !== null) {
                $ext = pathinfo($doc->file_path, PATHINFO_EXTENSION);
                $entryName = Str::slug($doc->jenis_dokumen).'_'.$doc->id.'.'.$ext;
                $zip->addFromString($entryName, $fileContent);
            }
        }
        $zip->close();

        return $tempZipPath;
    }
}
