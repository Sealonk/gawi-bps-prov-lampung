<?php

namespace App\Http\Controllers\Rapat;

use App\Http\Controllers\Controller;
use App\Models\RapatDocument;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class RapatDocumentController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = RapatDocument::with('rapatBooking');

        if ($request->has('rapat_booking_id')) {
            $query->where('rapat_booking_id', $request->rapat_booking_id);
        }

        if ($request->has('jenis_dokumen')) {
            $query->where('jenis_dokumen', $request->jenis_dokumen);
        }

        $perPage = $request->query('per_page', 10);
        $documents = $query->latest()->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $documents,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'rapat_booking_id' => 'required|exists:rapat_bookings,id',
            'jenis_dokumen' => 'required|in:undangan,daftar_hadir,dokumentasi,notulensi',
            'file' => 'required|file|max:10240', // Max 10MB
            'nama_file' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = $request->user();
        $uploaderEmail = (string) ($user->email ?? '');
        if ($uploaderEmail === '') {
            return response()->json([
                'status' => 'error',
                'message' => 'User tidak valid.',
            ], 403);
        }

        $file = $request->file('file');
        $booking = \App\Models\RapatBooking::find($request->rapat_booking_id);
        $fiturMap = [
            'undangan' => 'rapat/undangan',
            'daftar_hadir' => 'rapat/daftar-hadir',
            'notulensi' => 'rapat/notulen',
            'dokumentasi' => 'rapat/dokumentasi',
        ];
        $fitur = $fiturMap[$request->jenis_dokumen] ?? 'rapat/dokumentasi';
        $satker = $booking?->satuan_kerja_kode ?? '0000';
        $tahun = $booking?->tanggal ? \Carbon\Carbon::parse($booking->tanggal)->format('Y') : date('Y');
        $path = app(\App\Services\UploaderStorageService::class)->upload(
            $file,
            $fitur,
            $satker,
            $tahun,
            $request->nama_file ?? $file->getClientOriginalName()
        );

        $document = RapatDocument::create([
            'rapat_booking_id' => $request->rapat_booking_id,
            'jenis_dokumen' => $request->jenis_dokumen,
            'file_path' => $path,
            'uploaded_by' => $uploaderEmail,
            'nama_file' => $request->nama_file ?? $file->getClientOriginalName(),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Document created successfully',
            'data' => $document,
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $document = RapatDocument::with('rapatBooking')->find($id);

        if (! $document) {
            return response()->json([
                'status' => 'error',
                'message' => 'Document not found',
            ], 404);
        }

        $document->url = app(\App\Services\UploaderStorageService::class)->fileUrl($document->file_path);

        return response()->json([
            'status' => 'success',
            'data' => $document,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $document = RapatDocument::find($id);

        if (! $document) {
            return response()->json([
                'status' => 'error',
                'message' => 'Document not found',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'rapat_booking_id' => 'nullable|exists:rapat_bookings,id',
            'jenis_dokumen' => 'nullable|in:undangan,daftar_hadir,dokumentasi,notulensi',
            'file' => 'nullable|file|max:10240',
            'nama_file' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $request->only(['rapat_booking_id', 'jenis_dokumen', 'nama_file']);

        if ($request->hasFile('file')) {
            $uploader = app(\App\Services\UploaderStorageService::class);
            if ($document->file_path) {
                $uploader->delete($document->file_path);
            }

            $file = $request->file('file');
            $booking = $document->rapatBooking;
            $jenis = $data['jenis_dokumen'] ?? $document->jenis_dokumen ?? 'dokumentasi';
            $fiturMap = [
                'undangan' => 'rapat/undangan',
                'daftar_hadir' => 'rapat/daftar-hadir',
                'notulensi' => 'rapat/notulen',
                'dokumentasi' => 'rapat/dokumentasi',
            ];
            $fitur = $fiturMap[$jenis] ?? 'rapat/dokumentasi';
            $satker = $booking?->satuan_kerja_kode ?? '0000';
            $tahun = $booking?->tanggal ? \Carbon\Carbon::parse($booking->tanggal)->format('Y') : date('Y');
            $data['file_path'] = $uploader->upload($file, $fitur, $satker, $tahun, $file->getClientOriginalName());
            if (! $request->has('nama_file')) {
                $data['nama_file'] = $file->getClientOriginalName();
            }
        }

        $document->update($data);

        return response()->json([
            'status' => 'success',
            'message' => 'Document updated successfully',
            'data' => $document,
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $document = RapatDocument::find($id);

        if (! $document) {
            return response()->json([
                'status' => 'error',
                'message' => 'Document not found',
            ], 404);
        }

        if ($document->file_path) {
            app(\App\Services\UploaderStorageService::class)->delete($document->file_path);
        }

        $document->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Document deleted successfully',
        ]);
    }

    /**
     * Download the specified resource.
     */
    public function download(string $id)
    {
        $document = RapatDocument::find($id);

        if (! $document || ! $document->file_path) {
            return response()->json([
                'status' => 'error',
                'message' => 'File not found',
            ], 404);
        }

        return app(\App\Services\UploaderStorageService::class)->downloadResponse($document->file_path, $document->nama_file);
    }
}
