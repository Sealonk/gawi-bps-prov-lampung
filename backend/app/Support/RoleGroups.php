<?php

namespace App\Support;

use Illuminate\Support\Str;

/**
 * Helper terpusat untuk memeriksa keanggotaan role pengguna terhadap grup role
 * yang didefinisikan di `config/roles.php`.
 */
class RoleGroups
{
    /**
     * Mengambil daftar pola role untuk sebuah nama grup dari config/roles.php.
     *
     * @return array<int, string>
     */
    public static function roles(string $group): array
    {
        return config("roles.groups.{$group}", []);
    }

    /**
     * Memeriksa apakah pengguna termasuk dalam grup role tertentu.
     */
    public static function hasGroup($user, string $group): bool
    {
        return self::matchesAny($user, self::roles($group));
    }

    /**
     * Memeriksa apakah pengguna memiliki minimal satu role yang cocok dengan daftar pola.
     * Mendukung exact match, suffix wildcard (*admin, *-admin), dan prefix wildcard (informasi-*).
     *
     * @param  array<int, string>  $patterns
     */
    public static function matchesAny($user, array $patterns): bool
    {
        if (! $user || ! method_exists($user, 'getRoleNames') || empty($patterns)) {
            return false;
        }

        $userRoles = $user->getRoleNames()->map(fn ($r) => (string) $r)->all();
        if (empty($userRoles)) {
            return false;
        }

        foreach ($patterns as $pattern) {
            foreach ($userRoles as $role) {
                if (self::matchPattern($role, $pattern)) {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * Mencocokkan satu nama role terhadap satu pola (exact, prefix*, atau *suffix).
     */
    private static function matchPattern(string $role, string $pattern): bool
    {
        $roleLower = mb_strtolower(trim($role));
        $patternLower = mb_strtolower(trim($pattern));

        if ($roleLower === $patternLower) {
            return true;
        }

        if (Str::startsWith($patternLower, '*')) {
            return Str::endsWith($roleLower, Str::substr($patternLower, 1));
        }

        if (Str::endsWith($patternLower, '*')) {
            return Str::startsWith($roleLower, Str::substr($patternLower, 0, -1));
        }

        return false;
    }
}
