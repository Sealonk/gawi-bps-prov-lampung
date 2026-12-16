<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\BulkAssignRolesRequest;
use App\Models\User;
use App\Services\Master\UserService;
use App\Support\RoleGroups;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

/**
 * Controller Manajemen Akun Pengguna
 * Menangani routing, validasi request, dan delegasi ke UserService
 */
class UserController extends Controller
{
    protected UserService $userService;

    public function __construct(UserService $userService)
    {
        $this->userService = $userService;
    }

    /**
     * Menampilkan daftar pengguna dengan paginasi dan filter
     */
    public function index(Request $request)
    {
        $baseQuery = User::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $baseQuery->where(function ($q) use ($search) {
                $q->where('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status')) {
            $baseQuery->where('status', $request->boolean('status'));
        }

        if ($request->filled('satuan_kerja_kode')) {
            $baseQuery->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        // Hitung ringkasan kepemilikan role pengguna sebelum filter role_status diterapkan
        $total = (clone $baseQuery)->count();
        $denganRole = (clone $baseQuery)->whereHas('roles')->count();
        $summary = [
            'total' => $total,
            'dengan_role' => $denganRole,
            'tanpa_role' => max(0, $total - $denganRole),
        ];

        $query = (clone $baseQuery)->with([
            'satuanKerja:kode,nama',
            'pegawai:id,nama,email_bps,satuan_kerja_kode,nip_baru',
            'pegawai.satuanKerja:kode,nama',
            'roles:id,name',
        ]);

        $roleStatus = $request->query('role_status');
        if ($roleStatus === 'dengan_role') {
            $query->whereHas('roles');
        } elseif ($roleStatus === 'tanpa_role') {
            $query->whereDoesntHave('roles');
        }

        $query->orderByRaw('satuan_kerja_kode IS NULL asc')
            ->orderBy('satuan_kerja_kode', 'asc')
            ->orderBy('username', 'asc');

        if ($request->has('page') || $request->has('per_page') || $request->has('limit')) {
            $perPage = (int) $request->query('per_page', 10);
            $users = $query->paginate($perPage);
        } else {
            $users = $query->get();
        }

        return response()->json([
            'status' => 'success',
            'data' => $users,
            'summary' => $summary,
        ]);
    }

    /**
     * Endpoint lookup pengguna untuk dropdown / autocomplete
     */
    public function lookup(Request $request)
    {
        $data = $this->userService->lookupUsers($request);

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }

    /**
     * Menyimpan data user baru
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'username' => 'required|string|max:100|unique:users',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8',
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'pegawai_nip_baru' => 'nullable|string|max:50',
            'status' => 'boolean',
            'roles' => 'nullable|array',
            'roles.*' => 'exists:roles,name',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validasi data gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $user = $this->userService->createUser($validator->validated(), $request->roles);

            return response()->json([
                'status' => 'success',
                'message' => 'User berhasil dibuat',
                'data' => $user,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal membuat user: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Menampilkan detail user berdasarkan ID atau Slug
     */
    public function show(string $id)
    {
        $user = $this->userService->findByIdOrSlug($id);

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'User tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $user,
        ]);
    }

    /**
     * Memperbarui data user yang ada
     */
    public function update(Request $request, string $id)
    {
        $user = $this->userService->findByIdOrSlug($id);

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'User tidak ditemukan',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'username' => ['required', 'string', 'max:100', Rule::unique('users')->ignore($user->id)],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'password' => 'nullable|string|min:8',
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'pegawai_nip_baru' => 'nullable|string|max:50',
            'status' => 'boolean',
            'roles' => 'nullable|array',
            'roles.*' => 'exists:roles,name',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validasi data gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $user = $this->userService->updateUser($user, $validator->validated(), $request->roles);

            return response()->json([
                'status' => 'success',
                'message' => 'User berhasil diperbarui',
                'data' => $user,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal memperbarui user: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Menghapus akun user
     */
    public function destroy(string $id)
    {
        $user = $this->userService->findByIdOrSlug($id);

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'User tidak ditemukan',
            ], 404);
        }

        try {
            $this->userService->deleteUser($user);

            return response()->json([
                'status' => 'success',
                'message' => 'User berhasil dihapus',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menghapus user: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Import data user dari file Excel
     */
    public function import(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|file|mimes:xlsx,xls,csv|max:2048',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validasi berkas import gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $result = $this->userService->importUsers($request->file('file'));

            return response()->json([
                'status' => 'success',
                'message' => "Berhasil mengimport {$result['imported_count']} data Pengguna",
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Export data user ke file Excel
     */
    public function export(Request $request)
    {
        try {
            return $this->userService->exportUsers($request);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal export data: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Menambahkan, mengganti, atau mencabut role secara massal pada pengguna terpilih
     * atau seluruh pengguna sesuai filter aktif.
     */
    public function bulkAssignRoles(BulkAssignRolesRequest $request)
    {
        $actor = $request->user();
        if (! RoleGroups::hasGroup($actor, 'admin')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Anda tidak memiliki izin untuk mengubah role pengguna secara massal.',
            ], 403);
        }

        $validated = $request->validated();
        $isSuperadmin = RoleGroups::hasGroup($actor, 'superadmin');
        $selectAllFiltered = (bool) ($validated['select_all_filtered'] ?? false);
        $userIds = $validated['user_ids'] ?? [];

        if (! $selectAllFiltered && empty($userIds)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Pilih minimal satu pengguna terlebih dahulu.',
            ], 422);
        }

        $query = User::query()->select(['id', 'username', 'email', 'satuan_kerja_kode']);

        if (! $isSuperadmin) {
            $actorSatker = $actor?->satuan_kerja_kode ?: $actor?->pegawai?->satuan_kerja_kode;
            $query->where('satuan_kerja_kode', $actorSatker);
        } elseif (! empty($validated['satuan_kerja_kode'])) {
            $query->where('satuan_kerja_kode', $validated['satuan_kerja_kode']);
        }

        if ($selectAllFiltered) {
            if (! empty($validated['search'])) {
                $kw = $validated['search'];
                $query->where(fn ($q) => $q->where('username', 'like', "%{$kw}%")
                    ->orWhere('email', 'like', "%{$kw}%")
                    ->orWhereHas('pegawai', fn ($pq) => $pq->where('nama', 'like', "%{$kw}%")));
            }
        } else {
            $query->whereIn('id', $userIds);
        }

        $roles = $validated['roles'];
        $mode = $validated['mode'];
        $affected = 0;

        DB::transaction(function () use ($query, $roles, $mode, &$affected) {
            $query->chunkById(100, function ($users) use ($roles, $mode, &$affected) {
                foreach ($users as $targetUser) {
                    if ($mode === 'replace') {
                        $targetUser->syncRoles($roles);
                    } elseif ($mode === 'remove') {
                        foreach ($roles as $roleName) {
                            $targetUser->removeRole($roleName);
                        }
                    } else {
                        $targetUser->assignRole($roles);
                    }
                    $affected++;
                }
            });
        });

        $modeLabel = match ($mode) {
            'replace' => 'diganti',
            'remove' => 'dicabut',
            default => 'ditambahkan',
        };

        return response()->json([
            'status' => 'success',
            'message' => "Role berhasil {$modeLabel} pada {$affected} pengguna.",
            'data' => ['affected' => $affected],
        ]);
    }
}
