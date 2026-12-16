<?php

namespace App\Services\Master;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Service pencarian data pegawai BPS secara nasional melalui API Pegawai SSO BPS (Keycloak)
 * menggunakan alur OAuth2 Client Credentials (grant_type=client_credentials).
 */
class BpsKeycloakPegawaiService
{
    private const TOKEN_CACHE_KEY = 'ssobps_pegawai_api_access_token';

    /**
     * Memeriksa apakah kredensial SSO BPS (Keycloak) sudah dikonfigurasi.
     */
    public function isConfigured(): bool
    {
        return ! empty(config('services.ssobps.keycloak_url'))
            && ! empty(config('services.ssobps.api_client_id'))
            && ! empty(config('services.ssobps.api_client_secret'));
    }

    /**
     * Mencari pegawai BPS berdasarkan query (otomatis mendeteksi email, NIP baru 18 digit,
     * NIP lama 9 digit, atau username) atau tipe eksplisit.
     *
     * @return array{results: array<int, array<string, mixed>>, error: ?string}
     */
    public function search(string $query, string $type = 'auto'): array
    {
        $query = trim($query);
        if ($query === '') {
            return ['results' => [], 'error' => 'Kata kunci pencarian tidak boleh kosong.'];
        }

        if (! $this->isConfigured()) {
            return [
                'results' => [],
                'error' => 'Konfigurasi REST API Data Pegawai BPS (SSOBPS_KEYCLOAK_URL, CLIENT_ID, CLIENT_SECRET) belum diatur di server.',
            ];
        }

        $tokenResult = $this->getAccessToken();
        $token = $tokenResult['token'];
        if (! $token) {
            return [
                'results' => [],
                'error' => $tokenResult['error'] ?: 'Gagal mendapatkan access token dari REST API Data Pegawai BPS (Keycloak).',
            ];
        }

        $path = $this->resolveSearchPath($query, $type);
        $url = $this->baseRealmUrl().'api'.$path;

        try {
            $response = Http::withoutVerifying()
                ->timeout(15)
                ->acceptJson()
                ->withToken($token)
                ->get($url);

            if ($response->status() === 401) {
                // Token kedaluwarsa -> bersihkan cache dan coba ulang sekali
                Cache::forget(self::TOKEN_CACHE_KEY);
                $retryToken = $this->getAccessToken();
                if (! $retryToken['token']) {
                    return [
                        'results' => [],
                        'error' => $retryToken['error'] ?: 'Token API Pegawai BPS kedaluwarsa dan gagal diperbarui.',
                    ];
                }
                $response = Http::withoutVerifying()
                    ->timeout(15)
                    ->acceptJson()
                    ->withToken($retryToken['token'])
                    ->get($url);
            }

            if ($response->status() === 404) {
                return ['results' => [], 'error' => null];
            }

            if (! $response->successful()) {
                return [
                    'results' => [],
                    'error' => "API Pegawai BPS mengembalikan status {$response->status()}.",
                ];
            }

            $raw = $response->json();
            if (! is_array($raw) || isset($raw['error'])) {
                return ['results' => [], 'error' => $raw['error_description'] ?? $raw['error'] ?? null];
            }

            // Beberapa endpoint mengembalikan objek tunggal, bukan list
            $items = array_is_list($raw) ? $raw : [$raw];
            $normalized = [];
            foreach ($items as $user) {
                if (is_array($user) && (! empty($user['username']) || ! empty($user['attributes']))) {
                    $normalized[] = $this->normalizeKeycloakUser($user);
                }
            }

            return ['results' => $normalized, 'error' => null];
        } catch (\Throwable $e) {
            Log::warning('BpsKeycloakPegawaiService::search error', ['error' => $e->getMessage()]);

            return ['results' => [], 'error' => 'Gagal terhubung ke API Pegawai BPS: '.$e->getMessage()];
        }
    }

    /**
     * Mengambil dan meng-cache access token OAuth2 Client Credentials dari Keycloak.
     *
     * @return array{token: ?string, error: ?string}
     */
    private function getAccessToken(): array
    {
        $cached = Cache::get(self::TOKEN_CACHE_KEY);
        if (is_string($cached) && $cached !== '') {
            return ['token' => $cached, 'error' => null];
        }

        $tokenUrl = $this->baseRealmUrl().'protocol/openid-connect/token';
        $clientId = (string) config('services.ssobps.api_client_id');
        $clientSecret = (string) config('services.ssobps.api_client_secret');

        try {
            $response = Http::withoutVerifying()
                ->timeout(15)
                ->asForm()
                ->withBasicAuth($clientId, $clientSecret)
                ->post($tokenUrl, ['grant_type' => 'client_credentials']);

            if (! $response->successful()) {
                $errBody = $response->json();
                $detail = is_array($errBody)
                    ? ($errBody['error_description'] ?? $errBody['error'] ?? '')
                    : '';
                $suffix = $detail !== '' ? " ({$detail})" : '';

                Log::warning('Gagal mengambil token client_credentials SSO BPS', [
                    'status' => $response->status(),
                    'detail' => $detail,
                ]);

                return [
                    'token' => null,
                    'error' => "Gagal mendapatkan access token dari API Pegawai BPS — HTTP {$response->status()}{$suffix}. Periksa kredensial Client ID/Secret atau konektivitas ke server Keycloak.",
                ];
            }

            $token = $response->json('access_token');
            $expiresIn = max(60, ((int) $response->json('expires_in', 300)) - 30);

            if (is_string($token) && $token !== '') {
                Cache::put(self::TOKEN_CACHE_KEY, $token, $expiresIn);

                return ['token' => $token, 'error' => null];
            }

            return [
                'token' => null,
                'error' => 'Server token API Pegawai BPS tidak mengembalikan access_token yang valid.',
            ];
        } catch (\Throwable $e) {
            Log::warning('Exception token SSO BPS', ['error' => $e->getMessage()]);

            return [
                'token' => null,
                'error' => 'Tidak dapat terhubung ke server token API Pegawai BPS: '.$e->getMessage(),
            ];
        }
    }

    /**
     * Menentukan endpoint pencarian (/email, /nipbaru, /nip, /unit, atau /username).
     */
    private function resolveSearchPath(string $query, string $type): string
    {
        $encoded = rawurlencode($query);
        if (in_array($type, ['username', 'email', 'nip', 'nipbaru', 'unit'], true)) {
            return "/{$type}/{$encoded}";
        }

        if (str_contains($query, '@')) {
            return "/email/{$encoded}";
        }
        if (preg_match('/^\d{18}$/', $query)) {
            return "/nipbaru/{$encoded}";
        }
        if (preg_match('/^\d{9}$/', $query)) {
            return "/nip/{$encoded}";
        }
        if (preg_match('/^\d{4,5}$/', $query)) {
            return "/unit/{$encoded}";
        }

        return "/username/{$encoded}";
    }

    private function baseRealmUrl(): string
    {
        $base = rtrim((string) config('services.ssobps.keycloak_url', 'https://sso.bps.go.id'), '/');
        $realm = trim((string) config('services.ssobps.realm', 'pegawai'), '/');

        return "{$base}/realms/{$realm}/";
    }

    /**
     * Menormalkan struktur user Keycloak (username + attributes array) ke format standar GAWI.
     */
    private function normalizeKeycloakUser(array $user): array
    {
        $attrs = is_array($user['attributes'] ?? null) ? $user['attributes'] : [];
        $attr = function (array $keys) use ($attrs): string {
            foreach ($keys as $k) {
                if (! isset($attrs[$k])) {
                    continue;
                }
                $val = is_array($attrs[$k]) ? ($attrs[$k][0] ?? '') : $attrs[$k];
                $trimmed = trim((string) $val);
                if ($trimmed !== '') {
                    return $trimmed;
                }
            }

            return '';
        };

        $username = trim((string) ($user['username'] ?? $attr(['attribute-username', 'username'])));
        $fullName = $attr(['attribute-nama', 'nama', 'name'])
            ?: trim(((string) ($user['firstName'] ?? '')).' '.((string) ($user['lastName'] ?? '')))
            ?: $username;
        $nipBaru = $attr(['attribute-nip-baru', 'attribute-nipbaru', 'nip-baru', 'nip_baru']);
        $nipLama = $attr(['attribute-nip-lama', 'attribute-nip', 'nip-lama', 'nip_lama', 'nip']);
        $email = trim((string) ($user['email'] ?? '')) ?: $attr(['attribute-email', 'email']);
        $jabatan = $attr(['attribute-jabatan', 'jabatan']);
        $golongan = $attr(['attribute-golongan', 'golongan']);
        $rawOrgCode = $attr(['attribute-kode-organisasi', 'attribute-kode-satker', 'kode-organisasi', 'kode_satker']);
        $satkerKode = preg_match('/^(\d{4})/', $rawOrgCode, $m) ? $m[1] : ($rawOrgCode ?: '0000');
        $namaSatker = $attr(['attribute-organisasi', 'attribute-kabupaten', 'attribute-provinsi', 'organisasi']);
        $fotoUrl = $attr(['attribute-foto', 'foto', 'picture']);

        return [
            'source' => 'sso_bps',
            'username' => $username,
            'nama' => $fullName,
            'nama_tanpa_gelar' => $fullName,
            'nama_gelar' => $fullName,
            'nip_baru' => $nipBaru,
            'nip_lama' => $nipLama,
            'email_bps' => $email ?: ($username !== '' ? "{$username}@bps.go.id" : ''),
            'satker' => $satkerKode,
            'satuan_kerja_kode' => $satkerKode,
            'nama_satker' => $namaSatker ?: "BPS ({$satkerKode})",
            'jabatan' => $jabatan,
            'jabatan_terkini' => $jabatan,
            'golongan' => $golongan,
            'foto_url' => $fotoUrl ?: null,
        ];
    }
}
