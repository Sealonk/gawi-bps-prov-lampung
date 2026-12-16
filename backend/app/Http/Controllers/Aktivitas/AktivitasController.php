<?php

namespace App\Http\Controllers\Aktivitas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Aktivitas\StoreAktivitasKegiatanRequest;
use App\Http\Requests\Aktivitas\UpdateAktivitasKegiatanRequest;
use App\Models\AktivitasKegiatan;
use App\Models\Pegawai;
use App\Services\AktivitasService;
use App\Support\RoleGroups;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Controller pemantauan aktivitas pegawai, pengelolaan QR Code,
 * dan CRUD kegiatan manual dengan otorisasi berbasis role terpusat.
 */
class AktivitasController extends Controller
{
    /** Batas maksimal rentang hari agar query tetap ringan. */
    private const MAX_RANGE_DAYS = 92;

    private function hasAccess($user): bool
    {
        return RoleGroups::hasGroup($user, 'aktivitas_access');
    }

    private function isSuperadmin($user): bool
    {
        return RoleGroups::hasGroup($user, 'aktivitas_superadmin');
    }

    private function isAdmin($user): bool
    {
        return RoleGroups::hasGroup($user, 'aktivitas_admin');
    }

    private function canViewAllInSatker($user): bool
    {
        return RoleGroups::hasGroup($user, 'aktivitas_viewer');
    }

    private function getUserSatkerKode($user): ?string
    {
        return $user?->satuan_kerja_kode ?: $user?->pegawai?->satuan_kerja_kode;
    }

    private function getUserNipBaru($user): ?string
    {
        return $user?->nip_baru ?: $user?->pegawai?->nip_baru;
    }

    /**
     * Menentukan apakah pengguna dapat melihat pegawai target:
     * - aktivitas-superadmin: semua satker
     * - aktivitas-admin & aktivitas-kepala: seluruh pegawai di satkernya
     * - aktivitas-operator: hanya dirinya sendiri (nip_baru sama)
     */
    private function canViewPegawai($user, Pegawai $pegawai): bool
    {
        if ($this->isSuperadmin($user)) {
            return true;
        }

        $userSatker = $this->getUserSatkerKode($user);
        if ($userSatker === null || (string) $pegawai->satuan_kerja_kode !== (string) $userSatker) {
            return false;
        }

        if ($this->canViewAllInSatker($user)) {
            return true;
        }

        $userNip = $this->getUserNipBaru($user);

        return ! empty($userNip) && (string) $pegawai->nip_baru === (string) $userNip;
    }

    /**
     * Menentukan apakah pengguna dapat melakukan CRUD kegiatan untuk pegawai target:
     * - aktivitas-superadmin: semua satker
     * - aktivitas-admin: pegawai pada satkernya sendiri
     * - aktivitas-kepala & aktivitas-operator: hanya pegawai dengan nip_baru milik sendiri
     */
    private function canManagePegawai($user, Pegawai $pegawai): bool
    {
        if ($this->isSuperadmin($user)) {
            return true;
        }

        if (! $this->canViewPegawai($user, $pegawai)) {
            return false;
        }

        if ($this->isAdmin($user)) {
            return true;
        }

        $userNip = $this->getUserNipBaru($user);

        return ! empty($userNip) && (string) $pegawai->nip_baru === (string) $userNip;
    }

    private function forbid(string $message = 'Anda tidak memiliki akses untuk aksi ini.'): JsonResponse
    {
        return response()->json([
            'status' => 'error',
            'message' => $message,
        ], 403);
    }

    /**
     * Menentukan rentang tanggal filter dengan batas maksimal 92 hari.
     *
     * @return array{0: Carbon, 1: Carbon}
     */
    private function resolveDateRange(Request $request): array
    {
        $from = $request->filled('from') ? Carbon::parse($request->from) : Carbon::today()->startOfMonth();
        $to = $request->filled('to') ? Carbon::parse($request->to) : Carbon::today();

        if ($to->lt($from)) {
            $to = $from->copy();
        }
        if ($from->diffInDays($to) > self::MAX_RANGE_DAYS) {
            $to = $from->copy()->addDays(self::MAX_RANGE_DAYS);
        }

        return [$from, $to];
    }

    /**
     * Daftar pegawai aktif beserta aktivitasnya pada rentang tanggal.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $this->hasAccess($user)) {
            return $this->forbid();
        }

        [$from, $to] = $this->resolveDateRange($request);

        $query = Pegawai::query()
            ->select(['id', 'nama', 'nip_baru', 'jabatan', 'satuan_kerja_kode', 'aktivitas_token'])
            ->with('satuanKerja:kode,nama')
            ->where('status', true)
            ->whereNotNull('nip_baru');

        if ($this->isSuperadmin($user)) {
            if ($request->filled('satuan_kerja_kode')) {
                $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
            }
        } elseif ($this->canViewAllInSatker($user)) {
            $userSatker = $this->getUserSatkerKode($user);
            if (! $userSatker) {
                $query->whereRaw('1 = 0');
            } else {
                $query->where('satuan_kerja_kode', $userSatker);
            }
        } else {
            // Role aktivitas-operator hanya melihat aktivitas miliknya sendiri
            $userNip = $this->getUserNipBaru($user);
            if (! $userNip) {
                $query->whereRaw('1 = 0');
            } else {
                $query->where('nip_baru', $userNip);
            }
        }

        if ($request->filled('search')) {
            $keyword = $request->search;
            $query->where(fn ($q) => $q->where('nama', 'like', "%{$keyword}%")->orWhere('nip_baru', 'like', "%{$keyword}%"));
        }

        $allNips = (clone $query)->pluck('nip_baru')->all();
        $allAktivitas = AktivitasService::forPegawai($allNips, $from, $to);

        $summary = [
            'total' => count($allNips),
            'ada_aktivitas' => 0,
            'tanpa_aktivitas' => 0,
            'perjalanan_dinas' => 0,
            'penugasan' => 0,
            'rapat' => 0,
            'kegiatan' => 0,
        ];

        $statusFilter = $request->query('status_aktivitas');
        $filteredNips = [];

        foreach ($allNips as $nip) {
            $items = $allAktivitas[$nip] ?? [];
            $hasAny = count($items) > 0;
            $hasPerjadin = false;
            $hasPenugasan = false;
            $hasRapat = false;
            $hasKegiatan = false;

            foreach ($items as $act) {
                if (($act['tipe'] ?? '') === 'perjalanan_dinas') {
                    if (! empty($act['pembebanan'])) {
                        $hasPerjadin = true;
                    } else {
                        $hasPenugasan = true;
                    }
                } elseif (($act['tipe'] ?? '') === 'rapat') {
                    $hasRapat = true;
                } elseif (($act['tipe'] ?? '') === 'kegiatan') {
                    $hasKegiatan = true;
                }
            }

            if ($hasAny) {
                $summary['ada_aktivitas']++;
            } else {
                $summary['tanpa_aktivitas']++;
            }
            if ($hasPerjadin) {
                $summary['perjalanan_dinas']++;
            }
            if ($hasPenugasan) {
                $summary['penugasan']++;
            }
            if ($hasRapat) {
                $summary['rapat']++;
            }
            if ($hasKegiatan) {
                $summary['kegiatan']++;
            }

            $matched = match ($statusFilter) {
                'ada_aktivitas' => $hasAny,
                'tanpa_aktivitas' => ! $hasAny,
                'perjalanan_dinas' => $hasPerjadin,
                'penugasan' => $hasPenugasan,
                'rapat' => $hasRapat,
                'kegiatan' => $hasKegiatan,
                default => true,
            };

            if ($matched) {
                $filteredNips[] = $nip;
            }
        }

        if ($request->filled('status_aktivitas') && $statusFilter !== 'all') {
            if (empty($filteredNips)) {
                $query->whereRaw('1 = 0');
            } else {
                $query->whereIn('nip_baru', $filteredNips);
            }
        }

        $paginator = $query->orderBy('nama')->paginate((int) $request->query('per_page', 10));
        $collection = $paginator->getCollection();
        AktivitasService::ensureTokensBulk($collection);

        $collection->transform(fn (Pegawai $pegawai) => [
            'id' => $pegawai->id,
            'nama' => $pegawai->nama,
            'nip_baru' => $pegawai->nip_baru,
            'jabatan' => $pegawai->jabatan,
            'satuan_kerja' => $pegawai->satuanKerja?->nama,
            'aktivitas_token' => $pegawai->aktivitas_token,
            'aktivitas' => $allAktivitas[$pegawai->nip_baru] ?? [],
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Data aktivitas pegawai berhasil dimuat.',
            'data' => $paginator,
            'summary' => $summary,
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
        ]);
    }

    /**
     * Detail aktivitas satu pegawai beserta token QR publiknya.
     */
    public function show(Request $request, string $nip): JsonResponse
    {
        $user = $request->user();
        if (! $this->hasAccess($user)) {
            return $this->forbid();
        }

        $pegawai = Pegawai::query()
            ->select(['id', 'nama', 'nip_baru', 'jabatan', 'satuan_kerja_kode', 'aktivitas_token'])
            ->with('satuanKerja:kode,nama')
            ->where('nip_baru', $nip)
            ->first();

        if (! $pegawai) {
            return response()->json(['status' => 'error', 'message' => 'Data pegawai tidak ditemukan.'], 404);
        }
        if (! $this->canViewPegawai($user, $pegawai)) {
            return $this->forbid('Anda hanya dapat melihat pegawai pada satuan kerja Anda.');
        }

        [$from, $to] = $this->resolveDateRange($request);

        return response()->json([
            'status' => 'success',
            'message' => 'Detail aktivitas pegawai berhasil dimuat.',
            'data' => [
                'pegawai' => [
                    'nama' => $pegawai->nama,
                    'nip_baru' => $pegawai->nip_baru,
                    'jabatan' => $pegawai->jabatan,
                    'satuan_kerja' => $pegawai->satuanKerja?->nama,
                    'aktivitas_token' => AktivitasService::ensureToken($pegawai),
                ],
                'aktivitas' => AktivitasService::forPegawai([$nip], $from, $to)[$nip] ?? [],
            ],
        ]);
    }

    /**
     * Membuat ulang token QR pegawai agar QR lama tidak lagi berlaku.
     */
    public function regenerateToken(Request $request, string $nip): JsonResponse
    {
        $user = $request->user();
        if (! $this->hasAccess($user)) {
            return $this->forbid();
        }

        $pegawai = Pegawai::query()
            ->select(['id', 'nip_baru', 'satuan_kerja_kode', 'aktivitas_token'])
            ->where('nip_baru', $nip)
            ->first();

        if (! $pegawai) {
            return response()->json(['status' => 'error', 'message' => 'Data pegawai tidak ditemukan.'], 404);
        }
        if (! $this->canManagePegawai($user, $pegawai)) {
            return $this->forbid('Anda tidak memiliki izin untuk mereset QR Code pegawai ini.');
        }

        $pegawai->aktivitas_token = Str::random(32);
        $pegawai->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Token QR berhasil dibuat ulang.',
            'data' => ['aktivitas_token' => $pegawai->aktivitas_token],
            'aktivitas_token' => $pegawai->aktivitas_token,
        ]);
    }

    /**
     * Daftar token seluruh pegawai aktif untuk cetak QR massal.
     */
    public function tokens(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $this->hasAccess($user)) {
            return $this->forbid();
        }

        $query = Pegawai::query()
            ->select(['id', 'nama', 'nip_baru', 'jabatan', 'satuan_kerja_kode', 'aktivitas_token'])
            ->where('status', true)
            ->whereNotNull('nip_baru');

        if ($this->isSuperadmin($user)) {
            if ($request->filled('satuan_kerja_kode')) {
                $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
            }
        } elseif ($this->canViewAllInSatker($user)) {
            $userSatker = $this->getUserSatkerKode($user);
            if (! $userSatker) {
                $query->whereRaw('1 = 0');
            } else {
                $query->where('satuan_kerja_kode', $userSatker);
            }
        } else {
            // Role aktivitas-operator hanya melihat aktivitas miliknya sendiri
            $userNip = $this->getUserNipBaru($user);
            if (! $userNip) {
                $query->whereRaw('1 = 0');
            } else {
                $query->where('nip_baru', $userNip);
            }
        }

        if ($request->filled('search')) {
            $keyword = $request->search;
            $query->where(fn ($q) => $q->where('nama', 'like', "%{$keyword}%")->orWhere('nip_baru', 'like', "%{$keyword}%"));
        }

        $pegawais = $query->orderBy('nama')->get();
        AktivitasService::ensureTokensBulk($pegawais);

        $data = $pegawais->map(fn (Pegawai $pegawai) => [
            'nama' => $pegawai->nama,
            'nip_baru' => $pegawai->nip_baru,
            'jabatan' => $pegawai->jabatan,
            'aktivitas_token' => $pegawai->aktivitas_token,
        ])->values();

        return response()->json([
            'status' => 'success',
            'message' => 'Daftar token QR pegawai berhasil dimuat.',
            'data' => $data,
        ]);
    }

    /**
     * Menyimpan kegiatan manual baru untuk pegawai.
     */
    public function storeKegiatan(StoreAktivitasKegiatanRequest $request): JsonResponse
    {
        $user = $request->user();
        if (! $this->hasAccess($user)) {
            return $this->forbid();
        }

        $validated = $request->validated();
        $pegawai = Pegawai::query()
            ->select(['id', 'nip_baru', 'satuan_kerja_kode'])
            ->where('nip_baru', $validated['nip_baru'])
            ->first();

        if (! $pegawai || ! $this->canManagePegawai($user, $pegawai)) {
            return $this->forbid('Anda hanya dapat mengelola aktivitas sesuai hak akses peran Anda.');
        }

        $validated['slug'] = Str::uuid()->toString();
        $validated['pembuat_nip_baru'] = $this->getUserNipBaru($user);

        $kegiatan = AktivitasKegiatan::create($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Kegiatan berhasil ditambahkan.',
            'data' => $kegiatan,
        ], 201);
    }

    /**
     * Memperbarui kegiatan manual yang sudah tersimpan.
     */
    public function updateKegiatan(UpdateAktivitasKegiatanRequest $request, string $slug): JsonResponse
    {
        $user = $request->user();
        if (! $this->hasAccess($user)) {
            return $this->forbid();
        }

        $kegiatan = AktivitasKegiatan::where('slug', $slug)->first();
        if (! $kegiatan) {
            return response()->json(['status' => 'error', 'message' => 'Data kegiatan tidak ditemukan.'], 404);
        }

        $pegawai = Pegawai::query()
            ->select(['id', 'nip_baru', 'satuan_kerja_kode'])
            ->where('nip_baru', $kegiatan->nip_baru)
            ->first();

        if (! $pegawai || ! $this->canManagePegawai($user, $pegawai)) {
            return $this->forbid('Anda hanya dapat mengubah aktivitas sesuai hak akses peran Anda.');
        }

        $kegiatan->update($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Kegiatan berhasil diperbarui.',
            'data' => $kegiatan,
        ]);
    }

    /**
     * Menghapus kegiatan manual berdasarkan slug.
     */
    public function destroyKegiatan(Request $request, string $slug): JsonResponse
    {
        $user = $request->user();
        if (! $this->hasAccess($user)) {
            return $this->forbid();
        }

        $kegiatan = AktivitasKegiatan::where('slug', $slug)->first();
        if (! $kegiatan) {
            return response()->json(['status' => 'error', 'message' => 'Data kegiatan tidak ditemukan.'], 404);
        }

        $pegawai = Pegawai::query()
            ->select(['id', 'nip_baru', 'satuan_kerja_kode'])
            ->where('nip_baru', $kegiatan->nip_baru)
            ->first();

        if (! $pegawai || ! $this->canManagePegawai($user, $pegawai)) {
            return $this->forbid('Anda hanya dapat menghapus aktivitas sesuai hak akses peran Anda.');
        }

        $kegiatan->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Kegiatan berhasil dihapus.',
            'data' => null,
        ]);
    }
}
