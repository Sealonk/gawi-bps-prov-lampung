<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\ImportStakeholderRequest;
use App\Imports\StakeholderImport;
use App\Models\Mitra;
use App\Models\Pegawai;
use App\Models\Stakeholder;
use App\Support\MasterDataAccess;
use App\Support\RoleGroups;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;

class StakeholderController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Stakeholder::query();
        $isAdmin = RoleGroups::hasGroup($request->user(), 'admin');

        if ($request->filled('search')) {
            $query->search($request->search);
        }

        if ($request->filled('tingkat_daerah')) {
            $query->where('tingkat_daerah', $request->tingkat_daerah);
        }

        // Role operator (non-admin) hanya melihat stakeholder dengan status aktif
        if (! $isAdmin) {
            $query->where('status', true);
        }

        // Hitung ringkasan status stakeholder sebelum filter status admin diterapkan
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

        if ($isAdmin && $request->filled('status')) {
            $query->where('status', $request->boolean('status'));
        }

        $perPage = (int) $request->query('per_page', $request->query('limit', 10));
        $sortBy = $request->query('sort_by');
        $sortOrder = strtolower($request->query('sort_order', 'asc')) === 'desc' ? 'desc' : 'asc';

        if ($sortBy && in_array($sortBy, ['nama', 'nip', 'nama_instansi', 'tingkat_daerah', 'jabatan', 'nomor_hp', 'status'])) {
            $query->orderBy($sortBy, $sortOrder);
        } else {
            $query->orderBy('nama_instansi', 'asc')
                ->orderBy('nama', 'asc');
        }

        $stakeholders = $query->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data'   => $stakeholders,
            'summary' => $summary,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        if (! MasterDataAccess::canManage($request->user())) {
            return MasterDataAccess::forbiddenManageResponse('data stakeholder');
        }

        $messages = [
            'nama.required'          => 'Nama lengkap stakeholder wajib diisi.',
            'nama_instansi.required' => 'Nama instansi/dinas wajib diisi.',
            'tingkat_daerah.in'      => 'Tingkat daerah tidak valid.',
        ];

        $validator = Validator::make($request->all(), [
            'nama'             => 'required|string|max:255',
            'nama_gelar'       => 'nullable|string|max:255',
            'nip'              => 'nullable|string|max:50',
            'jenis_kelamin'    => 'nullable|string|in:L,P',
            'nama_instansi'    => 'required|string|max:255',
            'tingkat_daerah'   => 'nullable|string|in:pemprov,pemkab_pemkot,instansi_vertikal_lain,akademisi,lainnya',
            'jabatan'          => 'nullable|string|max:255',
            'golongan_pangkat' => 'nullable|string|max:100',
            'nomor_hp'         => 'nullable|string|max:30',
            'email'            => 'nullable|email|max:150',
            'status'           => 'boolean',
            'keterangan'       => 'nullable|string',
        ], $messages);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => $validator->errors()->first(),
                'errors'  => $validator->errors(),
            ], 422);
        }

        try {
            $stakeholder = Stakeholder::create([
                'slug'             => (string) Str::uuid(),
                'nama'             => $request->nama,
                'nama_gelar'       => $request->nama_gelar,
                'nip'              => $request->nip,
                'jenis_kelamin'    => $request->jenis_kelamin ?? 'L',
                'nama_instansi'    => $request->nama_instansi,
                'tingkat_daerah'   => $request->tingkat_daerah ?? 'pemprov',
                'jabatan'          => $request->jabatan,
                'golongan_pangkat' => $request->golongan_pangkat,
                'nomor_hp'         => $request->nomor_hp,
                'email'            => $request->email,
                'status'           => $request->status ?? true,
                'created_by'       => $request->user()?->email,
                'keterangan'       => $request->keterangan,
            ]);

            return response()->json([
                'status'  => 'success',
                'message' => 'Data stakeholder berhasil ditambahkan.',
                'data'    => $stakeholder,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal menambahkan data stakeholder: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $stakeholder = Stakeholder::where('slug', $id)->first();
        if (! $stakeholder) {
            $stakeholder = Stakeholder::find($id);
        }

        if (! $stakeholder) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data stakeholder tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data'   => $stakeholder,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $stakeholder = Stakeholder::where('slug', $id)->first();
        if (! $stakeholder) {
            $stakeholder = Stakeholder::find($id);
        }

        if (! $stakeholder) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data stakeholder tidak ditemukan.',
            ], 404);
        }

        if (! MasterDataAccess::canManage($request->user())) {
            return MasterDataAccess::forbiddenManageResponse('data stakeholder');
        }

        $validator = Validator::make($request->all(), [
            'nama'             => 'required|string|max:255',
            'nama_gelar'       => 'nullable|string|max:255',
            'nip'              => 'nullable|string|max:50',
            'jenis_kelamin'    => 'nullable|string|in:L,P',
            'nama_instansi'    => 'required|string|max:255',
            'tingkat_daerah'   => 'nullable|string|in:pemprov,pemkab_pemkot,instansi_vertikal_lain,akademisi,lainnya',
            'jabatan'          => 'nullable|string|max:255',
            'golongan_pangkat' => 'nullable|string|max:100',
            'nomor_hp'         => 'nullable|string|max:30',
            'email'            => 'nullable|email|max:150',
            'status'           => 'boolean',
            'keterangan'       => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => 'error',
                'message' => $validator->errors()->first(),
                'errors'  => $validator->errors(),
            ], 422);
        }

        try {
            $stakeholder->update([
                'nama'             => $request->nama,
                'nama_gelar'       => $request->nama_gelar,
                'nip'              => $request->nip,
                'jenis_kelamin'    => $request->jenis_kelamin ?? $stakeholder->jenis_kelamin,
                'nama_instansi'    => $request->nama_instansi,
                'tingkat_daerah'   => $request->tingkat_daerah ?? $stakeholder->tingkat_daerah,
                'jabatan'          => $request->jabatan,
                'golongan_pangkat' => $request->golongan_pangkat,
                'nomor_hp'         => $request->nomor_hp,
                'email'            => $request->email,
                'status'           => $request->status ?? $stakeholder->status,
                'keterangan'       => $request->keterangan,
            ]);

            return response()->json([
                'status'  => 'success',
                'message' => 'Data stakeholder berhasil diperbarui.',
                'data'    => $stakeholder,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal memperbarui data stakeholder: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, string $id)
    {
        $stakeholder = Stakeholder::where('slug', $id)->first();
        if (! $stakeholder) {
            $stakeholder = Stakeholder::find($id);
        }

        if (! $stakeholder) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data stakeholder tidak ditemukan.',
            ], 404);
        }

        if (! MasterDataAccess::canManage($request->user())) {
            return MasterDataAccess::forbiddenManageResponse('data stakeholder');
        }

        try {
            $stakeholder->delete();

            return response()->json([
                'status'  => 'success',
                'message' => 'Data stakeholder berhasil dihapus.',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal menghapus stakeholder: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Impor data stakeholder secara massal dari berkas Excel/CSV menggunakan template standar.
     */
    public function import(ImportStakeholderRequest $request)
    {
        if (! MasterDataAccess::canManage($request->user())) {
            return MasterDataAccess::forbiddenManageResponse('impor data stakeholder');
        }

        try {
            $import = new StakeholderImport($request->user()?->email);

            DB::beginTransaction();
            Excel::import($import, $request->file('file'));

            if (count($import->errors) > 0) {
                DB::rollBack();

                return response()->json([
                    'status'  => 'error',
                    'message' => $import->errors[0],
                    'errors'  => $import->errors,
                ], 422);
            }

            DB::commit();

            return response()->json([
                'status'  => 'success',
                'message' => "Berhasil mengimpor {$import->importedCount} data stakeholder ({$import->createdCount} baru, {$import->updatedCount} diperbarui).",
                'data'    => [
                    'imported' => $import->importedCount,
                    'created'  => $import->createdCount,
                    'updated'  => $import->updatedCount,
                ],
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal memproses berkas import stakeholder: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Fast lookup endpoint for select dropdowns
     */
    public function lookup(Request $request)
    {
        $query = Stakeholder::query();

        if ($request->filled('search')) {
            $query->search($request->search);
        }

        if ($request->filled('tingkat_daerah')) {
            $query->where('tingkat_daerah', $request->tingkat_daerah);
        }

        $activeOnly = $request->has('active_only')
            ? $request->boolean('active_only', false)
            : true;
        if ($activeOnly) {
            $query->where('status', true);
        }

        $limit = $request->filled('per_page') ? (int) $request->per_page : 50;
        $stakeholders = $query->select('id', 'slug', 'nama', 'nama_gelar', 'nip', 'nama_instansi', 'tingkat_daerah', 'jabatan', 'nomor_hp', 'email', 'status')
            ->limit($limit)
            ->get();

        return response()->json([
            'status' => 'success',
            'data'   => $stakeholders,
        ]);
    }

    /**
     * Unified Personil Lookup: Menggabungkan Pegawai BPS, Mitra, dan Stakeholder
     * untuk kebutuhan formulir Undangan Rapat, Perjadin, dan Notifikasi Keuangan WhatsApp.
     */
    public function unifiedPersonilLookup(Request $request)
    {
        $search = trim((string) $request->query('search', ''));
        $tipeFilter = $request->query('tipe'); // 'pegawai', 'mitra', 'stakeholder', atau null
        $limitPerCategory = (int) $request->query('limit', 20);

        $results = collect();

        // 1. Pegawai BPS (Internal Lampung & Luar)
        if (! $tipeFilter || $tipeFilter === 'pegawai') {
            $pegawaiQuery = Pegawai::with('satuanKerja')->where('status', true);
            if ($search !== '') {
                $pegawaiQuery->where(function ($q) use ($search) {
                    $q->where('nama', 'like', "%{$search}%")
                        ->orWhere('nip_baru', 'like', "%{$search}%")
                        ->orWhere('email_bps', 'like', "%{$search}%");
                });
            }
            $pegawais = $pegawaiQuery->limit($limitPerCategory)->get()->map(function ($p) {
                $isLampung = str_starts_with($p->satuan_kerja_kode ?? '', '18');
                return [
                    'id'                    => 'pegawai:' . $p->id,
                    'original_id'           => $p->id,
                    'source'                => 'pegawai',
                    'kategori'              => $isLampung ? 'bps_lampung' : 'bps_luar',
                    'kategori_label'        => $isLampung ? 'BPS Lampung' : 'BPS Luar',
                    'kategori_badge'        => $isLampung ? 'blue' : 'purple',
                    'nama'                  => $p->nama,
                    'nama_gelar'            => $p->nama_gelar,
                    'identitas'             => $p->nip_baru,
                    'nomor_identitas_label' => 'NIP',
                    'instansi'              => $p->satuanKerja->nama ?? 'BPS',
                    'satuan_kerja_kode'     => $p->satuan_kerja_kode,
                    'jabatan'               => $p->jabatan,
                    'golongan_pangkat'      => trim(($p->pangkat ?? '') . ' ' . ($p->golongan ?? '')),
                    'nomor_hp'              => $p->nomor_hp,
                    'email'                 => $p->email_bps,
                ];
            });
            $results = $results->merge($pegawais);
        }

        // 2. Mitra Statistik (Kepka & Non-Kepka)
        if (! $tipeFilter || $tipeFilter === 'mitra') {
            $mitraQuery = Mitra::with('satuanKerja')->where('status', true);
            if ($search !== '') {
                $mitraQuery->where(function ($q) use ($search) {
                    $q->where('nama', 'like', "%{$search}%")
                        ->orWhere('nik_nip', 'like', "%{$search}%")
                        ->orWhere('nomor_hp', 'like', "%{$search}%");
                });
            }
            $mitras = $mitraQuery->limit($limitPerCategory)->get()->map(function ($m) {
                $isKepka = ($m->kategori_mitra ?? 'kepka') === 'kepka';
                return [
                    'id'                    => 'mitra:' . $m->id,
                    'original_id'           => $m->id,
                    'source'                => 'mitra',
                    'kategori'              => $isKepka ? 'mitra_kepka' : 'mitra_non_kepka',
                    'kategori_label'        => $isKepka ? 'Mitra Kepka' : 'Mitra Non-Kepka',
                    'kategori_badge'        => $isKepka ? 'emerald' : 'amber',
                    'nama'                  => $m->nama,
                    'nama_gelar'            => null,
                    'identitas'             => $m->nik_nip,
                    'nomor_identitas_label' => 'NIK/NIP',
                    'instansi'              => $m->satuanKerja->nama ?? 'Mitra BPS',
                    'satuan_kerja_kode'     => $m->satuan_kerja_kode,
                    'jabatan'               => $m->jabatan ?? 'Mitra Statistik',
                    'golongan_pangkat'      => null,
                    'nomor_hp'              => $m->nomor_hp,
                    'email'                 => null,
                    'tahun'                 => $m->tahun,
                ];
            });
            $results = $results->merge($mitras);
        }

        // 3. Stakeholders Dinas Daerah
        if (! $tipeFilter || $tipeFilter === 'stakeholder') {
            $stakeholderQuery = Stakeholder::where('status', true);
            if ($search !== '') {
                $stakeholderQuery->search($search);
            }
            $stakeholders = $stakeholderQuery->limit($limitPerCategory)->get()->map(function ($s) {
                return [
                    'id'                    => 'stakeholder:' . $s->id,
                    'original_id'           => $s->id,
                    'source'                => 'stakeholder',
                    'kategori'              => 'pejabat_daerah',
                    'kategori_label'        => 'Stakeholder Dinas',
                    'kategori_badge'        => 'rose',
                    'nama'                  => $s->nama,
                    'nama_gelar'            => $s->nama_gelar,
                    'identitas'             => $s->nip,
                    'nomor_identitas_label' => $s->nip ? 'NIP' : 'Identitas',
                    'instansi'              => $s->nama_instansi,
                    'satuan_kerja_kode'     => null,
                    'jabatan'               => $s->jabatan,
                    'golongan_pangkat'      => $s->golongan_pangkat,
                    'nomor_hp'              => $s->nomor_hp,
                    'email'                 => $s->email,
                    'tingkat_daerah'        => $s->tingkat_daerah,
                ];
            });
            $results = $results->merge($stakeholders);
        }

        return response()->json([
            'status' => 'success',
            'data'   => $results->values(),
        ]);
    }
}
