<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Pegawai;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator; // Pastikan model Pegawai di-import

class ProfilController extends Controller
{
    /**
     * Display the authenticated user's profile.
     */
    public function index(Request $request)
    {
        // Mengembalikan data user yang sedang login beserta role & permission
        return response()->json([
            'user' => $request->user()->load('roles', 'permissions', 'pegawai'),
        ]);
    }

    /**
     * Update the authenticated user's profile.
     */
    public function update(Request $request)
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'nomor_hp' => 'nullable|string|max:20',
            'email_personal' => 'nullable|email|max:255',
            'pegawai.nomor_hp' => 'nullable|string|max:20',
            'pegawai.email_personal' => 'nullable|email|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        // Cek apakah user terhubung dengan data Pegawai via email
        $pegawai = $user->pegawai;

        if (! $pegawai) {
            $pegawai = Pegawai::where('email_bps', $user->email)->first();
        }

        if (! $pegawai) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akun ini tidak terhubung dengan data Pegawai manapun (berdasarkan Email).',
            ], 404);
        }

        $nomorHp = $request->input('nomor_hp');
        $emailPersonal = $request->input('email_personal');

        if ($nomorHp === null && $request->has('pegawai')) {
            $nomorHp = data_get($request->input('pegawai'), 'nomor_hp');
        }

        if ($emailPersonal === null && $request->has('pegawai')) {
            $emailPersonal = data_get($request->input('pegawai'), 'email_personal');
        }

        if ($nomorHp !== null) {
            $pegawai->nomor_hp = $nomorHp;
        }

        if ($emailPersonal !== null) {
            $pegawai->email_personal = $emailPersonal;
        }

        $pegawai->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Profil berhasil diperbarui',
            // Reload user untuk memastikan data pegawai terbaru termuat
            'user' => $user->fresh()->load('roles', 'permissions', 'pegawai'),
        ]);
    }
}
