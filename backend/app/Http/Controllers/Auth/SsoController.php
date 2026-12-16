<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Pegawai;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SsoController extends Controller
{
    /**
     * Inisiasi alur login SSO BPS (Redirect ke Keycloak Login Page).
     */
    public function redirect(Request $request)
    {
        $clientId = $this->getClientId();

        if (empty($clientId)) {
            return $this->handleError(
                $request,
                'Konfigurasi SSO BPS (CLIENT_ID) belum diatur pada berkas .env backend.',
                500
            );
        }

        // State acak kriptografis per permintaan login, disimpan di sesi dan cache
        $state = bin2hex(random_bytes(16));
        session(['oauth2state' => $state]);

        // Simpan juga di cache selama 15 menit sebagai cadangan jika session cookie terpartisi
        try {
            cache()->put("sso_state_{$state}", true, now()->addMinutes(15));
        } catch (\Throwable $e) {
            // Abaikan jika cache store sedang tidak tersedia
        }

        $authEndpoint = $this->getAuthEndpoint();
        $redirectUri  = $this->getRedirectUri();
        $scope        = config('services.ssobps.scope', 'openid profile email');

        $query = http_build_query([
            'response_type' => 'code',
            'client_id'     => $clientId,
            'redirect_uri'  => $redirectUri,
            'scope'         => $scope,
            'state'         => $state,
        ]);

        return redirect("{$authEndpoint}?{$query}");
    }

    /**
     * Callback handler: Menukarkan authorization code dengan access token & mengambil data userinfo.
     */
    public function callback(Request $request)
    {
        $state = (string) ($request->query('state') ?? $request->input('state', ''));
        $expectedState = session('oauth2state');
        session()->forget('oauth2state');

        $isValidState = false;
        if ($state !== '') {
            if ($expectedState && hash_equals($expectedState, $state)) {
                $isValidState = true;
            } else {
                try {
                    if (cache()->pull("sso_state_{$state}")) {
                        $isValidState = true;
                    }
                } catch (\Throwable $e) {
                    // Abaikan kesalahan cache
                }
            }
        }

        // Validasi state untuk mencegah serangan Login CSRF
        if (! $isValidState) {
            Log::warning('SSO BPS state mismatch atau expired', [
                'received_state' => $state,
                'has_session_state' => ! empty($expectedState),
            ]);

            return $this->handleError(
                $request,
                'State login tidak valid atau sesi login telah kedaluwarsa. Silakan ulangi login.'
            );
        }

        $code = (string) ($request->query('code') ?? $request->input('code', ''));
        if ($code === '') {
            $errorDesc = $request->query('error_description') ?? $request->input('error_description');
            $errorMessage = $errorDesc ?: 'Authorization code tidak ditemukan dari SSO BPS.';

            return $this->handleError($request, $errorMessage);
        }

        $clientId     = $this->getClientId();
        $clientSecret = $this->getClientSecret();
        $redirectUri  = $this->getRedirectUri();

        // 1. Tukarkan authorization code dengan Access Token & ID Token
        try {
            $tokenResponse = Http::asForm()
                ->withoutVerifying(! app()->isProduction())
                ->timeout(20)
                ->post($this->getTokenEndpoint(), [
                    'grant_type'    => 'authorization_code',
                    'client_id'     => $clientId,
                    'client_secret' => $clientSecret,
                    'code'          => $code,
                    'redirect_uri'  => $redirectUri,
                ]);

            if (! $tokenResponse->successful()) {
                Log::error('SSO BPS Token exchange failed', [
                    'status' => $tokenResponse->status(),
                    'body'   => $tokenResponse->body(),
                ]);

                $errBody = $tokenResponse->json();
                $errDetail = $errBody['error_description'] ?? $errBody['error'] ?? 'Gagal menukarkan token autentikasi';

                return $this->handleError($request, "Gagal mendapatkan token SSO: {$errDetail}");
            }

            $tokenData = $tokenResponse->json();
            $accessToken = $tokenData['access_token'] ?? null;
            $idToken = $tokenData['id_token'] ?? null;

            if (! $accessToken) {
                return $this->handleError($request, 'Access token kosong dalam respons SSO BPS.');
            }

            // Simpan id_token di session untuk keperluan logout OIDC jika diperlukan
            if ($idToken) {
                session(['sso_id_token' => $idToken]);
            }

            // 2. Ambil data profil pengguna via UserInfo endpoint
            $userinfoResponse = Http::withToken($accessToken)
                ->withoutVerifying(! app()->isProduction())
                ->timeout(20)
                ->get($this->getUserinfoEndpoint());

            if (! $userinfoResponse->successful()) {
                Log::error('SSO BPS UserInfo fetch failed', [
                    'status' => $userinfoResponse->status(),
                    'body'   => $userinfoResponse->body(),
                ]);

                return $this->handleError($request, 'Gagal mengambil data profil pengguna dari SSO BPS.');
            }

            $ssoUser = $userinfoResponse->json();

            // 3. Pencocokan akun pengguna di database GAWI
            $user = $this->resolveGawiUser($ssoUser);

            if (! $user) {
                $identifier = $ssoUser['email'] ?? ($ssoUser['preferred_username'] ?? 'Pengguna');
                Log::warning('Percobaan login SSO berhasil di Keycloak namun pengguna tidak terdaftar di GAWI', [
                    'sso_user' => $ssoUser,
                ]);

                return $this->handleError(
                    $request,
                    "Akun SSO BPS Anda ({$identifier}) belum terdaftar pada aplikasi GAWI. Silakan hubungi Administrator untuk pendaftaran akun.",
                    403
                );
            }

            if (isset($user->status) && ! $user->status) {
                return $this->handleError(
                    $request,
                    'Akun Anda saat ini dinonaktifkan. Silakan hubungi Administrator.',
                    403
                );
            }

            // 4. Autentikasi dan terbitkan Sanctum Personal Access Token
            Auth::login($user);
            $tokenPlain = $user->createToken('auth_token')->plainTextToken;

            // 5. Kembalikan respons sesuai format pemohon
            return $this->handleSuccessResponse($request, $tokenPlain, $user, $ssoUser);

        } catch (\Throwable $e) {
            Log::error('SSO BPS Exception: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
            ]);

            return $this->handleError($request, 'Terjadi kesalahan sistem saat memproses login SSO: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Logout OIDC RP-Initiated ke Keycloak SSO.
     */
    public function logout(Request $request)
    {
        $frontendUrl = rtrim(env('FRONTEND_URL'), '/');
        $postLogoutRedirectUri = $request->query('redirect_uri', "{$frontendUrl}/login");

        $idToken = $request->query('id_token') ?? session('sso_id_token');
        session()->forget('sso_id_token');

        $logoutUrl = $this->getLogoutEndpoint() . '?post_logout_redirect_uri=' . urlencode($postLogoutRedirectUri);
        if ($idToken) {
            $logoutUrl .= '&id_token_hint=' . urlencode($idToken);
        }

        return redirect($logoutUrl);
    }

    /**
     * Resolusi pengguna di database GAWI berdasarkan klaim dari SSO BPS.
     */
    private function resolveGawiUser(array $ssoUser): ?User
    {
        $email = trim((string) ($ssoUser['email'] ?? ''));
        $username = trim((string) ($ssoUser['preferred_username'] ?? ''));
        $nip = trim((string) ($ssoUser['nip'] ?? ($ssoUser['nip_baru'] ?? ($ssoUser['nipbaru'] ?? ''))));

        $user = null;

        // Pencarian 1: Email pengguna
        if ($email !== '') {
            $user = User::whereRaw('LOWER(email) = ?', [strtolower($email)])->first();
        }

        // Pencarian 2: Username
        if (! $user && $username !== '') {
            $user = User::where('username', $username)->first();
        }

        // Pencarian 3: NIP Baru langsung pada tabel users
        if (! $user && $nip !== '') {
            $user = User::where('pegawai_nip_baru', $nip)->first();
        }

        // Pencarian 4: Melalui relasi tabel pegawai berdasarkan email_bps
        if (! $user && $email !== '') {
            $pegawai = Pegawai::whereRaw('LOWER(email_bps) = ?', [strtolower($email)])->first();
            if ($pegawai && ! empty($pegawai->nip_baru)) {
                $user = User::where('pegawai_nip_baru', $pegawai->nip_baru)->first();
            }
        }

        return $user;
    }

    /**
     * Format respons sukses: JSON untuk pemanggilan AJAX/API, atau redirect URL dengan query token untuk browser.
     */
    private function handleSuccessResponse(Request $request, string $tokenPlain, User $user, array $ssoUser)
    {
        $frontendUrl = rtrim(env('FRONTEND_URL'), '/');

        // Jika request datang sebagai permintaan AJAX/JSON dari SPA
        if ($request->wantsJson() || $request->ajax() || ($request->is('api/*') && $request->header('Accept') === 'application/json')) {
            return response()->json([
                'status'       => 'success',
                'message'      => 'Login SSO BPS berhasil',
                'access_token' => $tokenPlain,
                'token'        => $tokenPlain,
                'user'         => $user->load(['roles', 'permissions', 'pegawai']),
                'sso_profile'  => [
                    'name'     => $ssoUser['name'] ?? null,
                    'username' => $ssoUser['preferred_username'] ?? null,
                    'email'    => $ssoUser['email'] ?? null,
                ],
            ]);
        }

        // Default alur peramban: Redirect ke antarmuka frontend dengan token
        return redirect("{$frontendUrl}/auth/sso/callback?token={$tokenPlain}");
    }

    /**
     * Penanganan respons galat: JSON atau redirect kembali ke halaman login frontend.
     */
    private function handleError(Request $request, string $message, int $statusCode = 400)
    {
        $frontendUrl = rtrim(env('FRONTEND_URL'), '/');

        if ($request->wantsJson() || $request->ajax() || ($request->is('api/*') && $request->header('Accept') === 'application/json')) {
            return response()->json([
                'status'  => 'error',
                'message' => $message,
            ], $statusCode);
        }

        return redirect("{$frontendUrl}/login?error=" . urlencode($message));
    }

    // -------------------------------------------------------------------------
    // Helper URL & Konfigurasi Endpoint SSO BPS Keycloak
    // -------------------------------------------------------------------------

    private function getBaseRealmUrl(): string
    {
        $keycloakUrl = rtrim(config('services.ssobps.keycloak_url', 'https://accounts.bps.go.id'), '/');
        $realm = trim(config('services.ssobps.realm', 'pegawai'), '/');

        return "{$keycloakUrl}/realms/{$realm}/protocol/openid-connect";
    }

    private function getAuthEndpoint(): string
    {
        return "{$this->getBaseRealmUrl()}/auth";
    }

    private function getTokenEndpoint(): string
    {
        return "{$this->getBaseRealmUrl()}/token";
    }

    private function getUserinfoEndpoint(): string
    {
        return "{$this->getBaseRealmUrl()}/userinfo";
    }

    private function getLogoutEndpoint(): string
    {
        return "{$this->getBaseRealmUrl()}/logout";
    }

    private function getClientId(): ?string
    {
        return config('services.ssobps.client_id') ?: config('services.ssobps.id');
    }

    private function getClientSecret(): ?string
    {
        return config('services.ssobps.client_secret') ?: config('services.ssobps.secret');
    }

    private function getRedirectUri(): string
    {
        $uri = config('services.ssobps.redirect_uri') ?: config('services.ssobps.uri');

        if (! empty($uri)) {
            return $uri;
        }

        // Fallback dinamis jika tidak ditentukan di .env
        return url('api/auth/sso/callback');
    }
}
