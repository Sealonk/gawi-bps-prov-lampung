<?php

namespace App\Http\Controllers\PerjalananDinas;

use App\Http\Controllers\Controller;
use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinLaporanFoto;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinSuratTugas;
use App\Support\RoleGroups;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class LaporanController extends Controller
{
    private function mapStatusLaporanToWorkflowStatus(?string $statusLaporan): string
    {
        $status = strtolower(trim((string) $statusLaporan));

        if ($status === '' || $status === 'draft') {
            return 'create';
        }

        if (in_array($status, ['submit', 'approve', 'finish'], true)) {
            return $status;
        }

        return $status;
    }

    private function getExecutorNipBaruFromRequest(Request $request): ?string
    {
        $user = $request->user();
        if ($user && $user->nip_baru) {
            return trim((string) $user->nip_baru) ?: null;
        }

        if ($user && $user->pegawai_id) {
            $pegawai = Pegawai::find($user->pegawai_id);
            if ($pegawai && $pegawai->nip_baru) {
                return trim((string) $pegawai->nip_baru) ?: null;
            }
        }

        return null;
    }

    private function isPelaksanaOrganik(Request $request, PerjadinLaporan $laporan): bool
    {
        $nipBaru = trim((string) ($this->getExecutorNipBaruFromRequest($request) ?? ''));
        if ($nipBaru === '') {
            return false;
        }

        $laporan->loadMissing('suratTugas.pelaksanas');
        if (! $laporan->suratTugas || ! $laporan->suratTugas->pelaksanas) {
            return false;
        }

        return $laporan->suratTugas->pelaksanas->contains(function ($p) use ($nipBaru) {
            $nip = trim((string) ($p->nip_nik ?? ''));
            $tipe = strtolower(trim((string) ($p->tipe_pelaksana ?? '')));

            return $nip !== '' && $nip === $nipBaru && $tipe === 'organik';
        });
    }

    private function logLaporanStatus(string $laporanId, string $status, ?string $executorNipBaru = null, ?string $catatan = null): void
    {
        $normalized = strtolower(trim($status));
        if (! in_array($normalized, ['create', 'submit', 'approve', 'reject', 'finish'], true)) {
            return;
        }

        $lastStatus = DB::table('perjadin_laporan_status_logs')
            ->where('laporan_id', $laporanId)
            ->orderByDesc('id')
            ->value('status');

        if ($lastStatus === $normalized) {
            return;
        }

        DB::table('perjadin_laporan_status_logs')->insert([
            'laporan_id' => $laporanId,
            'status' => $normalized,
            'eksekutor_nip_baru' => $executorNipBaru,
            'catatan' => $catatan,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function canViewAllLaporan($user): bool
    {
        return RoleGroups::hasGroup($user, 'perjadin_manager');
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $pegawaiId = $user ? $user->pegawai_id : null;
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_admin') || RoleGroups::hasGroup($user, 'admin');

        $satkerKode = null;
        if (! $isAdmin && $pegawaiId) {
            $pegawai = Pegawai::find($pegawaiId);
            if ($pegawai) {
                $satkerKode = $pegawai->satuan_kerja_kode;
            }
        }

        $selectedSatker = $satkerKode ?: ($request->filled('satuan_kerja_kode') ? $request->satuan_kerja_kode : null);

        $query = PerjadinLaporan::with([
            'suratTugas.satuanKerja',
            'suratTugas.pelaksanas.pegawai:id,nip_baru,nama,nama_gelar',
            'suratTugas.pelaksanas.mitra:id,nik_nip,nama',
            'suratTugas.pelaksanas.stakeholder:id,nip,nama,nama_gelar',
            'pembuatLaporan:id,nip_baru,nama,nama_gelar',
            'ketuaTim:id,nip_baru,nama,nama_gelar',
        ]);

        if ($selectedSatker) {
            $query->whereHas('suratTugas', function ($q) use ($selectedSatker) {
                $q->where('satuan_kerja_kode', $selectedSatker);
            });
        }

        if (! $isAdmin && $pegawaiId) {
            $pegawai = Pegawai::find($pegawaiId);
            if ($pegawai && $pegawai->nip_baru) {
                $nipBaru = $pegawai->nip_baru;
                $query->whereHas('suratTugas.pelaksanas', function ($q) use ($nipBaru) {
                    $q->where('nip_nik', $nipBaru)->where('tipe_pelaksana', 'Organik');
                });
            }
        }

        if ($request->filled('tahun')) {
            $query->whereHas('suratTugas', function ($q) use ($request) {
                $q->whereYear('tgl_surat', $request->tahun);
            });
        }

        if ($request->has('surat_tugas_id')) {
            $query->where('surat_tugas_id', $request->surat_tugas_id);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->whereHas('suratTugas', function ($q) use ($search) {
                $q->where('no_surat', 'like', "%{$search}%")
                    ->orWhere('judul', 'like', "%{$search}%")
                    ->orWhere('tujuan_kegiatan', 'like', "%{$search}%")
                    ->orWhere('lokasi_tujuan', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status')) {
            $status = strtolower(trim($request->status));
            if ($status === 'draft') {
                $query->where(function ($q) {
                    $q->where('status_laporan', 'draft')
                        ->orWhere('status_laporan', 'create');
                });
            } else {
                $query->where('status_laporan', $status);
            }
        }

        $perPage = $request->query('per_page', $request->query('limit', 10));
        $data = $query->latest()->paginate($perPage);

        // Summary metrics query (unfiltered by status, but respects satker, tahun, search, and user access)
        $summaryQuery = PerjadinLaporan::query();
        if ($selectedSatker) {
            $summaryQuery->whereHas('suratTugas', function ($q) use ($selectedSatker) {
                $q->where('satuan_kerja_kode', $selectedSatker);
            });
        }

        if (! $isAdmin && $pegawaiId) {
            $pegawai = Pegawai::find($pegawaiId);
            if ($pegawai && $pegawai->nip_baru) {
                $nipBaru = $pegawai->nip_baru;
                $summaryQuery->whereHas('suratTugas.pelaksanas', function ($q) use ($nipBaru) {
                    $q->where('nip_nik', $nipBaru)->where('tipe_pelaksana', 'Organik');
                });
            }
        }

        if ($request->filled('tahun')) {
            $summaryQuery->whereHas('suratTugas', function ($q) use ($request) {
                $q->whereYear('tgl_surat', $request->tahun);
            });
        }

        if ($request->has('surat_tugas_id')) {
            $summaryQuery->where('surat_tugas_id', $request->surat_tugas_id);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $summaryQuery->whereHas('suratTugas', function ($q) use ($search) {
                $q->where('no_surat', 'like', "%{$search}%")
                    ->orWhere('judul', 'like', "%{$search}%")
                    ->orWhere('tujuan_kegiatan', 'like', "%{$search}%")
                    ->orWhere('lokasi_tujuan', 'like', "%{$search}%");
            });
        }

        $statusCounts = (clone $summaryQuery)
            ->selectRaw('status_laporan, count(*) as total')
            ->groupBy('status_laporan')
            ->pluck('total', 'status_laporan')
            ->toArray();

        $draftCount = (int) (($statusCounts['draft'] ?? 0) + ($statusCounts['create'] ?? 0));
        $submitCount = (int) ($statusCounts['submit'] ?? 0);
        $approveCount = (int) ($statusCounts['approve'] ?? 0);
        $rejectCount = (int) ($statusCounts['reject'] ?? 0);
        $finishCount = (int) ($statusCounts['finish'] ?? 0);
        $totalCount = $draftCount + $submitCount + $approveCount + $rejectCount + $finishCount;

        $summary = [
            'total' => $totalCount,
            'draft' => $draftCount,
            'submit' => $submitCount,
            'approve' => $approveCount,
            'reject' => $rejectCount,
            'finish' => $finishCount,
        ];

        $laporanIds = $data->getCollection()->pluck('id')->values()->all();
        $latestStatusByLaporanId = [];
        $latestCatatanByLaporanId = [];
        if (! empty($laporanIds)) {
            $rows = DB::table('perjadin_laporan_status_logs')
                ->select(['laporan_id', 'status', 'catatan', 'id'])
                ->whereIn('laporan_id', $laporanIds)
                ->orderBy('id')
                ->get();

            foreach ($rows as $row) {
                $latestStatusByLaporanId[$row->laporan_id] = $row->status;
                $latestCatatanByLaporanId[$row->laporan_id] = $row->catatan;
            }
        }

        $nipBaru = $this->getExecutorNipBaruFromRequest($request);
        $data->getCollection()->transform(function ($laporan) use ($nipBaru, $latestStatusByLaporanId, $latestCatatanByLaporanId) {
            $canEdit = false;

            if ($nipBaru && $laporan->suratTugas && $laporan->suratTugas->pelaksanas) {
                $canEdit = $laporan->suratTugas->pelaksanas->contains(function ($pelaksana) use ($nipBaru) {
                    $nip = trim((string) ($pelaksana->nip_nik ?? ''));
                    $tipe = strtolower(trim((string) ($pelaksana->tipe_pelaksana ?? '')));

                    return $nip !== '' && $nip === trim((string) $nipBaru) && $tipe === 'organik';
                });
            }

            $laporan->can_edit = $canEdit;
            $latestStatus = $latestStatusByLaporanId[$laporan->id] ?? $this->mapStatusLaporanToWorkflowStatus($laporan->status_laporan);
            $laporan->workflow_status = $latestStatus;
            if (strtolower((string) $latestStatus) === 'reject') {
                $laporan->status_catatan = $latestCatatanByLaporanId[$laporan->id] ?? null;
            }

            return $laporan;
        });

        return response()->json([
            'status' => 'success',
            'data' => $data,
            'summary' => $summary,
        ]);
    }

    public function eligibleSuratTugas(Request $request)
    {
        $user = $request->user();
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_admin') || RoleGroups::hasGroup($user, 'admin');

        if (! $user || (! $isAdmin && ! $user->pegawai_id)) {
            return response()->json([
                'status' => 'error',
                'message' => 'User does not have associated pegawai',
            ], 403);
        }

        $pegawaiId = $user->pegawai_id;
        $pegawai = $pegawaiId ? Pegawai::with('satuanKerja')->find($pegawaiId) : null;
        $nipBaru = $pegawai ? $pegawai->nip_baru : ($user->nip_baru ?? null);
        $requestedSatkerKode = trim((string) $request->query('satuan_kerja_kode', ''));

        $query = PerjadinSuratTugas::with(['satuanKerja'])
            ->whereDoesntHave('laporan');

        if (! $isAdmin) {
            $query->whereHas('pelaksanas', function ($q) use ($nipBaru) {
                $q->where('nip_nik', $nipBaru)->where('tipe_pelaksana', 'Organik');
            });
        } elseif ($requestedSatkerKode !== '') {
            $query->where('satuan_kerja_kode', $requestedSatkerKode);
        }

        $perPage = $request->query('per_page', 10);
        $data = $query->latest()->paginate($perPage);

        // Tentukan satuan kerja untuk daftar Ketua Tim:
        // - Admin/Superadmin: ikuti filter satuan_kerja_kode bila dipilih; jika kosong ambil semua satker aktif
        // - Pelaksana biasa: gunakan satker pegawai atau satker akun user
        $targetSatkerKode = $isAdmin
            ? ($requestedSatkerKode !== '' ? $requestedSatkerKode : null)
            : ($pegawai?->satuan_kerja_kode ?: ($user->satuan_kerja_kode ?: null));

        $timQuery = \App\Models\TimKerja::with('ketuaPegawai')
            ->whereNotNull('ketua_nip_baru')
            ->where('ketua_nip_baru', '!=', '')
            ->where('status', true)
            ->orderBy('nama');

        if ($targetSatkerKode) {
            $timQuery->where('satuan_kerja_kode', $targetSatkerKode);
        }

        $ketuaTimList = $timQuery->get()
            ->map(function ($tim) {
                $nip = $tim->ketuaPegawai?->nip_baru ?: $tim->ketua_nip_baru;
                $nama = $tim->ketuaPegawai?->nama_gelar
                    ?: ($tim->ketuaPegawai?->nama ?: $tim->ketua_nip_baru);

                return [
                    'tim_id' => $tim->id,
                    'tim_nama' => $tim->nama,
                    'kode' => $tim->kode ?? '',
                    'satuan_kerja_kode' => $tim->satuan_kerja_kode,
                    'ketua_nip_baru' => $nip,
                    'ketua_id' => $nip,
                    'ketua_nama' => $nama,
                ];
            })
            ->filter(fn ($item) => ! empty($item['ketua_id']))
            ->values();

        // Fallback jika satuan kerja belum memiliki Tim Kerja dengan ketua terisi: sertakan Kepala Satker
        if ($ketuaTimList->isEmpty() && $targetSatkerKode) {
            $satker = \App\Models\SatuanKerja::with('kepala')->where('kode', $targetSatkerKode)->first();
            if ($satker && $satker->kepala_nip_baru) {
                $ketuaTimList = collect([[
                    'tim_id' => 'kepala-'.$satker->kode,
                    'tim_nama' => 'Kepala '.$satker->nama,
                    'kode' => '00',
                    'satuan_kerja_kode' => $satker->kode,
                    'ketua_nip_baru' => $satker->kepala_nip_baru,
                    'ketua_id' => $satker->kepala_nip_baru,
                    'ketua_nama' => $satker->kepala?->nama_gelar ?: ($satker->kepala?->nama ?: $satker->kepala_nip_baru),
                ]]);
            }
        }

        return response()->json([
            'status' => 'success',
            'data' => $data,
            'ketua_tim' => $ketuaTimList,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $user = $request->user();
        if (! $user || ! $user->pegawai_id) {
            return response()->json([
                'status' => 'error',
                'message' => 'User does not have associated pegawai',
            ], 403);
        }

        if (! $request->hasFile('foto_1')) {
            $request->request->remove('foto_1');
        }
        if (! $request->hasFile('foto_2')) {
            $request->request->remove('foto_2');
        }
        if (! $request->hasFile('foto_3')) {
            $request->request->remove('foto_3');
        }
        if (! $request->hasFile('foto_4')) {
            $request->request->remove('foto_4');
        }

        $request->validate([
            'surat_tugas_id' => 'required|exists:perjadin_surat_tugas,id',
            'agenda' => 'nullable',
            'daftar_pejabat' => 'nullable',
            'status_laporan' => 'in:draft,submit,approve,reject',
            'ketua_tim_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'rincian_biaya' => 'nullable',
            'foto_1' => 'nullable|image|max:500',
            'foto_2' => 'nullable|image|max:500',
            'foto_3' => 'nullable|image|max:500',
            'foto_4' => 'nullable|image|max:500',
            'foto_1_caption' => 'nullable|string|max:255',
            'foto_2_caption' => 'nullable|string|max:255',
            'foto_3_caption' => 'nullable|string|max:255',
            'foto_4_caption' => 'nullable|string|max:255',
            'deleted_foto_ids' => 'nullable',
            'kept_foto_ids' => 'nullable',
            'fotos_meta' => 'nullable',
        ]);

        $pegawai = Pegawai::with('satuanKerja')->find($user->pegawai_id);

        $laporan = $this->saveLaporanWithDetails($request, $pegawai);
        $executorNipBaru = $pegawai?->nip_baru;
        $this->logLaporanStatus($laporan->id, 'create', $executorNipBaru);
        $this->logLaporanStatus($laporan->id, $this->mapStatusLaporanToWorkflowStatus($laporan->status_laporan), $executorNipBaru);

        return response()->json([
            'status' => 'success',
            'message' => 'Laporan created successfully',
            'data' => $laporan,
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, string $id)
    {
        $user = $request->user();
        $canViewAll = RoleGroups::hasGroup($user, 'perjadin_keuangan');

        $laporan = PerjadinLaporan::with([
            'suratTugas.pelaksanas.pegawai',
            'suratTugas.pelaksanas.mitra',
            'suratTugas.pelaksanas.stakeholder',
            'rincianBiayas',
            'fotos',
            'ketuaTim.timKerja',
        ])->where('slug', $id)->first();

        if (! $laporan) {
            $laporan = PerjadinLaporan::with([
                'suratTugas.pelaksanas.pegawai',
                'suratTugas.pelaksanas.mitra',
                'rincianBiayas',
                'fotos',
                'ketuaTim.timKerja',
            ])->find($id);
        }

        if (! $laporan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan not found',
            ], 404);
        }

        if (! $canViewAll) {
            if (! $this->isPelaksanaOrganik($request, $laporan)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You do not have access to this laporan',
                ], 403);
            }
        }

        $surat = $laporan->suratTugas;
        $ketuaTimPegawai = $laporan->ketuaTim;
        $ketuaTim = null;

        if ($ketuaTimPegawai) {
            $ketuaTim = [
                'id' => $ketuaTimPegawai->id,
                'nama' => $ketuaTimPegawai->nama,
                'nip' => $ketuaTimPegawai->nip_baru,
                'tim_kerja_id' => $ketuaTimPegawai->tim_kerja_id,
                'tim_kerja_nama' => $ketuaTimPegawai->timKerja ? $ketuaTimPegawai->timKerja->nama : null,
            ];
        }

        $pelaksanas = [];
        if ($surat && $surat->pelaksanas) {
            $pelaksanas = $surat->pelaksanas->map(function ($pelaksana) {
                $tipeLower = strtolower(trim((string) ($pelaksana->tipe_pelaksana ?? '')));
                $tipe = $tipeLower === 'stakeholder'
                    ? 'Stakeholder'
                    : ($tipeLower === 'mitra' ? 'Mitra' : ($pelaksana->pegawai ? 'Pegawai' : ($pelaksana->mitra ? 'Mitra' : null)));

                return [
                    'id' => $pelaksana->id,
                    'tipe' => $tipe,
                    'is_ketua_tim' => $pelaksana->is_ketua_tim,
                    'status_kehadiran' => $pelaksana->status_kehadiran ? 1 : 0,
                    'alasan_tidak_berangkat' => $pelaksana->alasan_tidak_berangkat,
                    'keterangan' => $pelaksana->keterangan,
                    'nama' => $pelaksana->resolveNama(),
                ];
            })->values()->all();
        }

        $rincianBiayas = $laporan->rincianBiayas
            ->values()
            ->map(function ($item) {
                $pelaksana = $item->pelaksana;
                $namaPelaksana = $pelaksana ? $pelaksana->resolveNama() : '-';

                $buktiPaths = [];
                if ($item->bukti_file) {
                    $decoded = json_decode($item->bukti_file, true);
                    if (is_array($decoded)) {
                        $buktiPaths = array_values(array_filter($decoded, function ($path) {
                            return is_string($path) && $path !== '';
                        }));
                    }
                }

                $uploader = app(\App\Services\UploaderStorageService::class);
                $buktiFiles = [];
                foreach ($buktiPaths as $path) {
                    $buktiFiles[] = [
                        'path' => $path,
                        'url' => $uploader->fileUrl($path),
                        'filename' => basename($path),
                    ];
                }

                return [
                    'id' => $item->id,
                    'pelaksana_id' => $item->pelaksana_id,
                    'pelaksana_nama' => $namaPelaksana,
                    'jenis_biaya' => $item->jenis_biaya,
                    'jumlah' => $item->jumlah,
                    'satuan' => $item->satuan,
                    'biaya' => $item->biaya,
                    'keterangan' => $item->keterangan,
                    'status' => $item->status,
                    'is_dpr' => (bool) ($item->is_dpr ?? false),
                    'bukti_file' => $buktiFiles,
                    'created_category' => $item->created_category,
                ];
            })->values()->all();

        $fotosData = [];
        if ($laporan->fotos && $laporan->fotos->count() > 0) {
            $uploader = app(\App\Services\UploaderStorageService::class);
            $fotosData = $laporan->fotos->values()->map(function ($foto) use ($uploader) {
                return [
                    'id' => $foto->id,
                    'url' => $foto->file_path ? $uploader->fileUrl($foto->file_path) : null,
                    'caption' => $foto->caption,
                ];
            })->all();
        }

        $sumberAnggaran = $surat ? $surat->sumber_anggaran : null;
        if ($surat && $surat->kode_anggaran) {
            $sumberAnggaran = trim(($sumberAnggaran ?? '').' / '.$surat->kode_anggaran);
        }
        if (! $sumberAnggaran) {
            $sumberAnggaran = '-';
        }

        $suratMeta = [
            'id' => $surat ? $surat->id : null,
            'nomor_surat' => $surat ? $surat->no_surat : null,
            'tgl_surat' => $surat && $surat->tgl_surat ? $surat->tgl_surat->format('d M Y') : null,
            'tujuan_kegiatan' => $surat ? $surat->tujuan_kegiatan : null,
            'lokasi_tujuan' => $surat ? $surat->lokasi_tujuan : null,
            'tgl_berangkat' => $surat && $surat->tgl_berangkat ? $surat->tgl_berangkat->format('d M Y') : null,
            'tgl_pulang' => $surat && $surat->tgl_pulang ? $surat->tgl_pulang->format('d M Y') : null,
            'sumber_anggaran' => $surat ? $surat->sumber_anggaran : null,
            'kode_anggaran' => $surat ? $surat->kode_anggaran : null,
        ];

        $latestStatusLog = DB::table('perjadin_laporan_status_logs')
            ->where('laporan_id', $laporan->id)
            ->orderByDesc('id')
            ->first();
        $statusCatatan = ($latestStatusLog && strtolower((string) $latestStatusLog->status) === 'reject')
            ? $latestStatusLog->catatan
            : null;

        return response()->json([
            'status' => 'success',
            'data' => [
                'laporan_id' => $laporan->id,
                'slug' => $laporan->slug,
                'sumber_anggaran' => $sumberAnggaran,
                'agenda' => $laporan->agenda,
                'daftar_pejabat' => $laporan->daftar_pejabat,
                'status_laporan' => $laporan->status_laporan,
                'status_catatan' => $statusCatatan,
                'ketua_tim_nip_baru' => $laporan->ketua_tim_nip_baru,
                'ketua_tim' => $ketuaTim,
                'surat_tugas' => $suratMeta,
                'pelaksanas' => $pelaksanas,
                'rincian_biayas' => $rincianBiayas,
                'fotos' => $fotosData,
            ],
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $laporan = PerjadinLaporan::with('rincianBiayas')->where('slug', $id)->first();

        if (! $laporan) {
            $laporan = PerjadinLaporan::with('rincianBiayas')->find($id);
        }

        if (! $laporan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan not found',
            ], 404);
        }

        $user = $request->user();
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_admin');

        if (! $isAdmin && $laporan->status_laporan === 'finish') {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan cannot be edited in current status (finish)',
            ], 422);
        }

        if (! $isAdmin && ! $this->isPelaksanaOrganik($request, $laporan)) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have access to edit this laporan',
            ], 403);
        }

        if (! $user || ! $user->pegawai_id) {
            return response()->json([
                'status' => 'error',
                'message' => 'User does not have associated pegawai',
            ], 403);
        }

        if (! $request->hasFile('foto_1')) {
            $request->request->remove('foto_1');
        }
        if (! $request->hasFile('foto_2')) {
            $request->request->remove('foto_2');
        }
        if (! $request->hasFile('foto_3')) {
            $request->request->remove('foto_3');
        }
        if (! $request->hasFile('foto_4')) {
            $request->request->remove('foto_4');
        }

        $request->validate([
            'agenda' => 'nullable',
            'daftar_pejabat' => 'nullable',
            'status_laporan' => 'in:draft,submit,approve,reject,finish',
            'ketua_tim_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'rincian_biaya' => 'nullable',
            'foto_1' => 'nullable|image|max:500',
            'foto_2' => 'nullable|image|max:500',
            'foto_3' => 'nullable|image|max:500',
            'foto_4' => 'nullable|image|max:500',
            'foto_1_caption' => 'nullable|string|max:255',
            'foto_2_caption' => 'nullable|string|max:255',
            'foto_3_caption' => 'nullable|string|max:255',
            'foto_4_caption' => 'nullable|string|max:255',
            'deleted_foto_ids' => 'nullable',
            'kept_foto_ids' => 'nullable',
            'fotos_meta' => 'nullable',
        ]);

        if ($request->input('status_laporan') === 'approve') {
            $hasRincian = $laporan->rincianBiayas()->exists();
            $hasUnapproved = $laporan->rincianBiayas()
                ->where(function ($q) {
                    $q->whereNull('status')
                        ->orWhere('status', false);
                })
                ->exists();

            if ($hasRincian && $hasUnapproved) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Tidak dapat menyetujui laporan karena masih ada rincian biaya yang belum di-approve.',
                ], 422);
            }
        }

        $pegawai = Pegawai::with('satuanKerja')->find($user->pegawai_id);
        $beforeWorkflow = $this->mapStatusLaporanToWorkflowStatus($laporan->status_laporan);
        $laporan = $this->saveLaporanWithDetails($request, $pegawai, $laporan);
        $afterWorkflow = $this->mapStatusLaporanToWorkflowStatus($laporan->status_laporan);
        if ($beforeWorkflow !== $afterWorkflow) {
            $this->logLaporanStatus($laporan->id, $afterWorkflow, $pegawai?->nip_baru);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Laporan updated successfully',
            'data' => $laporan,
        ]);
    }

    protected function saveLaporanWithDetails(Request $request, ?Pegawai $pegawai, ?PerjadinLaporan $existingLaporan = null)
    {
        $agenda = $request->input('agenda');

        $daftarPejabatInput = $request->input('daftar_pejabat');
        $daftarPejabat = null;
        if ($daftarPejabatInput !== null) {
            $daftarPejabat = json_encode($this->parseDaftarPejabat($daftarPejabatInput));
        }

        $rincianBiayaInput = $request->input('rincian_biaya');
        if (is_string($rincianBiayaInput)) {
            $decoded = json_decode($rincianBiayaInput, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $rincianBiayaInput = $decoded;
            } else {
                $rincianBiayaInput = null;
            }
        }

        $biayaFiles = $request->file('bukti_files', []);

        $laporan = null;

        DB::transaction(function () use ($request, $pegawai, $agenda, $daftarPejabat, $rincianBiayaInput, $biayaFiles, $existingLaporan, &$laporan) {
            if ($existingLaporan) {
                $laporan = $existingLaporan;
            } else {
                $laporan = PerjadinLaporan::where('surat_tugas_id', $request->surat_tugas_id)->first();
            }

            $data = [
                'agenda' => $agenda,
                'daftar_pejabat' => $daftarPejabat,
                'status_laporan' => $request->input('status_laporan', $laporan ? $laporan->status_laporan : 'draft'),
                'pembuat_laporan_nip_baru' => $pegawai ? $pegawai->nip_baru : null,
            ];

            if (! $laporan) {
                $data['surat_tugas_id'] = $request->surat_tugas_id;
            }

            if ($request->filled('ketua_tim_nip_baru')) {
                $data['ketua_tim_nip_baru'] = $request->ketua_tim_nip_baru;
            } elseif (! $laporan && $pegawai && $pegawai->satuanKerja && $pegawai->satuanKerja->kepala_nip_baru) {
                $data['ketua_tim_nip_baru'] = $pegawai->satuanKerja->kepala_nip_baru;
            }

            if ($laporan) {
                $laporan->update($data);
            } else {
                $data['slug'] = Str::uuid();
                $laporan = PerjadinLaporan::create($data);
            }

            if (is_array($rincianBiayaInput)) {
                $hasAnyId = false;
                foreach ($rincianBiayaInput as $checkItem) {
                    if (is_array($checkItem) && ! empty($checkItem['id'])) {
                        $hasAnyId = true;
                        break;
                    }
                }

                if ($hasAnyId) {
                    $existingRincian = $laporan->rincianBiayas()->get()->keyBy('id');
                } else {
                    $existingRincianList = $laporan->rincianBiayas()->orderBy('id')->get()->values();
                }

                $processedIds = [];

                foreach ($rincianBiayaInput as $loopIndex => $item) {
                    if (! is_array($item)) {
                        continue;
                    }

                    $pelaksanaId = $item['pelaksana_id'] ?? null;
                    $rincianId = $item['id'] ?? null;

                    $jumlah = isset($item['jumlah']) ? (int) $item['jumlah'] : 0;
                    $satuan = 0;
                    if (isset($item['satuan'])) {
                        $satuan = (float) $item['satuan'];
                    }

                    $total = 0;
                    if ($jumlah > 0 && $satuan > 0) {
                        $total = $jumlah * $satuan;
                    } elseif (isset($item['total'])) {
                        $total = (float) $item['total'];
                    } elseif (isset($item['biaya'])) {
                        $total = (float) $item['biaya'];
                    }

                    $jenis = $item['jenis'] ?? ($item['jenis_biaya'] ?? null);

                    if (! $pelaksanaId || $total <= 0) {
                        continue;
                    }

                    if ($hasAnyId) {
                        $existing = $rincianId && isset($existingRincian[$rincianId])
                            ? $existingRincian[$rincianId]
                            : null;
                    } else {
                        $existing = $existingRincianList->get($loopIndex);
                    }

                    $index = $item['index'] ?? null;
                    $newPaths = [];

                    if ($index !== null && isset($biayaFiles[$index]) && is_array($biayaFiles[$index])) {
                        $uploader = app(\App\Services\UploaderStorageService::class);
                        $satkerKode = $laporan->suratTugas?->satuan_kerja_kode ?: '0000';
                        $tahun = $laporan->suratTugas?->tgl_surat
                            ? Carbon::parse($laporan->suratTugas->tgl_surat)->format('Y')
                            : date('Y');
                        foreach ($biayaFiles[$index] as $file) {
                            if ($file) {
                                $extension = $file->getClientOriginalExtension();
                                $filename = 'laporan-'.$laporan->id.
                                    '-pelaksana-'.$pelaksanaId.
                                    '-index-'.$index.
                                    '-'.time().
                                    '-'.Str::random(6).
                                    ($extension ? '.'.$extension : '');
                                $newPaths[] = $uploader->upload($file, 'perjadin/laporan/bukti', $satkerKode, $tahun, $filename);
                            }
                        }
                    }

                    $existingPaths = [];
                    if ($existing && $existing->bukti_file) {
                        $decodedPaths = json_decode($existing->bukti_file, true);
                        if (is_array($decodedPaths)) {
                            $existingPaths = $decodedPaths;
                        }
                    }

                    $buktiFileValue = null;
                    $shouldUpdateBuktiFile = false;

                    if ($existing) {
                        if (! empty($newPaths)) {
                            if (! empty($existingPaths)) {
                                $uploader = app(\App\Services\UploaderStorageService::class);
                                foreach ($existingPaths as $oldPath) {
                                    $uploader->delete($oldPath);
                                }
                            }
                            $buktiFileValue = json_encode($newPaths);
                            $shouldUpdateBuktiFile = true;
                        }
                    } else {
                        if (! empty($newPaths)) {
                            $buktiFileValue = json_encode($newPaths);
                            $shouldUpdateBuktiFile = true;
                        }
                    }

                    if (array_key_exists('keterangan', $item)) {
                        $keterangan = $item['keterangan'];
                    } elseif ($existing) {
                        $keterangan = $existing->keterangan;
                    } else {
                        $keterangan = null;
                    }

                    $payload = [
                        'pelaksana_id' => $pelaksanaId,
                        'jenis_biaya' => $jenis,
                        'jumlah' => $jumlah,
                        'satuan' => $satuan,
                        'biaya' => $total,
                        'keterangan' => $keterangan,
                        'status' => $existing ? (bool) $existing->status : false,
                    ];

                    if ($shouldUpdateBuktiFile) {
                        $payload['bukti_file'] = $buktiFileValue;
                    }

                    if ($existing) {
                        $existing->update($payload);
                        $processedIds[] = $existing->id;
                    } else {
                        $payload['created_category'] = 'reguler';
                        $new = $laporan->rincianBiayas()->create($payload);
                        $processedIds[] = $new->id;
                    }
                }

                if ($hasAnyId) {
                    $idsToDelete = $existingRincian->keys()->diff($processedIds);
                } else {
                    $existingIds = isset($existingRincianList)
                        ? $existingRincianList->pluck('id')
                        : collect();
                    $idsToDelete = $existingIds->diff($processedIds);
                }

                if ($idsToDelete->isNotEmpty()) {
                    $laporan->rincianBiayas()->whereIn('id', $idsToDelete->all())->delete();
                }
            }

            // 1. Process deletions
            $uploader = app(\App\Services\UploaderStorageService::class);
            $fotoSatker = $laporan->suratTugas?->satuan_kerja_kode ?: '0000';
            $fotoTahun = $laporan->suratTugas?->tgl_surat
                ? Carbon::parse($laporan->suratTugas->tgl_surat)->format('Y')
                : date('Y');
            $deletedFotoIds = [];
            if ($request->has('deleted_foto_ids')) {
                $raw = $request->input('deleted_foto_ids');
                $deletedFotoIds = is_array($raw) ? $raw : (json_decode($raw, true) ?: []);
            }
            if (! empty($deletedFotoIds)) {
                $fotosToDelete = $laporan->fotos()->whereIn('id', $deletedFotoIds)->get();
                foreach ($fotosToDelete as $delFoto) {
                    if ($delFoto->file_path) {
                        $uploader->delete($delFoto->file_path);
                    }
                    $delFoto->delete();
                }
            }

            // 1b. If kept_foto_ids is explicitly provided, clean up any photos not in kept list
            if ($request->has('kept_foto_ids')) {
                $rawKept = $request->input('kept_foto_ids');
                $keptFotoIds = is_array($rawKept) ? $rawKept : (json_decode($rawKept, true) ?: []);
                $orphanFotos = $laporan->fotos()->whereNotIn('id', $keptFotoIds)->get();
                foreach ($orphanFotos as $orphFoto) {
                    if ($orphFoto->file_path) {
                        $uploader->delete($orphFoto->file_path);
                    }
                    $orphFoto->delete();
                }
            }

            // 2. Fetch current photos and self-heal if historical DB count > 4
            $currentFotos = $laporan->fotos()->orderBy('id')->get();
            while ($currentFotos->count() > 4) {
                $excess = $currentFotos->pop();
                if ($excess->file_path) {
                    $uploader->delete($excess->file_path);
                }
                $excess->delete();
            }

            // 3. Process new files
            $isManagedMode = $request->has('kept_foto_ids') || $request->has('deleted_foto_ids');

            if ($isManagedMode) {
                // Collect incoming uploaded files
                $incomingFiles = [];
                for ($i = 1; $i <= 4; $i++) {
                    if ($request->hasFile("foto_{$i}")) {
                        $incomingFiles[] = [
                            'file' => $request->file("foto_{$i}"),
                            'caption' => $request->input("foto_{$i}_caption", ''),
                        ];
                    }
                }

                if ($currentFotos->count() + count($incomingFiles) > 4) {
                    abort(response()->json([
                        'status' => 'error',
                        'message' => 'Maksimal 4 foto dokumentasi per laporan.',
                    ], 422));
                }

                // Update captions for kept photos if fotos_meta provided
                if ($request->has('fotos_meta')) {
                    $rawMeta = $request->input('fotos_meta');
                    $metaList = is_array($rawMeta) ? $rawMeta : (json_decode($rawMeta, true) ?: []);
                    foreach ($metaList as $meta) {
                        if (! empty($meta['id']) && isset($meta['caption'])) {
                            $laporan->fotos()->where('id', $meta['id'])->update([
                                'caption' => $meta['caption'],
                            ]);
                        }
                    }
                }

                // Create new photos for incoming files
                foreach ($incomingFiles as $idx => $item) {
                    $file = $item['file'];
                    $ext = $file->getClientOriginalExtension();
                    $name = 'laporan-'.$laporan->id.
                        '-foto-'.($currentFotos->count() + $idx + 1).'-'.time().
                        '-'.Str::random(6).
                        ($ext ? '.'.$ext : '');
                    $path = $uploader->upload($file, 'perjadin/laporan/foto', $fotoSatker, $fotoTahun, $name);

                    PerjadinLaporanFoto::create([
                        'laporan_id' => $laporan->id,
                        'file_path' => $path,
                        'caption' => $item['caption'],
                    ]);
                }
            } else {
                // Legacy slot-based mapping fallback for backward compatibility
                $slot1 = $currentFotos->get(0);
                $slot2 = $currentFotos->get(1);
                $slot3 = $currentFotos->get(2);
                $slot4 = $currentFotos->get(3);

                $legacyNewCount = 0;
                if ($request->hasFile('foto_1') && ! $slot1) $legacyNewCount++;
                if ($request->hasFile('foto_2') && ! $slot2) $legacyNewCount++;
                if ($request->hasFile('foto_3') && ! $slot3) $legacyNewCount++;
                if ($request->hasFile('foto_4') && ! $slot4) $legacyNewCount++;

                if ($currentFotos->count() + $legacyNewCount > 4) {
                    abort(response()->json([
                        'status' => 'error',
                        'message' => 'Maksimal 4 foto dokumentasi per laporan.',
                    ], 422));
                }

                $photoSlots = [1 => $slot1, 2 => $slot2, 3 => $slot3, 4 => $slot4];
                for ($i = 1; $i <= 4; $i++) {
                    if ($request->hasFile("foto_{$i}")) {
                        $slot = $photoSlots[$i];
                        if ($slot && $slot->file_path) {
                            $uploader->delete($slot->file_path);
                        }

                        $file = $request->file("foto_{$i}");
                        $ext = $file->getClientOriginalExtension();
                        $name = 'laporan-'.$laporan->id.
                            "-foto-{$i}-".time().
                            '-'.Str::random(6).
                            ($ext ? '.'.$ext : '');
                        $path = $uploader->upload($file, 'perjadin/laporan/foto', $fotoSatker, $fotoTahun, $name);

                        if ($slot) {
                            $slot->update([
                                'file_path' => $path,
                                'caption' => $request->input("foto_{$i}_caption"),
                            ]);
                        } else {
                            PerjadinLaporanFoto::create([
                                'laporan_id' => $laporan->id,
                                'file_path' => $path,
                                'caption' => $request->input("foto_{$i}_caption"),
                            ]);
                        }
                    } elseif ($photoSlots[$i] && $request->has("foto_{$i}_caption")) {
                        $photoSlots[$i]->update([
                            'caption' => $request->input("foto_{$i}_caption"),
                        ]);
                    }
                }
            }

            // Sync pelaksana checklist & status kehadiran / alasan jika dikirimkan
            if ($request->has('pelaksana_checklist')) {
                $rawPelaksana = $request->input('pelaksana_checklist');
                $pelaksanaList = is_array($rawPelaksana) ? $rawPelaksana : (json_decode($rawPelaksana, true) ?: []);
                $allNotDeparted = ! empty($pelaksanaList);

                foreach ($pelaksanaList as $pItem) {
                    if (! empty($pItem['id'])) {
                        $pelaksanaModel = PerjadinPelaksana::find($pItem['id']);
                        if ($pelaksanaModel) {
                            $hadir = ! empty($pItem['status_kehadiran']);
                            if ($hadir) {
                                $allNotDeparted = false;
                            }
                            $pelaksanaModel->status_kehadiran = $hadir ? 1 : 0;
                            if (array_key_exists('alasan', $pItem) || array_key_exists('keterangan', $pItem)) {
                                $alasan = $pItem['alasan'] ?? $pItem['keterangan'];
                                $pelaksanaModel->fillAlasanTidakBerangkat($alasan);
                            }
                            $pelaksanaModel->save();
                        }
                    }
                }

                if ($allNotDeparted && $laporan && $laporan->suratTugas) {
                    $laporan->suratTugas->update(['status' => false]);
                }
            }
        });

        $laporan->load(['rincianBiayas', 'fotos']);

        return $laporan;
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id, Request $request)
    {
        $laporan = PerjadinLaporan::where('slug', $id)->first();

        if (! $laporan) {
            $laporan = PerjadinLaporan::find($id);
        }

        if (! $laporan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan not found',
            ], 404);
        }

        $user = $request->user();
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_admin');

        if (! $isAdmin && $laporan->status_laporan === 'finish') {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan cannot be deleted in current status (finish)',
            ], 422);
        }

        if (! $isAdmin && ! $this->isPelaksanaOrganik($request, $laporan)) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have access to delete this laporan',
            ], 403);
        }

        $laporan->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Laporan deleted successfully',
        ]);
    }

    public function approve(Request $request, string $id)
    {
        $user = $request->user();
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_admin');
        $canFinanceApprove = RoleGroups::hasGroup($user, 'perjadin_finance_verifier');
        $canApprove = $isAdmin || $canFinanceApprove;

        if (! $canApprove) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have permission to approve this laporan',
            ], 403);
        }

        $laporan = PerjadinLaporan::with(['rincianBiayas', 'suratTugas'])->where('slug', $id)->first();
        if (! $laporan) {
            $laporan = PerjadinLaporan::with(['rincianBiayas', 'suratTugas'])->find($id);
        }

        if (! $laporan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan not found',
            ], 404);
        }

        if (! $isAdmin && $user && $user->pegawai_id) {
            $pegawai = Pegawai::find($user->pegawai_id);
            $userSatker = $pegawai?->satuan_kerja_kode;
            $laporanSatker = $laporan->suratTugas?->satuan_kerja_kode;
            if ($userSatker && $laporanSatker && (string) $userSatker !== (string) $laporanSatker) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You do not have access to approve this laporan',
                ], 403);
            }
        }

        $hasRincian = $laporan->rincianBiayas()->exists();
        $hasUnapproved = $laporan->rincianBiayas()
            ->where(function ($q) {
                $q->whereNull('status')
                    ->orWhere('status', false);
            })
            ->exists();

        if ($hasRincian && $hasUnapproved) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tidak dapat menyetujui laporan karena masih ada rincian biaya yang belum di-approve.',
            ], 422);
        }

        $laporan->status_laporan = 'approve';
        $laporan->save();
        $this->logLaporanStatus($laporan->id, 'approve', $this->getExecutorNipBaruFromRequest($request));

        return response()->json([
            'status' => 'success',
            'message' => 'Laporan approved successfully',
            'data' => $laporan,
        ]);
    }

    public function unapprove(Request $request, string $id)
    {
        $user = $request->user();
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_admin');
        $canFinanceApprove = RoleGroups::hasGroup($user, 'perjadin_finance_verifier');
        $canApprove = $isAdmin || $canFinanceApprove;

        if (! $canApprove) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have permission to unapprove this laporan',
            ], 403);
        }

        $laporan = PerjadinLaporan::with(['suratTugas'])->where('slug', $id)->first();
        if (! $laporan) {
            $laporan = PerjadinLaporan::with(['suratTugas'])->find($id);
        }

        if (! $laporan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan not found',
            ], 404);
        }

        if ($laporan->status_laporan === 'finish') {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan cannot be unapproved in current status (finish)',
            ], 422);
        }

        if (strtolower((string) $laporan->status_laporan) !== 'approve') {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan is not in approve status',
            ], 422);
        }

        if (! $isAdmin && $user && $user->pegawai_id) {
            $pegawai = Pegawai::find($user->pegawai_id);
            $userSatker = $pegawai?->satuan_kerja_kode;
            $laporanSatker = $laporan->suratTugas?->satuan_kerja_kode;
            if ($userSatker && $laporanSatker && (string) $userSatker !== (string) $laporanSatker) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You do not have access to unapprove this laporan',
                ], 403);
            }
        }

        $laporan->status_laporan = 'submit';
        $laporan->save();
        $this->logLaporanStatus($laporan->id, 'submit', $this->getExecutorNipBaruFromRequest($request));

        return response()->json([
            'status' => 'success',
            'message' => 'Laporan unapproved successfully',
            'data' => $laporan,
        ]);
    }

    public function reject(Request $request, string $id)
    {
        $user = $request->user();
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_admin');
        $canFinanceReject = RoleGroups::hasGroup($user, 'perjadin_finance_verifier');
        $canReject = $isAdmin || $canFinanceReject;

        if (! $canReject) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have permission to reject this laporan',
            ], 403);
        }

        $laporan = PerjadinLaporan::with(['rincianBiayas', 'suratTugas'])->where('slug', $id)->first();
        if (! $laporan) {
            $laporan = PerjadinLaporan::with(['rincianBiayas', 'suratTugas'])->find($id);
        }

        if (! $laporan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan not found',
            ], 404);
        }

        $currentStatus = strtolower((string) $laporan->status_laporan);
        if (! in_array($currentStatus, ['submit', 'approve'], true)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan cannot be rejected in current status ('.$laporan->status_laporan.')',
            ], 422);
        }

        if (! $isAdmin && $user && $user->pegawai_id) {
            $pegawai = Pegawai::find($user->pegawai_id);
            $userSatker = $pegawai?->satuan_kerja_kode;
            $laporanSatker = $laporan->suratTugas?->satuan_kerja_kode;
            if ($userSatker && $laporanSatker && (string) $userSatker !== (string) $laporanSatker) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You do not have access to reject this laporan',
                ], 403);
            }
        }

        $payload = $request->all();
        $validator = Validator::make($payload, [
            'catatan' => 'required|string|max:2000',
        ]);
        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        DB::beginTransaction();
        try {
            $laporan->status_laporan = 'reject';
            $laporan->save();

            $this->logLaporanStatus($laporan->id, 'reject', $this->getExecutorNipBaruFromRequest($request), $payload['catatan'] ?? null);

            if ($currentStatus === 'approve') {
                $laporan->rincianBiayas()->update(['status' => false]);
            }

            DB::commit();
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Failed to reject laporan: '.$e->getMessage());

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to reject laporan',
            ], 500);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Laporan rejected successfully',
            'data' => $laporan,
        ]);
    }

    public function finish(Request $request, string $id)
    {
        $user = $request->user();
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_admin');
        $canFinanceFinish = RoleGroups::hasGroup($user, 'perjadin_finance_verifier');
        $canFinish = $isAdmin || $canFinanceFinish;

        if (! $canFinish) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have permission to finish this laporan',
            ], 403);
        }

        $laporan = PerjadinLaporan::with('suratTugas')->where('slug', $id)->first();

        if (! $laporan) {
            $laporan = PerjadinLaporan::with('suratTugas')->find($id);
        }

        if (! $laporan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan not found',
            ], 404);
        }

        if (! $laporan->suratTugas) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas not found for this laporan',
            ], 404);
        }

        if (! $isAdmin && $user && $user->pegawai_id) {
            $pegawai = Pegawai::find($user->pegawai_id);
            $userSatker = $pegawai?->satuan_kerja_kode;
            $laporanSatker = $laporan->suratTugas?->satuan_kerja_kode;
            if ($userSatker && $laporanSatker && (string) $userSatker !== (string) $laporanSatker) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You do not have access to finish this laporan',
                ], 403);
            }
        }

        $laporan->status_laporan = 'finish';
        $laporan->save();
        $this->logLaporanStatus($laporan->id, 'finish', $this->getExecutorNipBaruFromRequest($request));

        return response()->json([
            'status' => 'success',
            'message' => 'Laporan finished successfully',
            'data' => $laporan,
        ]);
    }

    public function uploadFile(Request $request, string $id)
    {
        $user = $request->user();
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_admin');

        $laporan = PerjadinLaporan::with('suratTugas.pelaksanas')->where('slug', $id)->first();

        if (! $laporan) {
            $laporan = PerjadinLaporan::with('suratTugas.pelaksanas')->find($id);
        }

        if (! $laporan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan not found',
            ], 404);
        }

        if (! $laporan->suratTugas) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas not found for this laporan',
            ], 404);
        }

        if (! $isAdmin && ! $this->isPelaksanaOrganik($request, $laporan)) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have access to upload file for this laporan',
            ], 403);
        }

        $request->validate([
            'file_laporan' => 'required|file|mimes:pdf|max:5120',
        ]);

        $uploader = app(\App\Services\UploaderStorageService::class);
        if ($laporan->file_path) {
            $uploader->delete($laporan->file_path);
        }

        $file = $request->file('file_laporan');
        $extension = $file->getClientOriginalExtension() ?: 'pdf';
        $noSurat = $laporan->suratTugas->no_surat ?: ('laporan-'.$laporan->id);
        $safeNoSurat = str_replace(['/', '\\'], '-', $noSurat);
        $filename = 'Laporan_'.$safeNoSurat.'.'.$extension;
        $tahun = $laporan->suratTugas->tgl_surat ? Carbon::parse($laporan->suratTugas->tgl_surat)->format('Y') : date('Y');
        $path = $uploader->upload($file, 'perjadin/laporan', $laporan->suratTugas->satuan_kerja_kode, $tahun, $filename);

        $laporan->file_path = $path;
        $laporan->save();

        return response()->json([
            'status' => 'success',
            'message' => 'File Laporan uploaded successfully',
            'data' => $laporan,
        ]);
    }

    public function download(Request $request, string $id)
    {
        $user = $request->user();
        if (! $user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized. Please login to continue.',
            ], 401);
        }
        $canViewAll = $this->canViewAllLaporan($user);

        $laporan = PerjadinLaporan::with('suratTugas.pelaksanas')->where('slug', $id)->first();

        if (! $laporan) {
            $laporan = PerjadinLaporan::with('suratTugas.pelaksanas')->find($id);
        }

        if (! $laporan || ! $laporan->file_path) {
            return response()->json([
                'status' => 'error',
                'message' => 'File not found',
            ], 404);
        }

        if (! $canViewAll && ! $this->isPelaksanaOrganik($request, $laporan)) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have access to download this laporan',
            ], 403);
        }

        $uploader = app(\App\Services\UploaderStorageService::class);
        if (! $uploader->exists($laporan->file_path)) {
            return response()->json([
                'status' => 'error',
                'message' => 'File not found in storage',
            ], 404);
        }

        if ($laporan->suratTugas && $laporan->suratTugas->no_surat) {
            $safeNoSurat = str_replace(['/', '\\'], '-', $laporan->suratTugas->no_surat);
            $downloadName = 'Laporan_'.$safeNoSurat.'.pdf';
        } else {
            $downloadName = basename($laporan->file_path);
        }

        return $uploader->readResponse($laporan->file_path, $downloadName);
    }

    public function uploadKwitansi(Request $request, string $id)
    {
        $user = $request->user();
        $isAdmin = RoleGroups::hasGroup($user, 'perjadin_admin');

        $laporan = PerjadinLaporan::with('suratTugas.pelaksanas')->where('slug', $id)->first();

        if (! $laporan) {
            $laporan = PerjadinLaporan::with('suratTugas.pelaksanas')->find($id);
        }

        if (! $laporan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan not found',
            ], 404);
        }

        if (! $laporan->suratTugas) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas not found for this laporan',
            ], 404);
        }

        if (! $isAdmin && ! $this->isPelaksanaOrganik($request, $laporan)) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have access to upload kwitansi for this laporan',
            ], 403);
        }

        $request->validate([
            'file_kwitansi' => 'required|file|mimes:pdf|max:5120',
        ]);

        $uploader = app(\App\Services\UploaderStorageService::class);
        if ($laporan->kwitansi_path) {
            $uploader->delete($laporan->kwitansi_path);
        }

        $file = $request->file('file_kwitansi');
        $extension = $file->getClientOriginalExtension() ?: 'pdf';
        $noSurat = $laporan->suratTugas->no_surat ?: ('kwitansi-'.$laporan->id);
        $safeNoSurat = str_replace(['/', '\\'], '-', $noSurat);
        $filename = 'Kwitansi_'.$safeNoSurat.'.'.$extension;
        $tahun = $laporan->suratTugas->tgl_surat ? \Carbon\Carbon::parse($laporan->suratTugas->tgl_surat)->format('Y') : date('Y');
        $path = $uploader->upload($file, 'perjadin/kwitansi', $laporan->suratTugas->satuan_kerja_kode, $tahun, $filename);

        $laporan->kwitansi_path = $path;
        $laporan->save();

        return response()->json([
            'status' => 'success',
            'message' => 'File Kwitansi uploaded successfully',
            'data' => $laporan,
        ]);
    }

    public function downloadKwitansi(Request $request, string $id)
    {
        $user = $request->user();
        $canViewAll = $this->canViewAllLaporan($user);

        $laporan = PerjadinLaporan::with('suratTugas.pelaksanas')->where('slug', $id)->first();

        if (! $laporan) {
            $laporan = PerjadinLaporan::with('suratTugas.pelaksanas')->find($id);
        }

        if (! $laporan || ! $laporan->kwitansi_path) {
            return response()->json([
                'status' => 'error',
                'message' => 'File not found',
            ], 404);
        }

        if (! $canViewAll && $user && $user->pegawai_id) {
            $pegawai = Pegawai::find($user->pegawai_id);
            if (! $pegawai || ! $pegawai->nip_baru || ! $laporan->suratTugas || ! $laporan->suratTugas->pelaksanas || ! $laporan->suratTugas->pelaksanas->contains(function ($p) use ($pegawai) {
                return $p->nip_nik === $pegawai->nip_baru && $p->tipe_pelaksana === 'Organik';
            })) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You do not have access to download kwitansi',
                ], 403);
            }
        }

        $uploader = app(\App\Services\UploaderStorageService::class);
        if (! $uploader->exists($laporan->kwitansi_path)) {
            return response()->json([
                'status' => 'error',
                'message' => 'File not found in storage',
            ], 404);
        }

        if ($laporan->suratTugas && $laporan->suratTugas->no_surat) {
            $safeNoSurat = str_replace(['/', '\\'], '-', $laporan->suratTugas->no_surat);
            $downloadName = 'Kwitansi_'.$safeNoSurat.'.pdf';
        } else {
            $downloadName = basename($laporan->kwitansi_path);
        }

        return $uploader->downloadResponse($laporan->kwitansi_path, $downloadName);
    }

    /**
     * Generate Word Document using OpenTBS
     */
    public function generateWord(Request $request, string $id)
    {
        $user = $request->user();
        $canViewAll = $this->canViewAllLaporan($user);

        $relations = [
            'suratTugas.satuanKerja',
            'suratTugas.pelaksanas.pegawai.timKerja',
            'suratTugas.pelaksanas.mitra',
            'suratTugas.pelaksanas.stakeholder',
            'pembuatLaporan',
            'rincianBiayas',
            'fotos',
            'ketuaTim.ketuaTimKerja',
        ];

        $laporan = PerjadinLaporan::with($relations)->where('slug', $id)->first();
        if (! $laporan) {
            $laporan = PerjadinLaporan::with($relations)->find($id);
        }

        if (! $laporan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan not found',
            ], 404);
        }

        if (! $canViewAll) {
            $executorNipBaru = $this->getExecutorNipBaruFromRequest($request);
            $executorNipBaru = trim((string) ($executorNipBaru ?? ''));

            $isPelaksana = false;
            if ($executorNipBaru !== '' && $laporan->suratTugas && $laporan->suratTugas->pelaksanas) {
                $isPelaksana = $laporan->suratTugas->pelaksanas->contains(function ($p) use ($executorNipBaru) {
                    $nip = trim((string) ($p->nip_nik ?? ''));
                    $tipe = strtolower(trim((string) ($p->tipe_pelaksana ?? '')));

                    return $nip !== '' && $nip === $executorNipBaru && $tipe === 'organik';
                });
            }

            if (! $isPelaksana) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You do not have access to generate this laporan',
                ], 403);
            }
        }

        $suratTugas = $laporan->suratTugas;
        $pelaksanas = $suratTugas->pelaksanas->filter(function ($p) {
            return $p->status_kehadiran == 1;
        });

        $templateName = $pelaksanas->count() <= 1
            ? 'laporan-perjadin-1a.docx'
            : 'laporan-perjadin-1b.docx';

        $templatePath = storage_path('app/templates/'.$templateName);

        // if (!file_exists($templatePath)) {
        //     $fallback1 = storage_path('app/templates/laporan-perjadin-1a.docx');
        //     $fallback2 = storage_path('app/templates/laporan-perjadin-1b.docx');
        //     if (file_exists($fallback1)) {
        //         $templatePath = $fallback1;
        //     } elseif (file_exists($fallback2)) {
        //         $templatePath = $fallback2;
        //     }
        // }

        // Initialize TBS
        $TBS = $this->initializeTBS();
        if (! $TBS || ! file_exists($templatePath)) {
            // If TBS fails or template missing, return error or basic text
            // For now, let's return error if template missing
            if (! file_exists($templatePath)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Template laporan not found. Letakkan laporan-perjadin-1a.docx atau laporan-perjadin-1b.docx di storage/app/templates/',
                ], 404);
            }

            // If TBS class missing
            return response()->json([
                'status' => 'error',
                'message' => 'OpenTBS library not initialized properly.',
            ], 500);
        }

        try {
            // Load template
            $TBS->LoadTemplate($templatePath, OPENTBS_ALREADY_UTF8);
            $TBS->NoErr = true;

            $pejabatData = [];
            $items = $this->parseDaftarPejabat($laporan->daftar_pejabat);
            $i = 1;
            foreach ($items as $text) {
                $pejabatData[] = [
                    '#' => $i++,
                    'nama' => (string) $text,
                ];
            }

            if (empty($pejabatData)) {
                $pejabatData[] = [
                    '#' => 1,
                    'nama' => '-',
                ];
            }

            $TBS->MergeBlock('pejabat', $pejabatData);

            $tandaTangan = [];
            $i = 1;
            foreach ($pelaksanas as $pelaksana) {
                $tandaTangan[] = [
                    '#' => $i++,
                    'nama' => '',
                ];
            }

            $TBS->MergeBlock('tandaTangan', $tandaTangan);

            $pelaksanaData = [];
            $iPel = 1;
            foreach ($pelaksanas as $pelaksana) {
                $pelaksanaData[] = [
                    '#' => $iPel++,
                    'nama' => $pelaksana->resolveNama(),
                ];
            }

            if (empty($pelaksanaData)) {
                $pelaksanaData[] = [
                    '#' => 1,
                    'nama' => '-',
                ];
            }

            $TBS->MergeBlock('pelaksana', $pelaksanaData);

            // Format Dates
            $tglSurat = $suratTugas->created_at
                ? Carbon::parse($suratTugas->created_at)->locale('id')->isoFormat('D MMMM Y')
                : '-';

            $tglMulai = $suratTugas->tgl_berangkat
                ? Carbon::parse($suratTugas->tgl_berangkat)->locale('id')->isoFormat('D MMMM Y')
                : '-';

            $tglSelesai = $suratTugas->tgl_pulang
                ? Carbon::parse($suratTugas->tgl_pulang)->locale('id')->isoFormat('D MMMM Y')
                : '-';

            $tglLaporan = $laporan->created_at
                ? Carbon::parse($laporan->created_at)->locale('id')->isoFormat('D MMMM Y')
                : Carbon::now()->locale('id')->isoFormat('D MMMM Y');

            $satker = $suratTugas->satuanKerja;
            $ibukota = $satker ? ($satker->ibukota ?? '-') : '-';

            $ketuaTimPegawai = $laporan->ketuaTim;
            $namaKetuaTim = '-';
            $nipKetuaTim = '-';
            $namaTim = 'Ketua Tim';

            if ($ketuaTimPegawai) {
                $namaKetuaTim = $ketuaTimPegawai->nama ?? '-';
                $nipKetuaTim = $ketuaTimPegawai->nip_baru ?? '-';

                $timSebagaiKetua = $ketuaTimPegawai->ketuaTimKerja->first();
                if ($timSebagaiKetua) {
                    $namaTim = 'Ketua '.$timSebagaiKetua->nama;
                }
            }

            // Prepare Documentation Photos
            $foto1 = '';
            $caption1 = '';
            $foto2 = '';
            $caption2 = '';

            if ($laporan->fotos && $laporan->fotos->count() > 0) {
                $uploader = app(\App\Services\UploaderStorageService::class);
                $fotos = $laporan->fotos->values();

                if ($fotos->get(0)) {
                    $f = $fotos->get(0);
                    $local1 = $uploader->ensureLocalPath($f->file_path);
                    if ($local1) {
                        $foto1 = $local1;
                        $caption1 = $f->caption ?? '';
                    }
                }

                if ($fotos->get(1)) {
                    $f = $fotos->get(1);
                    $local2 = $uploader->ensureLocalPath($f->file_path);
                    if ($local2) {
                        $foto2 = $local2;
                        $caption2 = $f->caption ?? '';
                    }
                }
            }

            if ($foto1 !== '') {
                $this->applyWordPictureSameHeight($TBS, ['foto1', '#foto1#', 'FOTO1', '#FOTO1#'], $foto1);
            }
            if ($foto2 !== '') {
                $this->applyWordPictureSameHeight($TBS, ['foto2', '#foto2#', 'FOTO2', '#FOTO2#'], $foto2);
            }

            $pelaksanaUtama = $pelaksanas->first();
            $namaPelaksana = $pelaksanaUtama ? $pelaksanaUtama->resolveNama() : '-';

            $lokasiPelaksanaan = $suratTugas->lokasi_tujuan ?? '-';
            $waktuPelaksanaan = ($tglMulai !== '-' && $tglSelesai !== '-') ? $tglMulai.' s.d '.$tglSelesai : '-';

            $sumberAnggaran = $suratTugas->sumber_anggaran;
            if ($suratTugas->kode_anggaran) {
                $sumberAnggaran = trim(($sumberAnggaran ?? '').' / '.$suratTugas->kode_anggaran);
            }
            if (! $sumberAnggaran) {
                $sumberAnggaran = '-';
            }

            $laporanData = [
                'dasar_pelaksanaan' => $laporan->dasar_pelaksanaan ?? '-',
                'no_surat' => $suratTugas->no_surat,
                'tgl_surat' => $tglSurat,
                'jml_hari' => $suratTugas->lama_hari ?? '-',
                'tgl_mulai' => $tglMulai,
                'tujuan_pelaksanaan' => $this->cleanHtmlForWord($suratTugas->tujuan_kegiatan),
                'agenda' => $this->formatRichTextForWord($laporan->agenda),
                'nama_pelaksana' => $namaPelaksana,
                'lokasi_pelaksanaan' => $lokasiPelaksanaan,
                'waktu_pelaksanaan' => $waktuPelaksanaan,
                'sumber_anggaran' => $sumberAnggaran,
                'caption1' => $caption1,
                'caption2' => $caption2,
                'ibukota' => $ibukota,
                'tgl_laporan' => $tglLaporan,
                'nama_tim' => $namaTim,
                'nama_ketua_tim' => $namaKetuaTim,
                'nip_ketua_tim' => $nipKetuaTim,
            ];

            // Merge Laporan Fields
            $TBS->MergeField('laporan', $laporanData);
            $TBS->MergeField('var', $laporanData);

            // Set VarRef for Photos (onshow)
            $TBS->VarRef = [
                'foto1' => $foto1,
                'foto2' => $foto2,
            ];

            // Output
            $noSurat = $suratTugas->no_surat ?? ('ID-'.$suratTugas->id);
            $safeNoSurat = str_replace(['/', '\\'], '-', $noSurat);
            $filename = 'Laporan_'.$safeNoSurat.'.docx';

            // Use temporary file to avoid exit() which breaks tests
            $tempFile = tempnam(sys_get_temp_dir(), 'laporan_');
            $TBS->Show(OPENTBS_FILE, $tempFile);

            return response()->download($tempFile, $filename)->deleteFileAfterSend(true);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Error generating document: '.$e->getMessage().' '.$e->getTraceAsString(),
            ], 500);
        }
    }

    /**
     * Generate Laporan dalam bentuk PDF menggunakan mPDF.
     *
     * File akan disimpan di storage/app/generates/laporan dengan nama
     * Laporan_{no_surat}.pdf selaras dengan format Word.
     */
    public function generatePdf(Request $request, string $slug)
    {
        $laporan = PerjadinLaporan::with([
            'suratTugas.satuanKerja',
            'suratTugas.pelaksanas.pegawai.timKerja',
            'suratTugas.pelaksanas.mitra',
            'suratTugas.pelaksanas.stakeholder',
            'ketuaTim.ketuaTimKerja',
            'fotos',
        ])->where('slug', $slug)->first();

        if (! $laporan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan not found',
            ], 404);
        }

        $suratTugas = $laporan->suratTugas;
        $pelaksanas = $suratTugas->pelaksanas->filter(function ($p) {
            return $p->status_kehadiran == 1;
        });

        $tglSurat = $suratTugas->created_at
            ? Carbon::parse($suratTugas->created_at)->locale('id')->isoFormat('D MMMM Y')
            : '-';

        $tglMulai = $suratTugas->tgl_berangkat
            ? Carbon::parse($suratTugas->tgl_berangkat)->locale('id')->isoFormat('D MMMM Y')
            : '-';

        $tglSelesai = $suratTugas->tgl_pulang
            ? Carbon::parse($suratTugas->tgl_pulang)->locale('id')->isoFormat('D MMMM Y')
            : '-';

        $tglLaporan = $laporan->updated_at
            ? Carbon::parse($laporan->updated_at)->locale('id')->isoFormat('D MMMM Y')
            : Carbon::now()->locale('id')->isoFormat('D MMMM Y');

        $satker = $suratTugas->satuanKerja;
        $ibukota = $satker ? ($satker->ibukota ?? '-') : '-';

        $ketuaTimPegawai = $laporan->ketuaTim;
        $namaKetuaTim = '-';
        $nipKetuaTim = '-';
        $namaTim = 'Ketua Tim';

        if ($ketuaTimPegawai) {
            $namaKetuaTim = trim((string) ($ketuaTimPegawai->nama_gelar ?? '')) ?: (trim((string) ($ketuaTimPegawai->nama ?? '')) ?: '-');
            $nipKetuaTim = $ketuaTimPegawai->nip_baru ?? '-';

            $timSebagaiKetua = $ketuaTimPegawai->ketuaTimKerja->first();
            if ($timSebagaiKetua) {
                $namaTim = 'Ketua '.$timSebagaiKetua->nama;
            }
        }

        // Pelaksana List (Organik, Mitra, dan Stakeholder)
        $pelaksanaList = [];
        foreach ($pelaksanas as $p) {
            $rawNip = (string) ($p->nip_nik ?? '-');
            $pelaksanaList[] = [
                'nama' => $p->resolveNama(),
                'nip' => str_starts_with($rawNip, 'STK-') ? '-' : $rawNip,
            ];
        }

        // Pejabat List
        $pejabatData = $this->parseDaftarPejabat($laporan->daftar_pejabat);
        if (empty($pejabatData)) {
            $pejabatData[] = '-';
        }

        // Photos
        $fotosData = [];
        if ($laporan->fotos && $laporan->fotos->count() > 0) {
            $uploader = app(\App\Services\UploaderStorageService::class);
            foreach ($laporan->fotos as $foto) {
                $abs = $uploader->ensureLocalPath($foto->file_path);
                if ($abs) {
                    $w = null;
                    $h = null;
                    if (is_file($abs)) {
                        $size = @getimagesize($abs);
                        if (is_array($size)) {
                            $w = $size[0] ?? null;
                            $h = $size[1] ?? null;
                        }
                    }
                    $fotosData[] = [
                        'path' => $abs,
                        'caption' => $foto->caption,
                        'width' => $w,
                        'height' => $h,
                    ];
                }
            }
        }

        if (! empty($fotosData)) {
            $n = count($fotosData);
            for ($i = 0; $i < $n; $i += 2) {
                $h1 = $fotosData[$i]['height'] ?? null;
                $h2 = ($i + 1 < $n) ? ($fotosData[$i + 1]['height'] ?? null) : null;
                $fallback = 350;
                $min = $fallback;
                if ($h1 && $h2) {
                    $min = min($h1, $h2);
                } elseif ($h1) {
                    $min = $h1;
                } elseif ($h2) {
                    $min = $h2;
                }
                $min = min($min, $fallback);
                $fotosData[$i]['target_height'] = $min;
                if ($i + 1 < $n) {
                    $fotosData[$i + 1]['target_height'] = $min;
                }
            }
        }

        $lokasiPelaksanaan = $suratTugas->lokasi_tujuan ?? '-';
        $waktuPelaksanaan = ($tglMulai !== '-' && $tglSelesai !== '-') ? $tglMulai.' s.d '.$tglSelesai : '-';

        $sumberAnggaran = $suratTugas->sumber_anggaran;
        if ($suratTugas->kode_anggaran) {
            $sumberAnggaran = trim(($sumberAnggaran ?? '').' / '.$suratTugas->kode_anggaran);
        }
        if (! $sumberAnggaran) {
            $sumberAnggaran = '-';
        }

        $laporanData = [
            'dasar_pelaksanaan' => $laporan->dasar_pelaksanaan ?? '-',
            'no_surat' => $suratTugas->no_surat,
            'tgl_surat' => $tglSurat,
            'jml_hari' => $suratTugas->lama_hari ?? '-',
            'tgl_mulai' => $tglMulai,
            'tujuan_pelaksanaan' => $suratTugas->tujuan_kegiatan,
            'agenda' => $this->slateToHtml($laporan->agenda),
            'pelaksanas' => $pelaksanaList,
            'pejabat_list' => $pejabatData,
            'fotos' => $fotosData,
            'lokasi_pelaksanaan' => $lokasiPelaksanaan,
            'waktu_pelaksanaan' => $waktuPelaksanaan,
            'sumber_anggaran' => $sumberAnggaran,
            'ibukota' => $ibukota,
            'tgl_laporan' => $tglLaporan,
            'nama_tim' => $namaTim,
            'nama_ketua_tim' => $namaKetuaTim,
            'nip_ketua_tim' => $nipKetuaTim,
        ];

        try {
            $html = view('pdf.laporan', [
                'laporan' => $laporanData,
            ])->render();

            $html = $this->sanitizeListHtml($html);

            $tempDir = storage_path('app/mpdf');
            if (! is_dir($tempDir)) {
                @mkdir($tempDir, 0775, true);
            }
            if (! is_dir($tempDir) || ! is_writable($tempDir)) {
                $tempDir = sys_get_temp_dir().DIRECTORY_SEPARATOR.'mpdf';
                if (! is_dir($tempDir)) {
                    @mkdir($tempDir, 0775, true);
                }
            }

            $mpdf = \App\Support\MpdfFactory::make([
                'margin_bottom' => 25,
                'tempDir' => $tempDir,
            ]);
            $mpdf->list_auto_mode = 'browser';
            $generatedAt = Carbon::now()->locale('id')->isoFormat('D MMMM Y HH:mm:ss');
            $footerHtml = '<table width="100%" style="border-top: 1px solid #000000; font-size: 9pt;">
                <tr>
                    <td width="80%" style="text-align: left;">Laporan ini di-generate oleh GAWI pada '.$generatedAt.' WIB</td>
                    <td width="20%" style="text-align: right;">{PAGENO} / {nbpg}</td>
                </tr>
            </table>';
            $mpdf->SetHTMLFooter($footerHtml);
            $mpdf->WriteHTML($html);

            $noSurat = $suratTugas->no_surat ?? ('ID-'.$suratTugas->id);
            $safeNoSurat = str_replace(['/', '\\'], '-', $noSurat);
            $filename = 'Laporan_'.$safeNoSurat.'.pdf';
            $mpdf->SetTitle($filename);

            $pdfBytes = $mpdf->Output('', \Mpdf\Output\Destination::STRING_RETURN);

            return response($pdfBytes, 200, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'inline; filename="'.$filename.'"',
            ]);
        } catch (\Throwable $e) {
            $ref = (string) Str::uuid();
            try {
                Log::error('Generate laporan PDF failed', [
                    'ref' => $ref,
                    'slug' => $slug,
                    'laporan_id' => $laporan->id ?? null,
                    'surat_tugas_id' => $suratTugas->id ?? null,
                    'user_id' => $request->user()?->id,
                    'user_email' => $request->user()?->email,
                    'executor_nip_baru' => $this->getExecutorNipBaruFromRequest($request),
                    'temp_dir' => $tempDir ?? null,
                    'error' => $e->getMessage(),
                ]);
            } catch (\Throwable $ignored) {
            }

            return response()->json([
                'status' => 'error',
                'message' => config('app.debug') ? $e->getMessage() : 'Gagal generate PDF laporan (ref: '.$ref.')',
            ], 500);
        }
    }

    /**
     * Sanitize HTML untuk mpdf: pastikan tag list (<ul>/<ol>/<li>) seimbang.
     * mpdf memunculkan "Undefined array key list_style_type" saat menemukan
     * <li> tanpa parent <ul>/<ol> yang valid. Elemen <li> yatim dibungkus <ul>
     * default, lalu DOMDocument merapikan struktur tag yang tidak seimbang.
     */
    private function sanitizeListHtml(string $html): string
    {
        if (trim($html) === '') {
            return $html;
        }

        // Hanya jalankan jika ada tag list untuk menghindari overhead
        if (stripos($html, '<li') === false && stripos($html, '<ul') === false && stripos($html, '<ol') === false) {
            return $html;
        }

        $doc = new \DOMDocument;
        $previous = libxml_use_internal_errors(true);
        // Wrapper <div> agar parse sebagai fragment; encoding utf-8 menjaga karakter Indonesia
        @$doc->loadHTML('<?xml encoding="utf-8"?><div>'.$html.'</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $div = $doc->getElementsByTagName('div')->item(0);
        if (! $div) {
            return $html;
        }

        // Bungkus <li> yang parent-nya BUKAN ul/ol dengan <ul> default.
        $xpath = new \DOMXPath($doc);
        $orphanLis = $xpath->query('//li[not(parent::ul) and not(parent::ol)]');
        foreach ($orphanLis as $li) {
            $parent = $li->parentNode;
            if (! $parent) {
                continue;
            }
            $ul = $doc->createElement('ul');
            $ul->setAttribute('style', 'margin: 5px 0; padding-left: 30px; list-style-type: disc; list-style-position: outside;');
            $parent->insertBefore($ul, $li);
            $ul->appendChild($li);
        }

        $sanitized = trim($doc->saveHTML($div));

        return $sanitized !== '' ? $sanitized : $html;
    }

    private function slateToHtml($value)
    {
        if (empty($value)) {
            return '-';
        }

        if (is_array($value)) {
            $html = '';
            foreach ($value as $node) {
                $html .= $this->renderSlateNode($node, null);
            }

            return $html ?: '-';
        }

        $trimmed = trim($value);

        // Decode HTML entities if they were encoded (e.g. &lt;p&gt;)
        if (stripos($trimmed, '&lt;') !== false && stripos($trimmed, '&gt;') !== false) {
            $candidate = htmlspecialchars_decode($trimmed, ENT_QUOTES);
            if (preg_match('/<[a-z][\s\S]*>/i', $candidate)) {
                $trimmed = $candidate;
            }
        }

        // 1. Check if it's Slate JSON string
        if ($trimmed !== '' && ($trimmed[0] === '[' || $trimmed[0] === '{')) {
            $decoded = json_decode($trimmed, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                $html = '';
                foreach ($decoded as $node) {
                    $html .= $this->renderSlateNode($node, null);
                }

                return $html ?: '-';
            }
        }

        // 2. Check if it's already HTML (from RichTextEditor)
        if (preg_match('/<[a-z][\s\S]*>/i', $trimmed)) {
            $allowedTags = '<p><br><strong><b><em><i><u><strike><s><ul><ol><li><h1><h2><h3><h4><blockquote><span><div>';
            $cleanHtml = strip_tags($trimmed, $allowedTags);

            return $cleanHtml !== '' ? $cleanHtml : '-';
        }

        // 3. Fallback for plain text
        return nl2br(e($value));
    }

    private function renderSlateNode($node, $parentType = null)
    {
        // Leaf node (text)
        if (isset($node['text'])) {
            $text = e($node['text']);
            if (! empty($node['bold'])) {
                $text = '<strong>'.$text.'</strong>';
            }
            if (! empty($node['italic'])) {
                $text = '<em>'.$text.'</em>';
            }
            if (! empty($node['underline'])) {
                $text = '<u>'.$text.'</u>';
            }
            if (! empty($node['code'])) {
                $text = '<code>'.$text.'</code>';
            }

            return $text;
        }

        // Element node
        $type = $node['type'] ?? 'paragraph';

        $childrenHtml = '';
        if (isset($node['children']) && is_array($node['children'])) {
            foreach ($node['children'] as $child) {
                $childrenHtml .= $this->renderSlateNode($child, $type);
            }
        }

        // Handle types
        switch ($type) {
            case 'block-quote':
                return '<blockquote style="border-left: 3px solid #ccc; padding-left: 10px; color: #666; margin: 5px 0;">'.$childrenHtml.'</blockquote>';
            case 'bulleted-list':
                return '<ul style="margin: 5px 0; padding-left: 30px; list-style-type: disc; list-style-position: outside;">'.$childrenHtml.'</ul>';
            case 'numbered-list':
                return '<ol style="margin: 5px 0; padding-left: 30px; list-style-type: decimal; list-style-position: outside;">'.$childrenHtml.'</ol>';
            case 'list-item':
                // Defensive: bungkus <ul> default jika list-item tidak punya parent list
                // (malformed Slate JSON) agar mpdf selalu mengisi list_style_type terlebih
                // dahulu dan mencegah "Undefined array key list_style_type".
                if ($parentType !== 'bulleted-list' && $parentType !== 'numbered-list') {
                    return '<ul style="margin: 5px 0; padding-left: 30px; list-style-type: disc; list-style-position: outside;"><li style="text-align: justify; margin: 2px 0;">'.$childrenHtml.'</li></ul>';
                }

                return '<li style="text-align: justify; margin: 2px 0;">'.$childrenHtml.'</li>';
            case 'heading-one':
                return '<h1 style="font-size: 14pt; font-weight: bold; margin: 10px 0;">'.$childrenHtml.'</h1>';
            case 'heading-two':
                return '<h2 style="font-size: 12pt; font-weight: bold; margin: 8px 0;">'.$childrenHtml.'</h2>';
            case 'link':
                $url = e($node['url'] ?? '#');

                return '<a href="'.$url.'" style="color: blue; text-decoration: underline;">'.$childrenHtml.'</a>';
            case 'paragraph':
            default:
                // Only render paragraph if it has content or is not empty
                if (trim(strip_tags($childrenHtml)) === '') {
                    return '<p style="margin: 0;">&nbsp;</p>';
                }

                return '<p style="margin: 0 0 5px 0;">'.$childrenHtml.'</p>';
        }
    }

    /**
     * Initialize TBS Class
     */
    private function initializeTBS()
    {
        $tbsCorePath = base_path('vendor/tinybutstrong/tinybutstrong/tbs_class.php');
        $tbsPluginPath = base_path('vendor/tinybutstrong/opentbs/tbs_plugin_opentbs.php');

        // Check if files exist (manual check if not autoloaded)
        // If installed via composer, classes might be available.
        if (! class_exists('clsTinyButStrong')) {
            if (file_exists($tbsCorePath) && file_exists($tbsPluginPath)) {
                require_once $tbsCorePath;
                require_once $tbsPluginPath;
            } else {
                return false;
            }
        }

        $TBS = new \clsTinyButStrong;
        // Check if OPENTBS_PLUGIN constant is defined, if not, assume string
        if (defined('OPENTBS_PLUGIN')) {
            $TBS->Plugin(TBS_INSTALL, OPENTBS_PLUGIN);
        } else {
            $TBS->Plugin(TBS_INSTALL, 'clsOpenTBS');
        }

        $TBS->NoErr = false;

        return $TBS;
    }

    private function cleanHtmlForWord($html)
    {
        if (empty($html)) {
            return '-';
        }

        $text = str_replace(['<br>', '<br/>', '<br />', '</p>', '</div>', '</li>'], "\n", $html);
        $text = strip_tags($text);
        $text = html_entity_decode($text);
        $text = preg_replace("/[\r\n]+/", "\n", $text);

        return trim($text);
    }

    private function formatRichTextForWord($value)
    {
        if ($value === null || $value === '') {
            return '-';
        }

        $nodes = null;

        if (is_array($value)) {
            $nodes = $value;
        } else {
            $trimmed = trim($value);
            if ($trimmed !== '' && ($trimmed[0] === '[' || $trimmed[0] === '{')) {
                $decoded = json_decode($trimmed, true);
                if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                    $nodes = $decoded;
                }
            }
        }

        if (! is_array($nodes)) {
            return $this->cleanHtmlForWord($value);
        }

        $lines = [];
        $counters = [];
        $this->collectSlateLines($nodes, $lines, null, $counters);

        $lines = array_map('trim', $lines);
        $lines = array_filter($lines, function ($t) {
            return $t !== '';
        });

        if (empty($lines)) {
            return '-';
        }

        return implode("\n", $lines);
    }

    private function collectSlateLines($nodes, array &$lines, $parentType = null, array &$counters = [])
    {
        foreach ($nodes as $node) {
            if (! is_array($node)) {
                continue;
            }

            $type = $node['type'] ?? null;

            if ($type === 'bulleted-list' || $type === 'numbered-list') {
                if ($type === 'numbered-list' && ! isset($counters['numbered'])) {
                    $counters['numbered'] = 1;
                }
                $children = $node['children'] ?? [];
                if (is_array($children)) {
                    $this->collectSlateLines($children, $lines, $type, $counters);
                }

                continue;
            }

            if ($type === 'list-item') {
                $textParts = [];
                $this->collectSlatePlainTexts($node['children'] ?? [], $textParts);
                $text = trim(implode('', $textParts));
                if ($text === '') {
                    continue;
                }

                if ($parentType === 'bulleted-list') {
                    $lines[] = '- '.$text;
                } elseif ($parentType === 'numbered-list') {
                    $num = $counters['numbered'] ?? 1;
                    $lines[] = $num.'. '.$text;
                    $counters['numbered'] = $num + 1;
                } else {
                    $lines[] = $text;
                }

                continue;
            }

            if (isset($node['text']) && is_string($node['text'])) {
                $text = trim($node['text']);
                if ($text !== '') {
                    $lines[] = $text;
                }

                continue;
            }

            if (isset($node['children']) && is_array($node['children'])) {
                $textParts = [];
                $this->collectSlatePlainTexts($node['children'], $textParts);
                $text = trim(implode('', $textParts));
                if ($text !== '') {
                    $lines[] = $text;
                }
            }
        }
    }

    private function collectSlatePlainTexts($nodes, array &$parts)
    {
        foreach ($nodes as $node) {
            if (! is_array($node)) {
                continue;
            }

            if (isset($node['text']) && is_string($node['text'])) {
                $parts[] = $node['text'];
            }

            if (isset($node['children']) && is_array($node['children'])) {
                $this->collectSlatePlainTexts($node['children'], $parts);
            }
        }
    }

    private function applyWordPictureSameHeight($TBS, array $pictureRefs, string $picturePath): void
    {
        if (! defined('OPENTBS_CHANGE_PICTURE') || $picturePath === '') {
            return;
        }

        foreach ($pictureRefs as $ref) {
            try {
                $TBS->Plugin(OPENTBS_CHANGE_PICTURE, $ref, $picturePath, ['adjust' => 'sameheight']);
            } catch (\Throwable $e) {
            }
        }
    }

    /**
     * Parse daftar_pejabat dari format JSON, array, atau newline-separated text.
     * Tidak memisahkan dengan tanda koma (,) agar gelar atau jabatan yang mengandung koma tetap utuh.
     */
    private function parseDaftarPejabat($rawPejabat): array
    {
        if (empty($rawPejabat)) {
            return [];
        }

        if (is_array($rawPejabat)) {
            return array_values(array_filter(array_map('trim', array_map(function ($item) {
                if (is_string($item)) {
                    return $item;
                }
                if (is_array($item)) {
                    return $item['nama'] ?? $item['nama_pejabat'] ?? $item['label'] ?? '';
                }
                return (string) $item;
            }, $rawPejabat)), fn ($v) => $v !== ''));
        }

        if (is_string($rawPejabat)) {
            $trimmed = trim($rawPejabat);
            if ($trimmed === '' || $trimmed === '[]') {
                return [];
            }

            // Jika string berformat JSON
            $decoded = json_decode($trimmed, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                return array_values(array_filter(array_map('trim', array_map(function ($item) {
                    if (is_string($item)) {
                        return $item;
                    }
                    if (is_array($item)) {
                        return $item['nama'] ?? $item['nama_pejabat'] ?? $item['label'] ?? '';
                    }
                    return (string) $item;
                }, $decoded)), fn ($v) => $v !== ''));
            }

            // Jika teks dipisahkan oleh baris baru
            if (str_contains($trimmed, "\n")) {
                $lines = preg_split('/\r\n|\r|\n/', $trimmed);
                return array_values(array_filter(array_map('trim', $lines), fn ($v) => $v !== ''));
            }

            // Teks satu baris utuh (jangan explode dengan koma)
            return [$trimmed];
        }

        return [];
    }
}
