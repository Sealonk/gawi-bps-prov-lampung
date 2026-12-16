<?php

namespace App\Http\Controllers\PerjalananDinas;

use App\Http\Controllers\Controller;
use App\Imports\SuratTugasImport;
use App\Models\Mitra;
use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinLaporanPublicLink;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinPermohonan;
use App\Models\PerjadinPermohonanPelaksana;
use App\Models\PerjadinSuratTugas;
use App\Models\PerjadinSuratTugasAddition;
use App\Models\Config;
use App\Models\SatuanKerja;
use App\Models\Stakeholder;
use App\Support\RoleGroups;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class SuratTugasController extends Controller
{
    public function lastNumber(Request $request)
    {
        $request->validate([
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'tahun' => 'nullable|digits:4',
        ]);

        $tahun = (int) ($request->input('tahun') ?: Carbon::now()->year);
        $satuanKerjaKode = $request->input('satuan_kerja_kode');

        $noSuratList = PerjadinSuratTugas::where('satuan_kerja_kode', $satuanKerjaKode)
            ->whereYear('tgl_surat', $tahun)
            ->pluck('no_surat');

        $lastNoSurat = null;
        $lastNumber = null;
        $maxNumber = 0;

        foreach ($noSuratList as $noSurat) {
            if (preg_match('/^B-(\d+)[^\/]*\/.+\/KP\.650\/'.$tahun.'$/', $noSurat, $matches)) {
                $number = (int) $matches[1];
                if ($number > $maxNumber) {
                    $maxNumber = $number;
                    $lastNoSurat = $noSurat;
                }
            }
        }

        if ($maxNumber > 0) {
            $lastNumber = $maxNumber;
        }

        $nextNumber = $maxNumber + 1;

        return response()->json([
            'status' => 'success',
            'data' => [
                'satuan_kerja_kode' => $satuanKerjaKode,
                'tahun' => $tahun,
                'last_no_surat' => $lastNoSurat,
                'last_number' => $lastNumber,
                'next_number' => $nextNumber,
            ],
        ]);
    }

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $satkerKode = null;
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_admin');

        if (! $isAdmin && $user && $user->pegawai_id) {
            $pegawai = Pegawai::find($user->pegawai_id);
            if ($pegawai) {
                $satkerKode = $pegawai->satuan_kerja_kode;
            }
        }

        $selectedSatker = $satkerKode ?: ($request->filled('satuan_kerja_kode') ? $request->satuan_kerja_kode : null);

        $query = PerjadinSuratTugas::with([
            'satuanKerja',
            'pembuat',
            'permohonan',
            'pelaksanas.pegawai:id,nip_baru,nama,nama_gelar',
            'pelaksanas.mitra:id,nik_nip,nama',
            'pelaksanas.stakeholder:id,nip,nama,nama_gelar,nama_instansi,jabatan,golongan_pangkat',
            'laporan:id,surat_tugas_id,status_laporan',
            'activePublicLink',
        ])->withCount(['pelaksanas as jumlah_pelaksana']);

        if ($selectedSatker) {
            $query->where('satuan_kerja_kode', $selectedSatker);
        }

        if ($request->filled('tahun')) {
            $query->whereYear('tgl_surat', $request->tahun);
        }

        if ($request->filled('tgl_surat')) {
            $query->whereDate('tgl_surat', $request->tgl_surat);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('judul', 'like', "%{$search}%")
                    ->orWhere('no_surat', 'like', "%{$search}%")
                    ->orWhere('tujuan_kegiatan', 'like', "%{$search}%")
                    ->orWhere('lokasi_tujuan', 'like', "%{$search}%");
            });
        }

        // Tab / Category filter
        $tab = $request->query('tab', '');
        if ($tab === 'ada_anggaran') {
            $query->whereNotNull('sumber_anggaran')->where('sumber_anggaran', '!=', '');
        } elseif ($tab === 'tanpa_anggaran') {
            $query->where(function ($q) {
                $q->whereNull('sumber_anggaran')->orWhere('sumber_anggaran', '');
            });
        } elseif ($tab === 'ada_file') {
            $query->whereNotNull('file_path')->where('file_path', '!=', '')->whereRaw("TRIM(file_path) != ''");
        } elseif ($tab === 'belum_file') {
            $query->where(function ($q) {
                $q->whereNull('file_path')->orWhere('file_path', '')->orWhereRaw("TRIM(file_path) = ''");
            });
        }

        // Backward compatibility for filter pembebanan ('1' or '0')
        if ($request->filled('pembebanan')) {
            if ($request->pembebanan === '1') {
                $query->whereNotNull('sumber_anggaran')->where('sumber_anggaran', '!=', '');
            } elseif ($request->pembebanan === '0') {
                $query->where(function ($q) {
                    $q->whereNull('sumber_anggaran')->orWhere('sumber_anggaran', '');
                });
            }
        }

        $perPage = (int) $request->query('per_page', $request->query('limit', 10));
        $page = Paginator::resolveCurrentPage('page');

        $collection = $query->get();

        $sorted = $collection->sort(function ($a, $b) {
            $yearA = $a->tgl_surat ? $a->tgl_surat->format('Y') : null;
            $yearB = $b->tgl_surat ? $b->tgl_surat->format('Y') : null;

            $numA = 0;
            $numB = 0;

            if ($yearA && preg_match('/^B-(\d+)[^\/]*\/.+\/KP\.650\/'.$yearA.'$/', $a->no_surat, $mA)) {
                $numA = (int) $mA[1];
            }
            if ($yearB && preg_match('/^B-(\d+)[^\/]*\/.+\/KP\.650\/'.$yearB.'$/', $b->no_surat, $mB)) {
                $numB = (int) $mB[1];
            }

            if ($numA === $numB) {
                $createdA = $a->created_at;
                $createdB = $b->created_at;
                if ($createdA === $createdB) {
                    return 0;
                }

                return $createdA > $createdB ? -1 : 1;
            }

            return $numA > $numB ? -1 : 1;
        })->values();

        $paginated = new LengthAwarePaginator(
            $sorted->forPage($page, $perPage)->values(),
            $sorted->count(),
            $perPage,
            $page,
            [
                'path' => $request->url(),
                'query' => $request->query(),
            ]
        );

        // Summary metrics (unfiltered by tab or pembebanan, but respects satker, tahun, and search)
        $summaryQuery = PerjadinSuratTugas::query();
        if ($selectedSatker) {
            $summaryQuery->where('satuan_kerja_kode', $selectedSatker);
        }
        if ($request->filled('tahun')) {
            $summaryQuery->whereYear('tgl_surat', $request->tahun);
        }
        if ($request->filled('tgl_surat')) {
            $summaryQuery->whereDate('tgl_surat', $request->tgl_surat);
        }
        if ($request->filled('search')) {
            $search = $request->search;
            $summaryQuery->where(function ($q) use ($search) {
                $q->where('judul', 'like', "%{$search}%")
                    ->orWhere('no_surat', 'like', "%{$search}%")
                    ->orWhere('tujuan_kegiatan', 'like', "%{$search}%")
                    ->orWhere('lokasi_tujuan', 'like', "%{$search}%");
            });
        }

        $totalCount = (clone $summaryQuery)->count();
        $adaAnggaranCount = (clone $summaryQuery)->whereNotNull('sumber_anggaran')->where('sumber_anggaran', '!=', '')->count();
        $tanpaAnggaranCount = (clone $summaryQuery)->where(function ($q) {
            $q->whereNull('sumber_anggaran')->orWhere('sumber_anggaran', '');
        })->count();
        $adaFileCount = (clone $summaryQuery)->whereNotNull('file_path')->where('file_path', '!=', '')->whereRaw("TRIM(file_path) != ''")->count();
        $belumFileCount = (clone $summaryQuery)->where(function ($q) {
            $q->whereNull('file_path')->orWhere('file_path', '')->orWhereRaw("TRIM(file_path) = ''");
        })->count();

        $summary = [
            'total' => $totalCount,
            'ada_anggaran' => $adaAnggaranCount,
            'tanpa_anggaran' => $tanpaAnggaranCount,
            'ada_file' => $adaFileCount,
            'belum_file' => $belumFileCount,
        ];

        return response()->json([
            'status' => 'success',
            'data' => $paginated,
            'summary' => $summary,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'no_surat' => 'required|string|max:100|unique:perjadin_surat_tugas,no_surat',
            'tgl_surat' => 'required|date',
            'judul' => 'required|string',
            'tujuan_kegiatan' => 'required|string',
            'lokasi_tujuan' => 'required|string',
            'tgl_berangkat' => 'required|date',
            'tgl_pulang' => 'required|date|after_or_equal:tgl_berangkat',
            'file_surat_tugas' => 'nullable|file|mimes:pdf|max:2048', // Max 2MB
            'sumber_anggaran' => 'nullable|string|max:100',
            'kode_anggaran' => 'nullable|string|max:100',
            'menimbang' => 'nullable|string',
            'mengingat' => 'nullable',
            'status' => 'boolean',
        ]);

        $data = $request->all();
        $data['no_surat'] = $this->formatSuratTugasNoSurat(
            $request->input('no_surat'),
            $request->input('satuan_kerja_kode'),
            $request->input('tgl_surat')
        );
        $data['slug'] = Str::uuid();

        if (PerjadinSuratTugas::where('no_surat', $data['no_surat'])->exists()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Nomor surat sudah digunakan.',
                'errors' => [
                    'no_surat' => ['Nomor surat sudah digunakan.'],
                ],
            ], 422);
        }

        // Auto-assign pembuat_nip_baru from logged in user
        if ($request->user() && $request->user()->nip_baru) {
            $data['pembuat_nip_baru'] = $request->user()->nip_baru;
        }

        $data['output_kegiatan'] = $data['output_kegiatan'] ?? '-';

        if ($request->hasFile('file_surat_tugas')) {
            $file = $request->file('file_surat_tugas');
            $extension = $file->getClientOriginalExtension() ?: 'pdf';
            $noSurat = $data['no_surat'] ?? $request->input('no_surat');
            $safeNoSurat = str_replace(['/', '\\'], '-', $noSurat);
            $filename = 'Surat-Tugas_'.$safeNoSurat.'.'.$extension;
            $tahun = ! empty($data['tgl_surat']) ? Carbon::parse($data['tgl_surat'])->format('Y') : date('Y');
            $path = app(\App\Services\UploaderStorageService::class)->upload(
                $file,
                'penugasan/surat-tugas',
                $data['satuan_kerja_kode'] ?? ($request->user()?->satuan_kerja_kode ?? '0000'),
                $tahun,
                $filename
            );
            $data['file_path'] = $path;
        }

        unset($data['file_surat_tugas']);
        unset($data['menimbang'], $data['mengingat']);

        // Set created_at and updated_at based on tgl_surat but keep current time
        $tglSurat = Carbon::parse($request->tgl_surat);
        $now = Carbon::now();
        $timestamp = $tglSurat->copy()->setTime($now->hour, $now->minute, $now->second);

        $suratTugas = new PerjadinSuratTugas($data);
        $suratTugas->created_at = $timestamp;
        $suratTugas->updated_at = $timestamp;
        $suratTugas->save();

        $additionPayload = [];

        if ($request->has('menimbang')) {
            $additionPayload['menimbang'] = $request->input('menimbang');
        }

        if ($request->has('mengingat')) {
            $mengingatInput = $request->input('mengingat');
            $additionPayload['mengingat'] = is_array($mengingatInput)
                ? json_encode($mengingatInput)
                : $mengingatInput;
        }

        if (! empty($additionPayload)) {
            $additionPayload['surat_tugas_id'] = $suratTugas->id;
            PerjadinSuratTugasAddition::create($additionPayload);
        }

        if (! empty($suratTugas->sumber_anggaran) && ! empty($suratTugas->kode_anggaran)) {
            PerjadinLaporan::create([
                'surat_tugas_id' => $suratTugas->id,
                'slug' => (string) Str::uuid(),
                'status_laporan' => 'draft',
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Surat Tugas created successfully',
            'data' => $suratTugas,
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $suratTugas = PerjadinSuratTugas::with([
            'satuanKerja',
            'permohonan',
            'pelaksanas.pegawai',
            'pelaksanas.mitra',
            'pelaksanas.stakeholder',
            'addition',
        ])
            ->withCount(['pelaksanas as jumlah_pelaksana'])
            ->where('slug', $id)
            ->first();

        if (! $suratTugas) {
            $suratTugas = PerjadinSuratTugas::with([
                'satuanKerja',
                'permohonan',
                'pelaksanas.pegawai',
                'pelaksanas.mitra',
                'pelaksanas.stakeholder',
                'addition',
            ])
                ->withCount(['pelaksanas as jumlah_pelaksana'])
                ->find($id);
        }

        if (! $suratTugas) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas not found',
            ], 404);
        }

        // Resolusi fallback Stakeholder untuk pelaksana tanpa NIP (format STK-{id})
        foreach ($suratTugas->pelaksanas ?? [] as $pelaksanaItem) {
            if ($pelaksanaItem->tipe_pelaksana === 'Stakeholder' && ! $pelaksanaItem->stakeholder) {
                $pelaksanaItem->setRelation('stakeholder', $pelaksanaItem->resolveStakeholder());
            }
        }

        if ($suratTugas->relationLoaded('addition') && $suratTugas->addition) {
            $suratTugas->menimbang = $suratTugas->addition->menimbang;
            $suratTugas->mengingat = $suratTugas->addition->mengingat;
        }

        return response()->json([
            'status' => 'success',
            'data' => $suratTugas,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $suratTugas = PerjadinSuratTugas::where('slug', $id)->first();

        if (! $suratTugas) {
            $suratTugas = PerjadinSuratTugas::find($id);
        }

        if (! $suratTugas) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas not found',
            ], 404);
        }

        $user = $request->user();
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_manager');
        $userNipBaru = $user?->nip_baru ?? $user?->pegawai?->nip_baru;

        if (! $isAdmin) {
            if (! $userNipBaru || (string) $suratTugas->pembuat_nip_baru !== (string) $userNipBaru) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Forbidden',
                ], 403);
            }
        }

        // Cek apakah laporan sudah finish
        $laporan = $suratTugas->laporan;
        if (! $isAdmin && $laporan && $laporan->status_laporan === 'finish') {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas cannot be edited because linked Laporan is already finished',
            ], 422);
        }

        $request->validate([
            'satuan_kerja_kode' => 'exists:satuan_kerjas,kode',
            'no_surat' => [
                'string',
                'max:100',
                \Illuminate\Validation\Rule::unique('perjadin_surat_tugas')->ignore($suratTugas->id)
            ],
            'judul' => 'string',
            'tujuan_kegiatan' => 'string',
            'output_kegiatan' => 'nullable|string',
            'lokasi_tujuan' => 'string',
            'tgl_surat' => 'date',
            'tgl_berangkat' => 'date',
            'tgl_pulang' => 'date|after_or_equal:tgl_berangkat',
            'file_surat_tugas' => 'nullable|file|mimes:pdf|max:2048',
            'sumber_anggaran' => 'nullable|string|max:100',
            'kode_anggaran' => 'nullable|string|max:100',
            'menimbang' => 'nullable|string',
            'mengingat' => 'nullable',
            'status' => 'boolean',
        ]);

        $data = $request->all();
        if (array_key_exists('no_surat', $data) || array_key_exists('tgl_surat', $data) || array_key_exists('satuan_kerja_kode', $data)) {
            $data['no_surat'] = $this->formatSuratTugasNoSurat(
                $data['no_surat'] ?? $suratTugas->no_surat,
                $data['satuan_kerja_kode'] ?? $suratTugas->satuan_kerja_kode,
                $data['tgl_surat'] ?? $suratTugas->tgl_surat
            );

            $exists = PerjadinSuratTugas::where('no_surat', $data['no_surat'])
                ->where('id', '!=', $suratTugas->id)
                ->exists();
            if ($exists) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Nomor surat sudah digunakan.',
                    'errors' => [
                        'no_surat' => ['Nomor surat sudah digunakan.'],
                    ],
                ], 422);
            }
        }

        DB::beginTransaction();
        try {
            if ($request->hasFile('file_surat_tugas')) {
                $uploader = app(\App\Services\UploaderStorageService::class);
                if ($suratTugas->file_path) {
                    $uploader->delete($suratTugas->file_path);
                }

                $file = $request->file('file_surat_tugas');
                $extension = $file->getClientOriginalExtension() ?: 'pdf';
                $noSurat = $data['no_surat'] ?? $suratTugas->no_surat;
                $safeNoSurat = str_replace(['/', '\\'], '-', $noSurat);
                $filename = 'Surat-Tugas_'.$safeNoSurat.'.'.$extension;
                $tahun = ($data['tgl_surat'] ?? $suratTugas->tgl_surat)
                    ? Carbon::parse($data['tgl_surat'] ?? $suratTugas->tgl_surat)->format('Y')
                    : date('Y');
                $path = $uploader->upload(
                    $file,
                    'penugasan/surat-tugas',
                    $data['satuan_kerja_kode'] ?? $suratTugas->satuan_kerja_kode,
                    $tahun,
                    $filename
                );
                $data['file_path'] = $path;
            }

            // Remove file_surat_tugas from data
            unset($data['file_surat_tugas']);
            unset($data['menimbang'], $data['mengingat'], $data['pelaksana']);

            $suratTugas->update($data);

            $additionPayload = [];

            if ($request->has('menimbang')) {
                $additionPayload['menimbang'] = $request->input('menimbang');
            }

            if ($request->has('mengingat')) {
                $mengingatInput = $request->input('mengingat');
                $additionPayload['mengingat'] = is_array($mengingatInput)
                    ? json_encode($mengingatInput)
                    : $mengingatInput;
            }

            if (! empty($additionPayload)) {
                $addition = PerjadinSuratTugasAddition::firstOrNew(['surat_tugas_id' => $suratTugas->id]);
                $addition->fill($additionPayload);
                $addition->save();
            }

            // Sync Pelaksana Tugas jika ada input pelaksana
            if ($request->has('pelaksana')) {
                $parsedPelaksana = $this->parsePelaksanaInput($request->input('pelaksana'));
                if ($parsedPelaksana) {
                    PerjadinPelaksana::where('surat_tugas_id', $suratTugas->id)->delete();

                    // Default status_kehadiran: 0 jika ada pembebanan, 1 jika tidak
                    $hasPembebanan = ! empty($suratTugas->sumber_anggaran) || ! empty($suratTugas->kode_anggaran);
                    $defaultStatusKehadiran = $hasPembebanan ? 0 : 1;

                    $pegawaiList = $parsedPelaksana['pegawai'] ?? [];
                    $mitraList = $parsedPelaksana['mitra'] ?? [];
                    $stakeholderList = $parsedPelaksana['stakeholder'] ?? [];

                    foreach ($pegawaiList as $p) {
                        $pegawai = Pegawai::find($p['pegawai_id']);
                        PerjadinPelaksana::create([
                            'surat_tugas_id' => $suratTugas->id,
                            'nip_nik' => $pegawai ? $pegawai->nip_baru : null,
                            'tipe_pelaksana' => 'Organik',
                            'jabatan' => $pegawai ? $pegawai->jabatan : null,
                            'pangkat_golongan' => $pegawai ? $pegawai->pangkat.' ('.$pegawai->golongan.')' : null,
                            'satuan_kerja_kode' => $pegawai ? $pegawai->satuan_kerja_kode : null,
                            'is_ketua_tim' => $p['is_ketua_tim'] ?? false,
                            'status_kehadiran' => $defaultStatusKehadiran,
                        ]);
                    }

                    foreach ($mitraList as $m) {
                        $mitra = Mitra::find($m['mitra_id']);
                        PerjadinPelaksana::create([
                            'surat_tugas_id' => $suratTugas->id,
                            'nip_nik' => $mitra ? $mitra->nik_nip : null,
                            'tipe_pelaksana' => 'Mitra',
                            'is_ketua_tim' => $m['is_ketua_tim'] ?? false,
                            'status_kehadiran' => $defaultStatusKehadiran,
                        ]);
                    }

                    foreach ($stakeholderList as $s) {
                        $stakeholder = Stakeholder::find($s['stakeholder_id']);
                        PerjadinPelaksana::create([
                            'surat_tugas_id' => $suratTugas->id,
                            'nip_nik' => $stakeholder?->nip ?: ($stakeholder ? 'STK-'.$stakeholder->id : null),
                            'tipe_pelaksana' => 'Stakeholder',
                            'jabatan' => $stakeholder?->jabatan,
                            'pangkat_golongan' => $stakeholder?->golongan_pangkat,
                            'is_ketua_tim' => $s['is_ketua_tim'] ?? false,
                            'status_kehadiran' => $defaultStatusKehadiran,
                        ]);
                    }
                }
            }

            // Sync ke Permohonan jika ada link permohonan_id
            if ($suratTugas->permohonan_id) {
                $permohonan = PerjadinPermohonan::find($suratTugas->permohonan_id);
                if ($permohonan) {
                    $permohonan->update([
                        'judul' => $suratTugas->judul,
                        'tujuan_kegiatan' => $suratTugas->tujuan_kegiatan,
                        'output_kegiatan' => $suratTugas->output_kegiatan,
                        'sumber_anggaran' => $suratTugas->sumber_anggaran,
                        'kode_anggaran' => $suratTugas->kode_anggaran,
                        'menimbang' => $request->input('menimbang', $permohonan->menimbang),
                    ]);

                    if ($request->has('mengingat')) {
                        $mengingatInput = $request->input('mengingat');
                        $permohonan->mengingat = is_array($mengingatInput)
                            ? json_encode($mengingatInput)
                            : $mengingatInput;
                        $permohonan->save();
                    }

                    // Sync Pelaksana Permohonan
                    if ($request->has('pelaksana')) {
                        $parsedPelaksana = $this->parsePelaksanaInput($request->input('pelaksana'));
                        if ($parsedPelaksana) {
                            PerjadinPermohonanPelaksana::where('permohonan_id', $permohonan->id)->delete();

                            $pegawaiList = $parsedPelaksana['pegawai'] ?? [];
                            $mitraList = $parsedPelaksana['mitra'] ?? [];
                            $stakeholderList = $parsedPelaksana['stakeholder'] ?? [];

                            foreach ($pegawaiList as $p) {
                                $pegawai = Pegawai::find($p['pegawai_id']);
                                PerjadinPermohonanPelaksana::create([
                                    'permohonan_id' => $permohonan->id,
                                    'nip_nik' => $pegawai ? $pegawai->nip_baru : null,
                                    'tipe_pelaksana' => 'Organik',
                                    'jabatan' => $pegawai ? $pegawai->jabatan : null,
                                    'pangkat_golongan' => $pegawai ? $pegawai->pangkat.' ('.$pegawai->golongan.')' : null,
                                    'satuan_kerja_kode' => $pegawai ? $pegawai->satuan_kerja_kode : null,
                                    'is_ketua_tim' => $p['is_ketua_tim'] ?? false,
                                    'tgl_berangkat' => $p['tgl_berangkat'] ?? $suratTugas->tgl_berangkat,
                                    'tgl_pulang' => $p['tgl_pulang'] ?? $suratTugas->tgl_pulang,
                                    'lokasi_tujuan' => $p['lokasi_tujuan'] ?? $suratTugas->lokasi_tujuan,
                                ]);
                            }

                            foreach ($mitraList as $m) {
                                $mitra = Mitra::find($m['mitra_id']);
                                PerjadinPermohonanPelaksana::create([
                                    'permohonan_id' => $permohonan->id,
                                    'nip_nik' => $mitra ? $mitra->nik_nip : null,
                                    'tipe_pelaksana' => 'Mitra',
                                    'is_ketua_tim' => $m['is_ketua_tim'] ?? false,
                                    'tgl_berangkat' => $m['tgl_berangkat'] ?? $suratTugas->tgl_berangkat,
                                    'tgl_pulang' => $m['tgl_pulang'] ?? $suratTugas->tgl_pulang,
                                    'lokasi_tujuan' => $m['lokasi_tujuan'] ?? $suratTugas->lokasi_tujuan,
                                ]);
                            }

                            foreach ($stakeholderList as $s) {
                                $stakeholder = Stakeholder::find($s['stakeholder_id']);
                                PerjadinPermohonanPelaksana::create([
                                    'permohonan_id' => $permohonan->id,
                                    'nip_nik' => $stakeholder?->nip ?: ($stakeholder ? 'STK-'.$stakeholder->id : null),
                                    'tipe_pelaksana' => 'Stakeholder',
                                    'jabatan' => $stakeholder?->jabatan,
                                    'pangkat_golongan' => $stakeholder?->golongan_pangkat,
                                    'is_ketua_tim' => $s['is_ketua_tim'] ?? false,
                                    'tgl_berangkat' => $s['tgl_berangkat'] ?? $suratTugas->tgl_berangkat,
                                    'tgl_pulang' => $s['tgl_pulang'] ?? $suratTugas->tgl_pulang,
                                    'lokasi_tujuan' => $s['lokasi_tujuan'] ?? $suratTugas->lokasi_tujuan,
                                ]);
                            }
                        }
                    }
                }
            }

            DB::commit();
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update Surat Tugas: '.$e->getMessage(),
            ], 500);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Surat Tugas updated successfully',
            'data' => $suratTugas->load(['addition', 'pelaksanas']),
        ]);
    }

    protected function formatSuratTugasNoSurat(?string $inputNoSurat, ?string $kodeSatker, $tglSurat): ?string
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

    protected function normalizeSatkerCode(?string $kodeSatker): string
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

    public function generateWord(string $id)
    {
        $suratTugas = PerjadinSuratTugas::with([
            'satuanKerja',
            'permohonan',
            'pelaksanas.pegawai',
            'pelaksanas.mitra',
            'pelaksanas.stakeholder',
            'addition',
        ])->find($id);

        if (! $suratTugas) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas not found',
            ], 404);
        }

        $permohonan = $suratTugas->permohonan;
        $addition = $suratTugas->addition;
        $pelaksanas = $suratTugas->pelaksanas ?? collect();

        $jmlPetugas = $pelaksanas->count();

        $templateName = $jmlPetugas > 3
            ? 'surtug-tipe-1c.docx'
            : ($jmlPetugas === 1 ? 'surtug-tipe-1a.docx' : 'surtug-tipe-1b.docx');

        $templatePath = storage_path('app/templates/'.$templateName);

        if (! file_exists($templatePath)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Template Surat Tugas not found: '.$templateName,
            ], 404);
        }

        $tbsCorePath = base_path('vendor/tinybutstrong/tinybutstrong/tbs_class.php');
        $tbsPluginPath = base_path('vendor/tinybutstrong/opentbs/tbs_plugin_opentbs.php');

        if (! file_exists($tbsCorePath) || ! file_exists($tbsPluginPath)) {
            return response()->json([
                'status' => 'error',
                'message' => 'OpenTBS library not initialized properly.',
            ], 500);
        }

        if (! class_exists('clsTinyButStrong')) {
            require_once $tbsCorePath;
            require_once $tbsPluginPath;
        }

        $TBS = new \clsTinyButStrong;
        $TBS->Plugin(-1, 'clsOpenTBS');
        $TBS->NoErr = true;

        $TBS->LoadTemplate($templatePath, OPENTBS_ALREADY_UTF8);

        $pegawaiData = [];
        foreach ($pelaksanas as $p) {
            $nama = '-';
            $nip = $p->nip_nik ?? '-';
            $jabatan = $p->jabatan ?? '-';
            $golongan_pangkat = $p->pangkat_golongan ?? '-';

            $tipeLower = strtolower(trim((string) ($p->tipe_pelaksana ?? '')));

            if ($tipeLower === 'stakeholder') {
                $stk = $p->resolveStakeholder();
                if ($stk) {
                    $nama = trim((string) ($stk->nama_gelar ?? '')) ?: (trim((string) ($stk->nama ?? '')) ?: '-');
                    if (! $jabatan || $jabatan === '-') {
                        $jabatan = trim((string) ($stk->jabatan ?? '')) ?: (trim((string) ($stk->nama_instansi ?? '')) ?: '-');
                    }
                    if (! $golongan_pangkat || $golongan_pangkat === '-') {
                        $golongan_pangkat = trim((string) ($stk->golongan_pangkat ?? '')) ?: '-';
                    }
                }
                if (str_starts_with((string) $nip, 'STK-')) {
                    $nip = '-';
                }
            } elseif ($p->pegawai && ($tipeLower === 'organik' || $tipeLower === '')) {
                $nama = trim((string) ($p->pegawai->nama_gelar ?? '')) ?: (trim((string) ($p->pegawai->nama ?? '')) ?: '-');
                // If snapshot data is missing, fallback to current data
                if (!$jabatan || $jabatan === '-') $jabatan = $p->pegawai->jabatan ?? '-';
                if (!$golongan_pangkat || $golongan_pangkat === '-') {
                    $golongan = $p->pegawai->golongan ?? '-';
                    $pangkat = $p->pegawai->pangkat ?? '-';
                    $golongan_pangkat = $pangkat.' ('.$golongan.')';
                }
            } elseif ($p->mitra && $tipeLower === 'mitra') {
                $nama = trim((string) ($p->mitra->nama ?? '')) ?: '-';
            }

            $pegawaiData[] = [
                'nama' => $nama,
                'nip' => $nip,
                'jabatan' => $jabatan,
                'golongan_pangkat' => $golongan_pangkat,
            ];
        }

        // Sort by NIP ascending
        usort($pegawaiData, function ($a, $b) {
            return strcmp($a['nip'], $b['nip']);
        });

        // Add numbering
        foreach ($pegawaiData as $index => &$data) {
            $data['no'] = $index + 1;
        }
        unset($data);

        $TBS->MergeBlock('p', $pegawaiData);

        $menimbangData = $addition && $addition->menimbang !== null
            ? $addition->menimbang
            : ($permohonan ? $permohonan->menimbang : null);

        $normalizeList = function ($raw): array {
            if ($raw === null) {
                return [];
            }

            $list = [];
            if (is_array($raw)) {
                $list = $raw;
            } elseif (is_string($raw)) {
                $raw = trim($raw);
                if ($raw === '') {
                    return [];
                }
                $decoded = json_decode($raw, true);
                if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                    $list = $decoded;
                } else {
                    $list = [$raw];
                }
            } else {
                return [];
            }

            $out = [];
            foreach ($list as $item) {
                $text = '';
                if (is_string($item)) {
                    $text = trim($item);
                } elseif (is_array($item)) {
                    $text = isset($item['nama']) && is_string($item['nama']) ? trim($item['nama']) : '';
                }

                if ($text === '' || $text === '-') {
                    continue;
                }
                $out[] = $text;
            }

            return array_values($out);
        };

        $menimbangItems = is_array($menimbangData)
            ? $menimbangData
            : (empty($menimbangData) ? [] : [$menimbangData]);

        $menimbangText = isset($menimbangItems[0]) ? $menimbangItems[0] : '-';

        $defaultMengingat = $normalizeList(
            Config::getValue('SURTUG_MENGINGAT', $suratTugas->satuan_kerja_kode, [])
        );

        $additionMengingat = $normalizeList($addition ? $addition->mengingat : null);
        $permohonanMengingat = $normalizeList($permohonan ? $permohonan->mengingat : null);
        $dynamicMengingat = ! empty($additionMengingat)
            ? $additionMengingat
            : $permohonanMengingat;

        $mengingatItems = array_merge($defaultMengingat, $dynamicMengingat);
        $seenMengingat = [];
        $mengingatItems = array_values(array_filter(array_map(function ($t) use (&$seenMengingat) {
            $text = is_string($t) ? trim($t) : '';
            if ($text === '' || $text === '-') return null;
            $k = mb_strtolower($text);
            if (isset($seenMengingat[$k])) return null;
            $seenMengingat[$k] = true;
            return $text;
        }, $mengingatItems)));

        $mengingatText = count($mengingatItems) > 0
            ? implode("\n", array_map(function ($text, $idx) {
                return ($idx + 1).'. '.$text;
            }, $mengingatItems, array_keys($mengingatItems)))
            : '-';

        $mengingatList = array_map(function ($text) {
            return ['nama' => $text];
        }, $mengingatItems);

        if (! empty($mengingatList)) {
            $TBS->MergeBlock('q', $mengingatList);
        }

        $tglSurat = $suratTugas->tgl_surat
            ? Carbon::parse($suratTugas->tgl_surat)->locale('id')->isoFormat('D MMMM Y')
            : '......................';

        $pembebananText = $suratTugas->sumber_anggaran ?? 'Tanpa pembebanan anggaran';
        if ($suratTugas->kode_anggaran) {
            $pembebananText .= ' / '.$suratTugas->kode_anggaran;
        }

        $tanggalKegiatanFull = null;
        if ($suratTugas->tgl_berangkat && $suratTugas->tgl_pulang) {
            $mulai = Carbon::parse($suratTugas->tgl_berangkat)->locale('id')->isoFormat('D MMMM Y');
            $selesai = Carbon::parse($suratTugas->tgl_pulang)->locale('id')->isoFormat('D MMMM Y');
            $tanggalKegiatanFull = $mulai === $selesai ? $mulai : ($mulai.' s.d '.$selesai);
        }

        $satker = $suratTugas->satuanKerja;
        $unitKerja = $satker ? $satker->nama : 'BPS';
        if ($satker) {
            $unitKerja = preg_replace('/\bBPS\b/i', '', $unitKerja);
            $unitKerja = trim($unitKerja);
        }
        $ibukota = $satker ? ($satker->ibukota ?? 'Bandar Lampung') : 'Bandar Lampung';

        $kepalaPegawai = $satker ? $satker->kepalaPegawai : null;
        $kepalaNama = $kepalaPegawai ? ($kepalaPegawai->nama ?? $kepalaPegawai->nama_gelar) : null;
        $kepalaJabatan = $kepalaPegawai ? ($kepalaPegawai->jabatan ?? '') : '';

        $atasNama = '';
        if ($kepalaPegawai && $kepalaJabatan !== '') {
            $jabatanLower = mb_strtolower($kepalaJabatan);
            if (mb_strpos($jabatanLower, 'kepala bps') === false) {
                $atasNama = 'a.n.';
            }
        }

        $tujuanLokasi = $suratTugas->lokasi_tujuan ?? '-';
        $preposisiUntuk = ' ke ';
        $lokasiLower = mb_strtolower($tujuanLokasi);
        if (
            mb_strpos($lokasiLower, 'online') !== false ||
            mb_strpos($lokasiLower, 'daring') !== false ||
            mb_strpos($lokasiLower, 'hybrid') !== false
        ) {
            $preposisiUntuk = ' secara ';
        }
        $untukSurat = ($suratTugas->tujuan_kegiatan ?? '-').$preposisiUntuk.$tujuanLokasi;
        if ($tanggalKegiatanFull) {
            $untukSurat .= ' pada '.$tanggalKegiatanFull.'.';
        }

        $suratData = [
            'no_surat' => $suratTugas->no_surat,
            'nomor_surat_tugas' => $suratTugas->no_surat,
            'menimbang_surat' => $menimbangText,
            'menimbang' => $menimbangText,
            'mengingat_surat' => $mengingatList,
            'mengingat' => $mengingatText,
            'pembebanan_surat' => $pembebananText,
            'untuk_surat' => $untukSurat,
            'tujuan' => $untukSurat,
            'tgl_surat' => $tglSurat,
            'tanggal_surat' => $tglSurat,
            'lokasi' => $tujuanLokasi,
            'tanggal_kegiatan' => $tanggalKegiatanFull ?? '-',
            'lama_hari' => $suratTugas->lama_hari ?? '-',
            'unit_kerja' => $unitKerja,
            'unit_kerja_kop' => strtoupper($unitKerja),
            'kop_surat' => $unitKerja,
            'ibukota' => $ibukota,
            'kepala_bps' => $kepalaNama ?? '-',
            'nama_kepala' => $kepalaNama ?? '-',
            'atas_nama' => $atasNama,
        ];

        $TBS->MergeField('surat', $suratData);

        $filename = 'Surat_Tugas_'.Str::slug($suratTugas->no_surat ?? ('ID-'.$suratTugas->id)).'.docx';

        $tempFile = tempnam(sys_get_temp_dir(), 'surtug_');
        $TBS->Show(OPENTBS_FILE, $tempFile);

        return response()->download($tempFile, $filename)->deleteFileAfterSend(true);
    }

    /**
     * Generate Surat Tugas dalam bentuk PDF menggunakan mPDF.
     *
     * File akan disimpan di storage/app/generates/surat-tugas dengan nama
     * yang selaras dengan format Word: Surat_Tugas_{no_surat}.pdf.
     */
    public function generatePdf(string $slug)
    {
        $suratTugas = PerjadinSuratTugas::with([
            'satuanKerja',
            'permohonan',
            'pelaksanas.pegawai',
            'pelaksanas.mitra',
            'pelaksanas.stakeholder',
            'addition',
        ])->where('slug', $slug)->first();

        if (! $suratTugas) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas not found',
            ], 404);
        }

        $permohonan = $suratTugas->permohonan;
        $addition = $suratTugas->addition;
        $pelaksanas = $suratTugas->pelaksanas ?? collect();

        $pegawaiData = [];
        foreach ($pelaksanas as $p) {
            $nama = '-';
            $nip = '-';
            $jabatan = '-';
            $golongan = '-';
            $pangkat = '-';

            $tipeLower = strtolower(trim((string) ($p->tipe_pelaksana ?? '')));

            if ($tipeLower === 'stakeholder') {
                $stk = $p->resolveStakeholder();
                if ($stk) {
                    $nama = trim((string) ($stk->nama_gelar ?? '')) ?: (trim((string) ($stk->nama ?? '')) ?: '-');
                    $nip = trim((string) ($stk->nip ?? '')) ?: '-';
                    $jabatan = trim((string) ($p->jabatan ?? '')) ?: (trim((string) ($stk->jabatan ?? '')) ?: (trim((string) ($stk->nama_instansi ?? '')) ?: '-'));
                    $golongan = trim((string) ($p->pangkat_golongan ?? '')) ?: (trim((string) ($stk->golongan_pangkat ?? '')) ?: '-');
                }
            } elseif ($p->pegawai) {
                $nama = trim((string) ($p->pegawai->nama_gelar ?? '')) ?: (trim((string) ($p->pegawai->nama ?? '')) ?: '-');
                $nip = $p->pegawai->nip_baru ?? '-';
                $jabatan = $p->pegawai->jabatan ?? '-';
                $golongan = $p->pegawai->golongan ?? '-';
                $pangkat = $p->pegawai->pangkat ?? '-';
            } elseif ($p->mitra) {
                $nama = trim((string) ($p->mitra->nama ?? '')) ?: '-';
                $nip = $p->mitra->nik_nip ?? '-';
                $jabatan = 'Mitra Statistik'; // Or appropriate default
            }

            $pegawaiData[] = [
                'nama' => $nama,
                'nip' => $nip,
                'jabatan' => $jabatan,
                'golongan' => $golongan,
                'pangkat' => $pangkat,
            ];
        }

        // Sort by NIP ascending
        usort($pegawaiData, function ($a, $b) {
            return strcmp($a['nip'], $b['nip']);
        });

        // Add numbering and populate namaList
        $namaList = [];
        foreach ($pegawaiData as $index => &$data) {
            $data['no'] = $index + 1;
            $namaList[] = $data['nama'];
        }
        unset($data);

        $menimbangData = $addition && $addition->menimbang !== null
            ? $addition->menimbang
            : ($permohonan ? $permohonan->menimbang : null);

        $normalizeList = function ($raw): array {
            if ($raw === null) {
                return [];
            }

            $list = [];
            if (is_array($raw)) {
                $list = $raw;
            } elseif (is_string($raw)) {
                $raw = trim($raw);
                if ($raw === '') {
                    return [];
                }
                $decoded = json_decode($raw, true);
                if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                    $list = $decoded;
                } else {
                    $list = [$raw];
                }
            } else {
                return [];
            }

            $out = [];
            foreach ($list as $item) {
                $text = '';
                if (is_string($item)) {
                    $text = trim($item);
                } elseif (is_array($item)) {
                    $text = isset($item['nama']) && is_string($item['nama']) ? trim($item['nama']) : '';
                }

                if ($text === '' || $text === '-') {
                    continue;
                }
                $out[] = $text;
            }

            return array_values($out);
        };

        $menimbangItems = is_array($menimbangData)
            ? $menimbangData
            : (empty($menimbangData) ? [] : [$menimbangData]);

        $menimbangText = isset($menimbangItems[0]) ? $menimbangItems[0] : '-';

        $defaultMengingat = $normalizeList(
            Config::getValue('SURTUG_MENGINGAT', $suratTugas->satuan_kerja_kode, [])
        );

        $additionMengingat = $normalizeList($addition ? $addition->mengingat : null);
        $permohonanMengingat = $normalizeList($permohonan ? $permohonan->mengingat : null);
        $dynamicMengingat = ! empty($additionMengingat)
            ? $additionMengingat
            : $permohonanMengingat;

        $mengingatItems = array_merge($defaultMengingat, $dynamicMengingat);
        $seenMengingat = [];
        $mengingatItems = array_values(array_filter(array_map(function ($t) use (&$seenMengingat) {
            $text = is_string($t) ? trim($t) : '';
            if ($text === '' || $text === '-') return null;
            $k = mb_strtolower($text);
            if (isset($seenMengingat[$k])) return null;
            $seenMengingat[$k] = true;
            return $text;
        }, $mengingatItems)));

        $tglSurat = $suratTugas->tgl_surat
            ? Carbon::parse($suratTugas->tgl_surat)->locale('id')->isoFormat('D MMMM Y')
            : '......................';

        $pembebananText = $suratTugas->sumber_anggaran ?? 'Tanpa pembebanan anggaran';
        if ($suratTugas->kode_anggaran) {
            $pembebananText .= ' / '.$suratTugas->kode_anggaran;
        }

        $tanggalKegiatanFull = null;
        if ($suratTugas->tgl_berangkat && $suratTugas->tgl_pulang) {
            $mulai = Carbon::parse($suratTugas->tgl_berangkat)->locale('id')->isoFormat('D MMMM Y');
            $selesai = Carbon::parse($suratTugas->tgl_pulang)->locale('id')->isoFormat('D MMMM Y');
            $tanggalKegiatanFull = $mulai === $selesai ? $mulai : ($mulai.' s.d '.$selesai);
        }

        $satker = $suratTugas->satuanKerja;
        $unitKerja = $satker ? $satker->nama : 'BPS';
        if ($satker) {
            $unitKerja = preg_replace('/\bBPS\b/i', '', $unitKerja);
            $unitKerja = trim($unitKerja);
        }
        $ibukota = $satker ? ($satker->ibukota ?? 'Bandar Lampung') : 'Bandar Lampung';

        $kepalaPegawai = $satker ? $satker->kepalaPegawai : null;
        $kepalaNama = $kepalaPegawai ? ($kepalaPegawai->nama ?? $kepalaPegawai->nama_gelar) : null;
        $kepalaJabatan = $kepalaPegawai ? ($kepalaPegawai->jabatan ?? '') : '';

        $atasNama = '';
        if ($kepalaPegawai && $kepalaJabatan !== '') {
            $jabatanLower = mb_strtolower($kepalaJabatan);
            if (mb_strpos($jabatanLower, 'kepala bps') === false) {
                $atasNama = 'a.n.';
            }
        }

        $tujuanLokasi = $suratTugas->lokasi_tujuan ?? '-';
        $preposisiUntuk = ' ke ';
        $lokasiLower = mb_strtolower($tujuanLokasi);
        if (
            mb_strpos($lokasiLower, 'online') !== false ||
            mb_strpos($lokasiLower, 'daring') !== false ||
            mb_strpos($lokasiLower, 'hybrid') !== false
        ) {
            $preposisiUntuk = ' secara ';
        }
        $untukSurat = ($suratTugas->tujuan_kegiatan ?? '-').$preposisiUntuk.$tujuanLokasi;
        if ($tanggalKegiatanFull) {
            $untukSurat .= ' pada '.$tanggalKegiatanFull.'.';
        }

        $kepadaSingle = null;
        $kepadaList = [];
        $lampiranPelaksana = [];

        $jumlahPelaksana = count($namaList);
        if ($jumlahPelaksana === 1) {
            $kepadaSingle = $namaList[0];
        } elseif ($jumlahPelaksana > 1 && $jumlahPelaksana <= 3) {
            $kepadaList = $namaList;
        } elseif ($jumlahPelaksana > 3) {
            $lampiranPelaksana = $pegawaiData;
        }

        $suratData = [
            'no_surat' => $suratTugas->no_surat,
            'menimbang_surat' => $menimbangText,
            'mengingat_surat' => array_map(function ($text) {
                return ['nama' => $text];
            }, $mengingatItems),
            'pembebanan_surat' => $pembebananText,
            'untuk_surat' => $untukSurat,
            'tujuan' => $untukSurat,
            'tgl_surat' => $tglSurat,
            'lokasi' => $tujuanLokasi,
            'tanggal_kegiatan' => $tanggalKegiatanFull ?? '-',
            'lama_hari' => $suratTugas->lama_hari ?? '-',
            'unit_kerja' => $unitKerja,
            'unit_kerja_kop' => strtoupper($unitKerja),
            'ibukota' => $ibukota,
            'nama_kepala' => $kepalaNama ?? '-',
            'atas_nama' => $atasNama,
        ];

        $html = view('pdf.surat_tugas', [
            'surat' => $suratData,
            'kepadaSingle' => $kepadaSingle,
            'kepadaList' => $kepadaList,
            'lampiranPelaksana' => $lampiranPelaksana,
        ])->render();

        // Prioritaskan folder public/fonts (sejajar dengan storage/), bukan di dalam storage/
        $candidateDirs = array_values(array_filter([
            public_path('fonts'),
            base_path('fonts'),
        ], fn ($dir) => is_dir($dir)));

        $fontCandidates = [
            'arial' => [
                'R' => ['Arial - Regular.ttf', 'arial.ttf', 'Arial.ttf'],
                'B' => ['Arial - Bold.ttf', 'arialbd.ttf', 'Arial-Bold.ttf'],
                'I' => ['Arial - Italic.ttf', 'ariali.ttf', 'Arial-Italic.ttf'],
                'BI' => ['Arial - Bold Italic.ttf', 'arialbi.ttf', 'Arial-BoldItalic.ttf'],
            ],
            'bookmanoldstyle' => [
                'R' => ['BookmanOldStyle - Regular.ttf', 'BOOKOS.TTF', 'bookos.ttf', 'BKMAN.TTF'],
                'B' => ['BookmanOldStyle - Bold.ttf', 'BOOKOSB.TTF', 'bookosb.ttf'],
                'I' => ['BookmanOldStyle - Italic.ttf', 'BOOKOSI.TTF', 'bookosi.ttf'],
                'BI' => ['BookmanOldStyle - Bold Italic.ttf', 'BOOKOSBI.TTF', 'bookosbi.ttf'],
            ],
        ];

        $customFonts = [];
        $usedDirs = [];

        foreach ($fontCandidates as $familyKey => $variants) {
            $resolved = [];
            foreach ($variants as $variantKey => $files) {
                $found = null;
                foreach ($candidateDirs as $dir) {
                    foreach ($files as $filename) {
                        if (is_file($dir.DIRECTORY_SEPARATOR.$filename)) {
                            $found = $filename;
                            $usedDirs[$dir] = true;
                            break 2;
                        }
                    }
                }
                if ($found) {
                    $resolved[$variantKey] = $found;
                }
            }
            if (! empty($resolved['R'])) {
                $customFonts[$familyKey] = $resolved;
            }
        }

        $configVars = (new \Mpdf\Config\ConfigVariables())->getDefaults();
        $fontVars = (new \Mpdf\Config\FontVariables())->getDefaults();

        $fontDirs = array_values(array_unique(array_merge($configVars['fontDir'] ?? [], array_keys($usedDirs))));
        $fontData = $fontVars['fontdata'] ?? [];
        foreach ($customFonts as $familyKey => $variants) {
            $fontData[$familyKey] = $variants;
        }

        $defaultFont = isset($customFonts['bookmanoldstyle']) ? 'bookmanoldstyle' : 'dejavuserif';

        $mpdf = new \Mpdf\Mpdf([
            'format' => [215, 330],
            'fontDir' => $fontDirs,
            'fontdata' => $fontData,
            'default_font' => $defaultFont,
            'list_auto_mode' => 'browser',
        ]);
        $mpdf->list_auto_mode = 'browser';
        $mpdf->WriteHTML($html);

        $noSurat = $suratTugas->no_surat ?? ('ID-'.$suratTugas->id);
        $safeNoSurat = str_replace(['/', '\\'], '-', $noSurat);
        $filename = 'Surat Tugas_'.$safeNoSurat.'.pdf';
        $mpdf->SetTitle($filename);

        // $dir = storage_path('app/generates/surat-tugas');
        // if (!is_dir($dir)) {
        //     mkdir($dir, 0755, true);
        // }

        // $fullPath = $dir . '/' . $filename;
        // $mpdf->Output($fullPath, \Mpdf\Output\Destination::FILE);

        // return response()->download($fullPath, $filename);

        return $mpdf->Output($filename, \Mpdf\Output\Destination::INLINE);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id, Request $request)
    {
        $suratTugas = PerjadinSuratTugas::where('slug', $id)->first();

        if (! $suratTugas) {
            $suratTugas = PerjadinSuratTugas::find($id);
        }

        if (! $suratTugas) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas not found',
            ], 404);
        }

        $user = $request->user();
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_destroy_admin');

        // Cek apakah laporan sudah finish
        $laporan = $suratTugas->laporan;
        if (! $isAdmin && $laporan && $laporan->status_laporan === 'finish') {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas cannot be deleted because linked Laporan is already finished',
            ], 422);
        }

        // Delete file if exists
        if ($suratTugas->file_path) {
            app(\App\Services\UploaderStorageService::class)->delete($suratTugas->file_path);
        }

        $suratTugas->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Surat Tugas deleted successfully',
        ]);
    }

    public function uploadFile(Request $request, string $id)
    {
        $suratTugas = PerjadinSuratTugas::where('slug', $id)->first();

        if (! $suratTugas) {
            $suratTugas = PerjadinSuratTugas::find($id);
        }

        if (! $suratTugas) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas not found',
            ], 404);
        }

        $request->validate([
            'file_surat_tugas' => 'required|file|mimes:pdf|max:1024',
        ]);

        $uploader = app(\App\Services\UploaderStorageService::class);
        if ($suratTugas->file_path) {
            $uploader->delete($suratTugas->file_path);
        }

        $file = $request->file('file_surat_tugas');
        $extension = $file->getClientOriginalExtension() ?: 'pdf';
        $noSurat = $suratTugas->no_surat ?: ('surat-tugas-'.$suratTugas->id);
        $safeNoSurat = str_replace(['/', '\\'], '-', $noSurat);
        $filename = 'Surat-Tugas_'.$safeNoSurat.'.'.$extension;
        $tahun = $suratTugas->tgl_surat ? \Carbon\Carbon::parse($suratTugas->tgl_surat)->format('Y') : date('Y');
        $path = $uploader->upload($file, 'penugasan/surat-tugas', $suratTugas->satuan_kerja_kode, $tahun, $filename);

        $suratTugas->file_path = $path;
        $suratTugas->save();

        return response()->json([
            'status' => 'success',
            'message' => 'File Surat Tugas uploaded successfully',
            'data' => $suratTugas,
        ]);
    }

    /**
     * View Surat Tugas PDF (Inline).
     * Jika file E-TTD sudah diunggah, tampilkan file E-TTD tersebut.
     * Jika belum diunggah, fallback otomatis ke generate-pdf (surat tugas belum E-TTD).
     */
    public function download(string $id)
    {
        $suratTugas = PerjadinSuratTugas::where('slug', $id)->first();

        if (! $suratTugas) {
            $suratTugas = PerjadinSuratTugas::find($id);
        }

        if (! $suratTugas) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas not found',
            ], 404);
        }

        // Jika file E-TTD sudah diunggah dan ada di storage (lokal atau uploader), tampilkan berkas E-TTD
        $uploader = app(\App\Services\UploaderStorageService::class);
        if ($suratTugas->file_path && $uploader->exists($suratTugas->file_path)) {
            if ($suratTugas->no_surat) {
                $safeNoSurat = str_replace(['/', '\\'], '-', $suratTugas->no_surat);
                $downloadName = 'Surat Tugas_'.$safeNoSurat.'.pdf';
            } else {
                $downloadName = basename($suratTugas->file_path);
            }

            return $uploader->readResponse($suratTugas->file_path, $downloadName);
        }

        // Jika file E-TTD belum diunggah, tampilkan surat tugas belum E-TTD (generated PDF)
        return $this->generatePdf($suratTugas->slug ?: $id);
    }

    private function parsePelaksanaInput($rawPelaksana)
    {
        if ($rawPelaksana === null || $rawPelaksana === '') {
            return null;
        }

        if (! is_array($rawPelaksana)) {
            return null;
        }

        $decoded = $rawPelaksana;

        if (! is_array($decoded) || empty($decoded)) {
            return null;
        }

        $pegawaiList = [];
        $mitraList = [];
        $stakeholderList = [];

        $isArrayOfBlocks = isset($decoded[0]) && is_array($decoded[0]) && (isset($decoded[0]['pegawai_ids']) || isset($decoded[0]['mitra_ids']) || isset($decoded[0]['stakeholder_ids']));

        if ($isArrayOfBlocks) {
            foreach ($decoded as $blockIndex => $block) {
                $tglBerangkat = $block['tgl_berangkat'] ?? null;
                $tglPulang = $block['tgl_pulang'] ?? null;

                $lokasiTujuan = null;
                if (! empty($block['lokasi_tujuan'])) {
                    $lokasiTujuan = $block['lokasi_tujuan'];
                } elseif (! empty($block['tujuan_lainnya'])) {
                    $lokasiTujuan = $block['tujuan_lainnya'];
                } elseif (! empty($block['tujuan_satuan_kerja_kode'])) {
                    $satker = SatuanKerja::where('kode', $block['tujuan_satuan_kerja_kode'])->first();
                    if ($satker) {
                        $lokasiTujuan = trim(str_ireplace('BPS', '', $satker->nama));
                    }
                }

                $ketuaId = $block['ketua_pelaksana_id'] ?? null;
                $blockIsKetua = $block['is_ketua_tim'] ?? false;

                $pegawaiIds = $block['pegawai_ids'] ?? [];
                foreach ($pegawaiIds as $pid) {
                    $isKetua = $blockIsKetua && $ketuaId && (string) $pid === (string) $ketuaId;
                    $pegawaiList[] = [
                        'pegawai_id' => $pid,
                        'is_ketua_tim' => $isKetua,
                        'tgl_berangkat' => $tglBerangkat,
                        'tgl_pulang' => $tglPulang,
                        'lokasi_tujuan' => $lokasiTujuan,
                        'block_index' => $blockIndex,
                    ];
                }

                $mitraIds = $block['mitra_ids'] ?? [];
                foreach ($mitraIds as $mid) {
                    $isKetua = $blockIsKetua && $ketuaId && (string) $mid === (string) $ketuaId;
                    $mitraList[] = [
                        'mitra_id' => $mid,
                        'is_ketua_tim' => $isKetua,
                        'tgl_berangkat' => $tglBerangkat,
                        'tgl_pulang' => $tglPulang,
                        'lokasi_tujuan' => $lokasiTujuan,
                        'block_index' => $blockIndex,
                    ];
                }

                $stakeholderIds = $block['stakeholder_ids'] ?? [];
                foreach ($stakeholderIds as $sid) {
                    $isKetua = $blockIsKetua && $ketuaId && (string) $sid === (string) $ketuaId;
                    $stakeholderList[] = [
                        'stakeholder_id' => $sid,
                        'is_ketua_tim' => $isKetua,
                        'tgl_berangkat' => $tglBerangkat,
                        'tgl_pulang' => $tglPulang,
                        'lokasi_tujuan' => $lokasiTujuan,
                        'block_index' => $blockIndex,
                    ];
                }
            }
        } else {
            $pegawaiList = $decoded['pegawai'] ?? [];
            $mitraList = $decoded['mitra'] ?? [];
            $stakeholderList = $decoded['stakeholder'] ?? [];
        }

        if (empty($pegawaiList) && empty($mitraList) && empty($stakeholderList)) {
            return null;
        }

        return [
            'pegawai' => $pegawaiList,
            'mitra' => $mitraList,
            'stakeholder' => $stakeholderList,
        ];
    }

    public function downloadTemplate()
    {
        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();

        $headers = [
            'Kode Satuan Kerja',
            'No Surat',
            'Tgl Surat',
            'Judul',
            'Tujuan Kegiatan',
            'Lokasi Tujuan',
            'Tgl Berangkat',
            'Tgl Pulang',
            'Output',
            'Pelaksana Tugas (NIP, pisahkan koma jika >1)',
            'Kategori Pelaksana',
            'Pembebanan (Kode Anggaran, kosong jika tanpa)',
            'Sumber Anggaran',
            'Tahun Anggaran',
            'Menimbang',
            'Mengingat (pisahkan koma jika >1)',
        ];

        $col = 'A';
        foreach ($headers as $header) {
            $sheet->setCellValue($col.'1', $header);
            $sheet->getStyle($col.'1')->getFont()->setBold(true);
            $col++;
        }

        $exampleRow = [
            '12345',
            'B-123/18000/KP.650/2026',
            '2026-05-01',
            'Surat Tugas Koordinasi Data',
            'Koordinasi pengumpulan data statistik di wilayah',
            'Jakarta',
            '2026-05-03',
            '2026-05-05',
            'Laporan',
            '123456789012345678,987654321098765432',
            'organik',
            '521212',
            'DIPA-BPS Provinsi',
            '2026',
            'Dalam rangka pelaksanaan kegiatan...',
            'Undang-Undang Nomor 16 Tahun 1997 tentang Statistik,Peraturan Pemerintah Nomor 51 Tahun 1999',
        ];

        $col = 'A';
        foreach ($exampleRow as $value) {
            $sheet->setCellValue($col.'2', $value);
            $col++;
        }

        $sheet->getColumnDimension('A')->setWidth(20);
        $sheet->getColumnDimension('B')->setWidth(35);
        $sheet->getColumnDimension('C')->setWidth(15);
        $sheet->getColumnDimension('D')->setWidth(40);
        $sheet->getColumnDimension('E')->setWidth(50);
        $sheet->getColumnDimension('F')->setWidth(25);
        $sheet->getColumnDimension('G')->setWidth(15);
        $sheet->getColumnDimension('H')->setWidth(15);
        $sheet->getColumnDimension('I')->setWidth(15);
        $sheet->getColumnDimension('J')->setWidth(40);
        $sheet->getColumnDimension('K')->setWidth(20);
        $sheet->getColumnDimension('L')->setWidth(20);
        $sheet->getColumnDimension('M')->setWidth(25);
        $sheet->getColumnDimension('N')->setWidth(15);
        $sheet->getColumnDimension('O')->setWidth(40);
        $sheet->getColumnDimension('P')->setWidth(50);

        $writer = new Xlsx($spreadsheet);

        $tempFile = tempnam(sys_get_temp_dir(), 'template_surat_tugas_');
        $writer->save($tempFile);

        return response()->download($tempFile, 'Template_Import_Surat_Tugas.xlsx')->deleteFileAfterSend(true);
    }

    public function import(Request $request)
    {
        $user = $request->user();
        if (! RoleGroups::hasGroup($user, 'superadmin')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akses ditolak. Hanya superadmin yang dapat mengimpor data.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'file' => 'required|file|mimes:xlsx,xls,csv',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validasi file gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            DB::beginTransaction();
            $import = new SuratTugasImport;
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
     * Cek apakah user memiliki role Admin atau Superadmin.
     */
    private function isAdminOrSuperadmin($user): bool
    {
        return RoleGroups::hasGroup($user, 'admin');
    }

    /**
     * Generate Link Laporan Publik pada tabel perjadin_laporan_public_links (khusus Admin & Superadmin).
     * Masa berlaku: 1 hari, 3 hari, atau maksimal 7 hari.
     */
    public function generatePublicLink(Request $request, string $id)
    {
        if (! $this->isAdminOrSuperadmin($request->user())) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya Admin atau Superadmin yang berwenang membuat link laporan publik.',
            ], 403);
        }

        $request->validate([
            'duration_days' => 'required|integer|in:1,3,7',
        ], [
            'duration_days.required' => 'Pilih masa berlaku link (1, 3, atau 7 hari).',
            'duration_days.in' => 'Masa berlaku link hanya diperbolehkan 1 hari, 3 hari, atau maksimal 7 hari.',
        ]);

        $suratTugas = PerjadinSuratTugas::with('laporan')
            ->where('slug', $id)
            ->orWhere('id', $id)
            ->first();

        if (! $suratTugas) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat tugas tidak ditemukan.',
            ], 404);
        }

        if ($suratTugas->laporan && in_array(strtolower((string) $suratTugas->laporan->status_laporan), ['approve', 'approved', 'finish', 'selesai'], true)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan untuk surat tugas ini sudah disetujui/selesai sehingga link publik tidak dapat dibuat.',
            ], 422);
        }

        $days = (int) $request->input('duration_days');
        $expiresAt = now()->addDays($days);

        $link = DB::transaction(function () use ($suratTugas, $expiresAt, $request) {
            // Nonaktifkan link aktif sebelumnya untuk surat tugas ini
            PerjadinLaporanPublicLink::where('surat_tugas_id', $suratTugas->id)
                ->where('is_active', true)
                ->update(['is_active' => false]);

            return PerjadinLaporanPublicLink::create([
                'surat_tugas_id' => $suratTugas->id,
                'token' => Str::random(40),
                'pin_hash' => null,
                'pin_set_at' => null,
                'expires_at' => $expiresAt,
                'is_active' => true,
                'created_by' => $request->user()?->id,
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => "Link laporan publik berhasil dibuat dan berlaku selama {$days} hari.",
            'data' => [
                'id' => $link->id,
                'surat_tugas_id' => $suratTugas->id,
                'token' => $link->token,
                'expires_at' => $link->expires_at?->toIso8601String(),
                'has_pin' => $link->has_pin,
                'is_active' => $link->is_active,
                'is_valid' => $link->is_valid,
            ],
        ]);
    }

    /**
     * Nonaktifkan / cabut Link Laporan Publik (khusus Admin & Superadmin).
     */
    public function revokePublicLink(Request $request, string $id)
    {
        if (! $this->isAdminOrSuperadmin($request->user())) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya Admin atau Superadmin yang berwenang menonaktifkan link laporan publik.',
            ], 403);
        }

        $suratTugas = PerjadinSuratTugas::where('slug', $id)
            ->orWhere('id', $id)
            ->first();

        if (! $suratTugas) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat tugas tidak ditemukan.',
            ], 404);
        }

        PerjadinLaporanPublicLink::where('surat_tugas_id', $suratTugas->id)
            ->where('is_active', true)
            ->update(['is_active' => false]);

        return response()->json([
            'status' => 'success',
            'message' => 'Link laporan publik berhasil dinonaktifkan.',
            'data' => null,
        ]);
    }

    /**
     * Reset PIN 6 digit pada Link Laporan Publik yang masih aktif (khusus Admin & Superadmin).
     */
    public function resetPublicPin(Request $request, string $id)
    {
        if (! $this->isAdminOrSuperadmin($request->user())) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya Admin atau Superadmin yang berwenang mereset PIN laporan publik.',
            ], 403);
        }

        $suratTugas = PerjadinSuratTugas::with('activePublicLink')
            ->where('slug', $id)
            ->orWhere('id', $id)
            ->first();

        if (! $suratTugas) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat tugas tidak ditemukan.',
            ], 404);
        }

        $activeLink = $suratTugas->activePublicLink;
        if (! $activeLink || ! $activeLink->is_valid) {
            return response()->json([
                'status' => 'error',
                'message' => 'Link laporan publik belum aktif atau sudah kedaluwarsa.',
            ], 422);
        }

        $activeLink->update([
            'pin_hash' => null,
            'pin_set_at' => null,
        ]);

        $activeLink->refresh();

        return response()->json([
            'status' => 'success',
            'message' => 'PIN 6 digit berhasil direset. Pelaksana dapat membuat PIN baru saat membuka link.',
            'data' => [
                'id' => $activeLink->id,
                'surat_tugas_id' => $suratTugas->id,
                'token' => $activeLink->token,
                'expires_at' => $activeLink->expires_at?->toIso8601String(),
                'has_pin' => $activeLink->has_pin,
                'is_active' => $activeLink->is_active,
                'is_valid' => $activeLink->is_valid,
            ],
        ]);
    }
}
