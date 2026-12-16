<?php

namespace App\Services\Master;

use App\Models\Config;
use Illuminate\Http\Request;

/**
 * Service untuk mengelola logika bisnis Master Konfigurasi Aplikasi.
 */
class ConfigService
{
    /**
     * Mengambil daftar konfigurasi dengan filter dan paginasi.
     */
    public function getList(Request $request)
    {
        $query = Config::with('satuanKerja');

        if ($request->filled('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->filled('key')) {
            $query->whereRaw('UPPER(`key`) = ?', [strtoupper($request->key)]);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('key', 'like', "%{$search}%")
                    ->orWhereHas('satuanKerja', function ($sq) use ($search) {
                        $sq->where('nama', 'like', "%{$search}%");
                    });
            });
        }

        $perPage = $request->query('per_page', 15);

        return $query->latest()->paginate($perPage);
    }

    /**
     * Decode nilai JSON/string.
     */
    public function parseValue($value)
    {
        if (is_string($value)) {
            $decoded = json_decode($value, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                return $decoded;
            }
        }

        return $value;
    }

    /**
     * Simpan atau perbarui konfigurasi.
     */
    public function saveConfig(array $data): Config
    {
        $satuanKerjaKode = $data['satuan_kerja_kode'] ?? null;
        $key = strtoupper((string) $data['key']);
        $value = $this->parseValue($data['value']);
        $description = $data['description'] ?? null;

        $config = Config::where('satuan_kerja_kode', $satuanKerjaKode)
            ->whereRaw('UPPER(`key`) = ?', [$key])
            ->first();

        if ($config) {
            $config->update([
                'value' => $value,
                'description' => $description,
            ]);
        } else {
            $config = Config::create([
                'satuan_kerja_kode' => $satuanKerjaKode,
                'key' => $key,
                'value' => $value,
                'description' => $description,
            ]);
        }

        return $config;
    }

    /**
     * Menemukan konfigurasi berdasarkan ID.
     */
    public function findById(int $id): ?Config
    {
        return Config::with('satuanKerja')->find($id);
    }

    /**
     * Memperbarui konfigurasi berdasarkan ID.
     */
    public function updateById(Config $config, array $data): Config
    {
        $satuanKerjaKode = array_key_exists('satuan_kerja_kode', $data) ? $data['satuan_kerja_kode'] : $config->satuan_kerja_kode;
        $key = isset($data['key']) ? strtoupper((string) $data['key']) : $config->key;
        $value = isset($data['value']) ? $this->parseValue($data['value']) : $config->value;
        $description = array_key_exists('description', $data) ? $data['description'] : $config->description;

        $config->update([
            'satuan_kerja_kode' => $satuanKerjaKode,
            'key' => $key,
            'value' => $value,
            'description' => $description,
        ]);

        return $config;
    }

    /**
     * Menghapus konfigurasi.
     */
    public function delete(Config $config): bool
    {
        return $config->delete();
    }
}
