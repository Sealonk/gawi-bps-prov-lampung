<?php

namespace App\Http\Controllers\Master;

use App\Exports\MitraExport;
use App\Http\Controllers\Controller;
use App\Imports\MitraImport;
use App\Models\BankAccount;
use App\Models\Mitra;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinPermohonanPelaksana;
use App\Models\Stakeholder;
use App\Support\MasterDataAccess;
use App\Support\RoleGroups;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;

class MitraController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Mitra::with(['satuanKerja']);
        $user = $request->user();
        $isAdmin = MasterDataAccess::isAdmin($user);
        $isOpKeuangan = MasterDataAccess::isOperatorKeuangan($user);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('nik_nip', 'like', "%{$search}%");
            });
        }

        // Operator keuangan dikunci pada satuan kerjanya sendiri
        if ($isOpKeuangan) {
            $userSatker = MasterDataAccess::resolveUserSatkerKode($user);
            if ($userSatker) {
                $query->where('satuan_kerja_kode', $userSatker);
            }
        } elseif ($request->filled('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->filled('tahun')) {
            $query->where('tahun', $request->tahun);
        }

        // Role operator (non-admin) hanya melihat mitra dengan status aktif
        if (! $isAdmin) {
            $query->where('status', true);
        }

        // Hitung ringkasan status dan kategori mitra sebelum filter status/kategori diterapkan
        $stats = (clone $query)->selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) as aktif,
            SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END) as nonaktif,
            SUM(CASE WHEN kategori_mitra = 'kepka' THEN 1 ELSE 0 END) as kepka,
            SUM(CASE WHEN kategori_mitra = 'non_kepka' THEN 1 ELSE 0 END) as non_kepka
        ")->first();

        $summary = [
            'total' => (int) ($stats->total ?? 0),
            'aktif' => (int) ($stats->aktif ?? 0),
            'nonaktif' => (int) ($stats->nonaktif ?? 0),
            'kepka' => (int) ($stats->kepka ?? 0),
            'non_kepka' => (int) ($stats->non_kepka ?? 0),
        ];

        if ($isAdmin && $request->filled('status')) {
            $query->where('status', $request->boolean('status'));
        }

        if ($request->filled('kategori_mitra')) {
            $query->where('kategori_mitra', $request->kategori_mitra);
        }

        $perPage = (int) $request->query('per_page', $request->query('limit', 10));
        $sortBy = $request->query('sort_by');
        $sortOrder = strtolower($request->query('sort_order', 'asc')) === 'desc' ? 'desc' : 'asc';

        if ($sortBy && in_array($sortBy, ['nama', 'nik_nip', 'jabatan', 'satuan_kerja_kode', 'kategori_mitra', 'tahun', 'status'])) {
            $query->orderBy($sortBy, $sortOrder);
        } else {
            $query->orderByRaw('satuan_kerja_kode IS NULL asc')
                ->orderBy('satuan_kerja_kode', 'asc')
                ->orderByRaw('tahun desc')
                ->orderByRaw('nik_nip IS NULL asc')
                ->orderBy('nik_nip', 'asc');
        }

        $mitras = $query->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $mitras,
            'summary' => $summary,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $user = $request->user();
        if (! MasterDataAccess::canManage($user)) {
            return MasterDataAccess::forbiddenManageResponse('data mitra');
        }

        if (MasterDataAccess::isOperatorKeuangan($user)) {
            $userSatker = MasterDataAccess::resolveUserSatkerKode($user);
            if ($userSatker && (string) $request->input('satuan_kerja_kode') !== $userSatker) {
                return MasterDataAccess::forbiddenSatkerResponse('data mitra');
            }
        }

        $messages = [
            'satuan_kerja_kode.required' => 'Satuan Kerja wajib dipilih.',
            'satuan_kerja_kode.exists' => 'Satuan Kerja tidak valid.',
            'nama.required' => 'Nama Mitra wajib diisi.',
            'nik_nip.max' => 'NIK/NIP maksimal 50 karakter.',
        ];

        $validator = Validator::make($request->all(), [
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'nama' => 'required|string|max:255',
            'nik_nip' => 'nullable|string|max:50',
            'nomor_hp' => 'nullable|string|max:30',
            'jabatan' => 'nullable|string|max:255',
            'kategori_mitra' => 'nullable|string|in:kepka,non_kepka',
            'tahun' => 'nullable|integer|min:2000|max:2100',
            'status' => 'boolean',
        ], $messages);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $mitra = Mitra::create([
                'satuan_kerja_kode' => $request->satuan_kerja_kode,
                'slug' => Str::uuid(),
                'nama' => $request->nama,
                'nik_nip' => $request->nik_nip,
                'nomor_hp' => $request->nomor_hp,
                'jabatan' => $request->jabatan,
                'kategori_mitra' => $request->kategori_mitra ?? 'kepka',
                'tahun' => $request->tahun ?? (int) date('Y'),
                'status' => $request->status ?? true,
                'created_by' => $request->user()?->email,
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Mitra berhasil ditambahkan',
                'data' => $mitra,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menambahkan Mitra: '.$e->getMessage(),
            ], 500);
        }
    }

    public function import(Request $request)
    {
        if (! MasterDataAccess::canManage($request->user())) {
            return MasterDataAccess::forbiddenManageResponse('impor data mitra');
        }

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
            $import = new MitraImport;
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

    public function export(Request $request)
    {
        if (! MasterDataAccess::canManage($request->user())) {
            return MasterDataAccess::forbiddenManageResponse('ekspor data mitra');
        }

        try {
            // Default columns
            $defaultColumns = ['nama_satuan_kerja', 'nama', 'nik_nip', 'jabatan', 'status'];

            // Get dynamic columns
            $columns = $request->input('columns');

            if ($columns) {
                // If columns is sent as array (POST body), use it directly. If string (GET query), decode it.
                $decodedColumns = is_array($columns) ? $columns : json_decode($columns, true);

                if (json_last_error() === JSON_ERROR_NONE && is_array($decodedColumns)) {
                    // Whitelist valid columns
                    $allowedColumns = ['nama_satuan_kerja', 'nama', 'nik_nip', 'jabatan', 'status'];
                    $selectedColumns = array_intersect($decodedColumns, $allowedColumns);

                    if (! empty($selectedColumns)) {
                        $defaultColumns = $selectedColumns;
                    }
                }
            }

            return Excel::download(new MitraExport($defaultColumns, $request), 'mitra_'.date('Y-m-d_H-i-s').'.xlsx');
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal export data: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $mitra = Mitra::with(['satuanKerja'])->where('slug', $id)->first();

        if (! $mitra) {
            $mitra = Mitra::with(['satuanKerja'])->find($id);
        }

        if (! $mitra) {
            return response()->json([
                'status' => 'error',
                'message' => 'Mitra not found',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $mitra,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $mitra = Mitra::where('slug', $id)->first();

        if (! $mitra) {
            $mitra = Mitra::find($id);
        }

        if (! $mitra) {
            return response()->json([
                'status' => 'error',
                'message' => 'Mitra not found',
            ], 404);
        }

        $actor = $request->user();
        if (! MasterDataAccess::canManage($actor)) {
            return MasterDataAccess::forbiddenManageResponse('data mitra');
        }
        if (MasterDataAccess::isOperatorKeuangan($actor)) {
            $userSatker = MasterDataAccess::resolveUserSatkerKode($actor);
            if ($userSatker && (string) $mitra->satuan_kerja_kode !== $userSatker) {
                return MasterDataAccess::forbiddenSatkerResponse('data mitra');
            }
        }

        $validator = Validator::make($request->all(), [
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'nama' => 'required|string|max:255',
            'nik_nip' => 'nullable|string|max:50',
            'nomor_hp' => 'nullable|string|max:30',
            'jabatan' => 'nullable|string|max:255',
            'kategori_mitra' => 'nullable|string|in:kepka,non_kepka',
            'tahun' => 'nullable|integer|min:2000|max:2100',
            'status' => 'boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $mitra->update([
                'satuan_kerja_kode' => $request->satuan_kerja_kode,
                'nama' => $request->nama,
                'nik_nip' => $request->nik_nip,
                'nomor_hp' => $request->nomor_hp,
                'jabatan' => $request->jabatan,
                'kategori_mitra' => $request->kategori_mitra ?? $mitra->kategori_mitra ?? 'kepka',
                'tahun' => $request->tahun ?? $mitra->tahun ?? (int) date('Y'),
                'status' => $request->status ?? $mitra->status,
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Mitra updated successfully',
                'data' => $mitra,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update Mitra: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, string $id)
    {
        $mitra = Mitra::where('slug', $id)->first();

        if (! $mitra) {
            $mitra = Mitra::find($id);
        }

        if (! $mitra) {
            return response()->json([
                'status' => 'error',
                'message' => 'Mitra not found',
            ], 404);
        }

        $actor = $request->user();
        if (! MasterDataAccess::canManage($actor)) {
            return MasterDataAccess::forbiddenManageResponse('data mitra');
        }
        if (MasterDataAccess::isOperatorKeuangan($actor)) {
            $userSatker = MasterDataAccess::resolveUserSatkerKode($actor);
            if ($userSatker && (string) $mitra->satuan_kerja_kode !== $userSatker) {
                return MasterDataAccess::forbiddenSatkerResponse('data mitra');
            }
        }

        try {
            $mitra->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'Mitra deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete Mitra: '.$e->getMessage(),
            ], 500);
        }
    }

    public function lookup(Request $request)
    {
        $query = Mitra::query();

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('nik_nip', 'like', "%{$search}%");
            });
        }

        if ($request->has('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        $activeOnly = $request->has('active_only')
            ? $request->boolean('active_only', false)
            : true;
        if ($activeOnly) {
            $query->where('status', true);
        }

        // Ambil data ringkas untuk dropdown/lookup
        $limit = $request->filled('per_page') ? (int) $request->per_page : 50;
        $mitras = $query->select('id', 'nama', 'nik_nip', 'nomor_hp', 'jabatan', 'satuan_kerja_kode', 'kategori_mitra', 'tahun', 'status')
            ->limit($limit)
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $mitras,
        ]);
    }

    /**
     * Memindahkan data Mitra ke tabel Stakeholder secara transaksional.
     * Jika mitra masih direferensikan oleh riwayat Surat Tugas/Permohonan/Rekening,
     * data mitra lama dinonaktifkan (tidak dihapus) agar histori tetap utuh.
     */
    public function moveToStakeholder(Request $request, string $id)
    {
        if (! RoleGroups::hasGroup($request->user(), 'admin')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya administrator yang dapat memindahkan data Mitra ke Stakeholder.',
            ], 403);
        }

        $mitra = Mitra::where('slug', $id)->first() ?: Mitra::find($id);
        if (! $mitra) {
            return response()->json([
                'status' => 'error',
                'message' => 'Data mitra tidak ditemukan.',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'nama_instansi' => 'required|string|max:255',
            'tingkat_daerah' => 'nullable|string|in:pemprov,pemkab_pemkot,instansi_vertikal_lain,akademisi,lainnya',
            'keterangan' => 'nullable|string',
        ], [
            'nama_instansi.required' => 'Nama instansi/dinas wajib diisi.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $validated = $validator->validated();

        $result = DB::transaction(function () use ($mitra, $validated) {
            $nikNip = trim((string) ($mitra->nik_nip ?? ''));
            $existingStakeholder = $nikNip !== ''
                ? Stakeholder::where('nip', $nikNip)->first()
                : null;

            $stakeholderPayload = [
                'nama' => $mitra->nama,
                'nip' => $nikNip !== '' ? $nikNip : null,
                'nama_instansi' => $validated['nama_instansi'],
                'tingkat_daerah' => $validated['tingkat_daerah'] ?? 'pemprov',
                'jabatan' => $mitra->jabatan,
                'nomor_hp' => $mitra->nomor_hp,
                'status' => true,
                'keterangan' => $validated['keterangan'] ?? "Dipindahkan dari Master Mitra (ID #{$mitra->id})",
            ];

            if ($existingStakeholder) {
                $existingStakeholder->update($stakeholderPayload);
                $stakeholder = $existingStakeholder->fresh();
            } else {
                $stakeholderPayload['slug'] = (string) Str::uuid();
                $stakeholderPayload['jenis_kelamin'] = 'L';
                $stakeholder = Stakeholder::create($stakeholderPayload);
            }

            // Cek keterkaitan historis mitra agar tidak merusak relasi Surat Tugas / Permohonan / Rekening
            $refCount = 0;
            if ($nikNip !== '') {
                $refCount += PerjadinPelaksana::where('nip_nik', $nikNip)->where('tipe_pelaksana', 'Mitra')->count();
                $refCount += PerjadinPermohonanPelaksana::where('nip_nik', $nikNip)->count();
                $refCount += BankAccount::where('nik_nip', $nikNip)->where('tipe_pemilik', 'Mitra')->count();
            }

            if ($refCount > 0) {
                $mitra->update(['status' => false]);
                $action = 'deactivated';
            } else {
                $mitra->delete();
                $action = 'deleted';
            }

            return [
                'stakeholder' => $stakeholder,
                'mitra_action' => $action,
                'reference_count' => $refCount,
            ];
        });

        $msg = $result['mitra_action'] === 'deactivated'
            ? "Data berhasil dipindahkan ke Stakeholder. Data mitra lama dinonaktifkan (bukan dihapus) karena masih terhubung pada {$result['reference_count']} riwayat Surat Tugas/Permohonan/Rekening."
            : 'Data berhasil dipindahkan ke Stakeholder dan dihapus dari Master Mitra.';

        return response()->json([
            'status' => 'success',
            'message' => $msg,
            'data' => $result,
        ]);
    }
}
