<?php

namespace App\Services\Master;

use App\Exports\UserExport;
use App\Imports\UserImport;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;

/**
 * Service UserService
 * Menangani logika bisnis akun pengguna, eager loading peran, import & export
 */
class UserService
{
    /**
     * Mendapatkan daftar user dengan filter dan pagination
     */
    public function getPaginatedUsers(Request $request)
    {
        $query = User::with([
            'satuanKerja:kode,nama',
            'pegawai:id,nama,email_bps,satuan_kerja_kode,nip_baru',
            'pegawai.satuanKerja:kode,nama',
            'roles:id,name'
        ]);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        $baseQuery = $query
            ->orderByRaw('satuan_kerja_kode IS NULL asc')
            ->orderBy('satuan_kerja_kode', 'asc')
            ->orderBy('username', 'asc');

        if ($request->has('page') || $request->has('per_page') || $request->has('limit')) {
            $perPage = (int) $request->query('per_page', 10);
            return $baseQuery->paginate($perPage);
        }

        return $baseQuery->get();
    }

    /**
     * Lookup pengguna untuk komponen selector
     */
    public function lookupUsers(Request $request)
    {
        $query = User::with([
            'satuanKerja:kode,nama',
            'pegawai:id,nama,email_bps,nip_baru'
        ]);

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('username', 'like', "%{$s}%")
                    ->orWhere('email', 'like', "%{$s}%");
            });
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        $query->leftJoin('pegawais', 'users.email', '=', 'pegawais.email_bps')
            ->select('users.*')
            ->orderByRaw('pegawais.nip_baru IS NULL asc')
            ->orderBy('pegawais.nip_baru');

        if ($request->filled('per_page')) {
            return $query->paginate((int) $request->per_page);
        }

        return $query->get();
    }

    /**
     * Cari user berdasarkan ID atau Slug
     */
    public function findByIdOrSlug(string $identifier): ?User
    {
        return User::with(['pegawai.satuanKerja', 'roles'])
            ->where('slug', $identifier)
            ->orWhere('id', $identifier)
            ->first();
    }

    /**
     * Buat akun user baru beserta sinkronisasi role
     */
    public function createUser(array $data, ?array $roles = null): User
    {
        return DB::transaction(function () use ($data, $roles) {
            $user = User::create([
                'slug' => Str::uuid(),
                'username' => $data['username'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'satuan_kerja_kode' => $data['satuan_kerja_kode'] ?? null,
                'pegawai_nip_baru' => $data['pegawai_nip_baru'] ?? null,
                'status' => $data['status'] ?? true,
            ]);

            if (!empty($roles)) {
                $user->syncRoles($roles);
            }

            return $user->load('roles');
        });
    }

    /**
     * Perbarui akun user beserta peran
     */
    public function updateUser(User $user, array $data, ?array $roles = null): User
    {
        return DB::transaction(function () use ($user, $data, $roles) {
            $updateData = [
                'username' => $data['username'],
                'email' => $data['email'],
                'satuan_kerja_kode' => $data['satuan_kerja_kode'] ?? null,
                'pegawai_nip_baru' => array_key_exists('pegawai_nip_baru', $data) ? $data['pegawai_nip_baru'] : $user->pegawai_nip_baru,
                'status' => $data['status'] ?? $user->status,
            ];

            if (!empty($data['password'])) {
                $updateData['password'] = Hash::make($data['password']);
            }

            $user->update($updateData);

            if ($roles !== null) {
                $user->syncRoles($roles);
            }

            return $user->load('roles');
        });
    }

    /**
     * Hapus akun pengguna
     */
    public function deleteUser(User $user): bool
    {
        return (bool) $user->delete();
    }

    /**
     * Proses import pengguna dari berkas Excel
     */
    public function importUsers($file): array
    {
        set_time_limit(0);
        ini_set('max_execution_time', '0');
        ini_set('memory_limit', '-1');

        return DB::transaction(function () use ($file) {
            $import = new UserImport;
            Excel::import($import, $file);

            if (count($import->errors) > 0) {
                throw new \Exception('Gagal import data. Terdapat kesalahan pada data: ' . json_encode($import->errors));
            }

            return [
                'imported_count' => $import->importedCount
            ];
        });
    }

    /**
     * Download export Excel pengguna
     */
    public function exportUsers(Request $request)
    {
        $defaultColumns = ['email', 'username', 'nama_pegawai', 'roles', 'status'];
        $columns = $request->input('columns');

        if ($columns) {
            $decodedColumns = is_array($columns) ? $columns : json_decode($columns, true);

            if (json_last_error() === JSON_ERROR_NONE && is_array($decodedColumns)) {
                $allowedColumns = ['email', 'username', 'nama_pegawai', 'pegawai', 'roles', 'status'];
                $selectedColumns = array_intersect($decodedColumns, $allowedColumns);

                if (!empty($selectedColumns)) {
                    $defaultColumns = $selectedColumns;
                }
            }
        }

        return Excel::download(new UserExport($defaultColumns, $request), 'users_' . date('Y-m-d_H-i-s') . '.xlsx');
    }
}
