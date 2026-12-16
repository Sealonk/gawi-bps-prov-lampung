<?php

namespace App\Support;

use App\Models\Pegawai;
use Illuminate\Http\JsonResponse;

/**
 * Helper terpusat untuk aturan hak akses Master Data (Pegawai, Mitra, Stakeholder):
 * 1. Superadmin / Admin: akses penuh seluruh data (aktif & tidak aktif, semua satker) dan seluruh aksi CRUD.
 * 2. Operator Keuangan (perjadin-operator-keuangan / general-operator-keuangan): akses tambah, edit, hapus,
 *    import, dan export khusus untuk satuan kerjanya sendiri.
 * 3. Operator lain (perjadin-operator / general-operator): hanya lihat data aktif & detail (read-only).
 */
class MasterDataAccess
{
    public static function isAdmin($user): bool
    {
        return RoleGroups::hasGroup($user, 'admin');
    }

    public static function isOperatorKeuangan($user): bool
    {
        return ! self::isAdmin($user) && RoleGroups::hasGroup($user, 'master_data_operator_keuangan');
    }

    public static function canManage($user): bool
    {
        return self::isAdmin($user) || self::isOperatorKeuangan($user);
    }

    public static function resolveUserSatkerKode($user): ?string
    {
        if (! $user) {
            return null;
        }

        $direct = trim((string) ($user->satuan_kerja_kode ?? ''));
        if ($direct !== '') {
            return $direct;
        }

        if (! empty($user->pegawai_id)) {
            $fromPegawai = Pegawai::whereKey($user->pegawai_id)->value('satuan_kerja_kode');
            if ($fromPegawai) {
                return (string) $fromPegawai;
            }
        }

        return null;
    }

    public static function forbiddenManageResponse(string $entity = 'data ini'): JsonResponse
    {
        return response()->json([
            'status' => 'error',
            'message' => "Anda tidak memiliki hak akses untuk mengelola {$entity}.",
        ], 403);
    }

    public static function forbiddenSatkerResponse(string $entity = 'data'): JsonResponse
    {
        return response()->json([
            'status' => 'error',
            'message' => "Anda hanya dapat mengelola {$entity} pada satuan kerja Anda sendiri.",
        ], 403);
    }
}
