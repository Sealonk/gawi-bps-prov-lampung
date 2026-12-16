<?php

namespace App\Http\Controllers\PerjalananDinas;

use App\Http\Controllers\Controller;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinLaporanFoto;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class LaporanFotoController extends Controller
{
    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'laporan_id' => 'required|exists:perjadin_laporans,id',
            'file' => 'required|image|max:2048', // Max 2MB
            'caption' => 'nullable|string|max:255',
        ]);

        $laporan = PerjadinLaporan::with('suratTugas:id,satuan_kerja_kode,tgl_surat')->withCount('fotos')->find($request->laporan_id);

        if ($laporan->fotos_count >= 4) {
            return response()->json([
                'status' => 'error',
                'message' => 'Maksimal 4 foto dokumentasi per laporan.',
            ], 422);
        }

        $file = $request->file('file');
        $extension = $file->getClientOriginalExtension();
        $filename = 'laporan-'.$request->laporan_id.
            '-foto-'.time().
            '-'.Str::random(6).
            ($extension ? '.'.$extension : '');
        $satkerKode = $laporan->suratTugas?->satuan_kerja_kode ?: '0000';
        $tahun = $laporan->suratTugas?->tgl_surat
            ? \Carbon\Carbon::parse($laporan->suratTugas->tgl_surat)->format('Y')
            : date('Y');
        $path = app(\App\Services\UploaderStorageService::class)->upload(
            $file,
            'perjadin/laporan/foto',
            $satkerKode,
            $tahun,
            $filename
        );

        $foto = PerjadinLaporanFoto::create([
            'laporan_id' => $request->laporan_id,
            'file_path' => $path,
            'caption' => $request->caption,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Foto dokumentasi berhasil diupload',
            'data' => $foto,
        ], 201);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy($id)
    {
        $foto = PerjadinLaporanFoto::find($id);

        if (! $foto) {
            return response()->json([
                'status' => 'error',
                'message' => 'Foto tidak ditemukan',
            ], 404);
        }

        if ($foto->file_path) {
            app(\App\Services\UploaderStorageService::class)->delete($foto->file_path);
        }

        $foto->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Foto dokumentasi berhasil dihapus',
        ]);
    }

    public function view($id)
    {
        $foto = PerjadinLaporanFoto::find($id);

        if (! $foto || ! $foto->file_path) {
            return response()->json([
                'status' => 'error',
                'message' => 'Foto tidak ditemukan',
            ], 404);
        }

        $uploader = app(\App\Services\UploaderStorageService::class);
        if (! $uploader->exists($foto->file_path)) {
            return response()->json([
                'status' => 'error',
                'message' => 'File fisik tidak ditemukan',
            ], 404);
        }

        $filename = basename($foto->file_path);

        return $uploader->readResponse($foto->file_path, $filename);
    }
}
