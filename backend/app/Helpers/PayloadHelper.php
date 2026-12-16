<?php

namespace App\Helpers;

use Illuminate\Http\Request;

class PayloadHelper
{
    public static function decode(Request $request): array
    {
        $key = $request->input('k');
        $version = $request->input('v');
        $encoded = $request->input('d');

        // Jika tidak ada data terenkripsi, biarkan data asli lewat (untuk support request biasa)
        if ($key === null && $version === null && $encoded === null) {
            return $request->all();
        }

        // Cek key dari config agar lebih stabil
        $appDataKey = config('app.data_key');

        if ($key !== $appDataKey) {
            abort(401, 'Invalid payload key');
        }

        $version = $version ?: 1;

        if ($version !== 1) {
            abort(400, 'Unsupported payload version');
        }

        if ($encoded === null || $encoded === '') {
            abort(400, 'Payload data is missing');
        }

        $json = base64_decode($encoded, true);

        if ($json === false) {
            abort(400, 'Payload data is not valid base64');
        }

        $data = json_decode($json, true);

        if (json_last_error() !== JSON_ERROR_NONE || ! is_array($data)) {
            abort(400, 'Payload data is not valid JSON');
        }

        return $data;
    }
}
