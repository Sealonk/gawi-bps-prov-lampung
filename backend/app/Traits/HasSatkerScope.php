<?php

namespace App\Traits;

use App\Support\RoleGroups;
use Illuminate\Http\Request;

trait HasSatkerScope
{
    /**
     * Resolusi cakupan hak akses Satuan Kerja pengguna.
     * Superadmin & BPS Provinsi (1800) dapat memantau seluruh Satker.
     * Operator Kab/Kota terkunci otomatis ke Satker masing-masing.
     */
    protected function resolveSatkerScope(Request $request): array
    {
        $user = $request->user();
        $isSuperadmin = RoleGroups::hasGroup($user, 'superadmin');
        $userSatker = $user?->pegawai?->satuan_kerja_kode ?? $user?->satuan_kerja_kode;
        $isProvinsi = $isSuperadmin || $userSatker === '1800' || empty($userSatker);

        $canFilter = $isSuperadmin || $isProvinsi;
        $effectiveSatker = $canFilter
            ? ($request->filled('satuan_kerja_kode') ? $request->input('satuan_kerja_kode') : null)
            : $userSatker;

        return [
            'is_superadmin'    => $isSuperadmin,
            'user_satker'      => $userSatker,
            'is_provinsi'      => $isProvinsi,
            'can_filter'       => $canFilter,
            'effective_satker' => $effectiveSatker,
        ];
    }
}