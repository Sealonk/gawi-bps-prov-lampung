<?php

namespace App\Http\Controllers\Pengaturan;

use App\Http\Controllers\Controller;
use App\Models\AppSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class AplikasiController extends Controller
{
    /**
     * Display the application settings.
     */
    public function index()
    {
        $setting = AppSetting::first();

        if (! $setting) {
            // Return default structure if no settings exist
            return response()->json([
                'status' => 'success',
                'data' => [
                    'app_name' => 'GAWI',
                    'app_long_name' => 'Gerakan Administrasi Wujudkan Integrasi',
                    'deskripsi' => 'Platform terintegrasi untuk digitalisasi layanan administrasi di lingkungan BPS Seluruh Provinsi Lampung',
                    'version' => '1.0.0',
                    'github_link' => 'https://github.com/bps1800/gawi-app',
                ],
            ]);
        }

        return response()->json([
            'status' => 'success',
            'data' => $setting,
        ]);
    }

    /**
     * Update the application settings.
     */
    public function update(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'app_name' => 'required|string|max:50',
            'app_long_name' => 'required|string|max:255',
            'deskripsi' => 'nullable|string',
            'owner_satker_kode' => 'nullable|exists:satuan_kerjas,kode',
            'instansi_name' => 'nullable|string|max:255',
            'email_official' => 'nullable|email|max:100',
            'telepon' => 'nullable|string|max:50',
            'whatsapp' => 'nullable|string|max:50',
            'alamat' => 'nullable|string',
            'version' => 'nullable|string|max:10',
            'github_link' => 'nullable|url',
            'website_url' => 'nullable|url',
            'logo_url' => 'nullable|string|max:255',
            'favicon_url' => 'nullable|string|max:255',
            'logo' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:500',
            'favicon' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        $setting = AppSetting::first();

        if (! $setting) {
            $setting = new AppSetting;
        }

        $setting->fill($request->except(['logo', 'favicon']));

        $uploader = app(\App\Services\UploaderStorageService::class);
        $satkerKode = $setting->owner_satker_kode ?: ($request->user()?->satuan_kerja_kode ?? '0000');
        $tahun = date('Y');

        if ($request->hasFile('logo')) {
            $this->deleteOldAsset($setting->logo_url, $uploader);
            $file = $request->file('logo');
            $ext = $file->getClientOriginalExtension() ?: 'png';
            $path = $uploader->upload($file, 'pengaturan/aplikasi', $satkerKode, $tahun, 'logo-'.time().'.'.$ext);
            $setting->logo_url = $uploader->fileUrl($path);
        }

        if ($request->hasFile('favicon')) {
            $this->deleteOldAsset($setting->favicon_url, $uploader);
            $file = $request->file('favicon');
            $ext = $file->getClientOriginalExtension() ?: 'png';
            $path = $uploader->upload($file, 'pengaturan/aplikasi', $satkerKode, $tahun, 'favicon-'.time().'.'.$ext);
            $setting->favicon_url = $uploader->fileUrl($path);
        }

        $setting->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Settings updated successfully',
            'data' => $setting,
        ]);
    }

    /**
     * Menghapus berkas logo/favicon lama sebelum menggantinya dengan berkas baru.
     */
    private function deleteOldAsset(?string $existingUrl, \App\Services\UploaderStorageService $uploader): void
    {
        if (! $existingUrl) {
            return;
        }

        $query = parse_url($existingUrl, PHP_URL_QUERY);
        if (is_string($query)) {
            parse_str($query, $params);
            if (! empty($params['path']) && is_string($params['path'])) {
                $uploader->delete($params['path']);

                return;
            }
        }

        if (! str_starts_with($existingUrl, 'http://') && ! str_starts_with($existingUrl, 'https://')) {
            $uploader->delete(ltrim($existingUrl, '/'));
        }
    }
}
