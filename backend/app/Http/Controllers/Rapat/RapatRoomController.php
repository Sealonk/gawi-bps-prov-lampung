<?php

namespace App\Http\Controllers\Rapat;

use App\Http\Controllers\Controller;
use App\Http\Requests\Rapat\SaveRapatRoomRequest;
use App\Imports\RapatRoomImport;
use App\Models\RapatRoom;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;

class RapatRoomController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = RapatRoom::with('satuanKerja');

        if ($request->filled('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('nama_room', 'like', "%{$search}%")
                    ->orWhere('lokasi', 'like', "%{$search}%");
            });
        }

        // Hitung ringkasan status ruangan rapat sebelum filter status diterapkan
        $stats = (clone $query)->selectRaw('
            COUNT(*) as total,
            SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) as aktif,
            SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END) as nonaktif
        ')->first();

        $summary = [
            'total' => (int) ($stats->total ?? 0),
            'aktif' => (int) ($stats->aktif ?? 0),
            'nonaktif' => (int) ($stats->nonaktif ?? 0),
        ];

        if ($request->filled('status')) {
            $query->where('status', $request->boolean('status'));
        }

        $perPage = (int) $request->query('per_page', 10);
        $rooms = $query->latest()->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $rooms,
            'summary' => $summary,
        ]);
    }

    public function import(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|mimes:xlsx,csv,xls|max:2048',
        ], [
            'file.required' => 'File import wajib diunggah.',
            'file.mimes' => 'Format file harus xlsx, xls, atau csv.',
            'file.max' => 'Ukuran file maksimal 2MB.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            DB::beginTransaction();
            $import = new RapatRoomImport;
            Excel::import($import, $request->file('file'));

            if (count($import->errors) > 0) {
                DB::rollBack();

                return response()->json([
                    'status' => 'error',
                    'message' => 'Gagal import data. Terdapat kesalahan validasi.',
                    'errors' => $import->errors,
                ], 422);
            }

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Import berhasil. '.$import->importedCount.' data diproses.',
            ]);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Gagal import data: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(SaveRapatRoomRequest $request)
    {
        $data = $request->validated();
        $data['slug'] = Str::uuid();

        $room = RapatRoom::create($data);

        return response()->json([
            'status' => 'success',
            'message' => 'Room created successfully',
            'data' => $room,
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $room = RapatRoom::with('satuanKerja')->find($id);

        if (! $room) {
            return response()->json([
                'status' => 'error',
                'message' => 'Room not found',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $room,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(SaveRapatRoomRequest $request, string $id)
    {
        $room = RapatRoom::find($id);

        if (! $room) {
            return response()->json([
                'status' => 'error',
                'message' => 'Room not found',
            ], 404);
        }

        $room->update($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Room updated successfully',
            'data' => $room,
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $room = RapatRoom::find($id);

        if (! $room) {
            return response()->json([
                'status' => 'error',
                'message' => 'Room not found',
            ], 404);
        }

        $room->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Room deleted successfully',
        ]);
    }

    /**
     * Display a listing of the resource for lookup.
     */
    public function lookup(Request $request)
    {
        $query = RapatRoom::where('status', true);

        if ($request->has('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        $rooms = $query->select('id', 'nama_room as label', 'nama_room as value')
            ->orderBy('nama_room')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $rooms,
        ]);
    }
}
