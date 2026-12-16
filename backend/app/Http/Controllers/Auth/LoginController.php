<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class LoginController extends Controller
{
    /**
     * Handle an authentication attempt.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => ['required', 'email'],
            'password' => ['required'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $user = User::where('email', $request->email)->first();

            if (! $user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Akun tidak ditemukan. Silakan periksa kembali email Anda.',
                ], 404);
            }

            if (! Hash::check($request->password, $user->password)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Password yang Anda masukkan salah.',
                ], 401);
            }

            if (isset($user->status) && ! $user->status) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Akun Anda saat ini tidak aktif. Silakan hubungi administrator.',
                ], 403);
            }

            // Hapus token lama jika ada (opsional, untuk single device login)
            // $user->tokens()->delete();

            $token = $user->createToken('auth_token')->plainTextToken;

            return response()->json([
                'status' => 'success',
                'message' => 'Login berhasil',
                'access_token' => $token,
                'token_type' => 'Bearer',
                'user' => $user->load(['roles', 'permissions', 'pegawai']), // Load complete profile info
            ]);

        } catch (\Exception $e) {
            $message = 'Terjadi kesalahan pada server. Silakan coba beberapa saat lagi.';
            if (config('app.debug')) {
                $message .= ' Error: '.$e->getMessage();
            }

            return response()->json([
                'status' => 'error',
                'message' => $message,
            ], 500);
        }
    }
}
