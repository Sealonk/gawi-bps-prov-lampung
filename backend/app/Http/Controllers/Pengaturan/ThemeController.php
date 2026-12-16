<?php

namespace App\Http\Controllers\Pengaturan;

use App\Http\Controllers\Controller;
use App\Models\Config;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ThemeController extends Controller
{
    public const DEFAULT_THEME = [
        'color_theme' => 'orange',
        'mode' => 'light',
        'sidebar_style' => 'slate',
    ];

    /**
     * Get the active global theme configuration.
     * Accessible publicly so all users/pages receive the active theme.
     */
    public function index()
    {
        $theme = Config::getValue('APP_THEME');

        if (!is_array($theme)) {
            $theme = self::DEFAULT_THEME;
        } else {
            $theme = array_merge(self::DEFAULT_THEME, $theme);
        }

        return response()->json([
            'status' => 'success',
            'data' => $theme,
        ]);
    }

    private function isSuperadmin($user): bool
    {
        if (! $user) {
            return false;
        }

        $roles = $user->roles->pluck('name')->toArray();

        return collect($roles)->contains(function ($r) {
            return str_ends_with($r, '-superadmin') || $r === '*superadmin';
        });
    }

    /**
     * Update the active global theme configuration.
     * Authenticated endpoint for admins/authorized users.
     */
    public function update(Request $request)
    {
        if (! $this->isSuperadmin($request->user())) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya pengguna dengan peran superadmin yang memiliki akses untuk mengubah tema global aplikasi.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'color_theme' => 'nullable|string|in:orange,blue,emerald,indigo,violet,teal,rose,cyan',
            'mode' => 'nullable|string|in:light,dark,system',
            'sidebar_style' => 'nullable|string|in:slate,midnight,zinc',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $current = Config::getValue('APP_THEME');
        if (!is_array($current)) {
            $current = self::DEFAULT_THEME;
        }

        $incoming = array_filter([
            'color_theme' => $request->input('color_theme'),
            'mode' => $request->input('mode'),
            'sidebar_style' => $request->input('sidebar_style'),
        ], fn($v) => !is_null($v) && $v !== '');

        $merged = array_merge($current, $incoming);

        $config = Config::updateOrCreate(
            [
                'satuan_kerja_kode' => null,
                'key' => 'APP_THEME',
            ],
            [
                'value' => $merged,
                'description' => 'Konfigurasi tema bawaan aplikasi global untuk semua pengguna (color_theme, mode, sidebar_style)',
            ]
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Tema global aplikasi berhasil diperbarui untuk semua pengguna',
            'data' => $config->value,
        ]);
    }

    /**
     * Reset the global theme to default settings.
     */
    public function reset(Request $request)
    {
        if (! $this->isSuperadmin($request->user())) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya pengguna dengan peran superadmin yang memiliki akses untuk mereset tema global aplikasi.',
            ], 403);
        }

        $config = Config::updateOrCreate(
            [
                'satuan_kerja_kode' => null,
                'key' => 'APP_THEME',
            ],
            [
                'value' => self::DEFAULT_THEME,
                'description' => 'Konfigurasi tema bawaan aplikasi global untuk semua pengguna (color_theme, mode, sidebar_style)',
            ]
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Pengaturan tema global berhasil dikembalikan ke default',
            'data' => $config->value,
        ]);
    }
}
