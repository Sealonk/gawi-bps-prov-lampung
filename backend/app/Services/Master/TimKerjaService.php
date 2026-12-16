<?php

namespace App\Services\Master;

use App\Exports\TimKerjaExport;
use App\Imports\TimKerjaImport;
use App\Models\TimKerja;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;

/**
 * Service: TimKerjaService
 * 
 * Mengelola seluruh operasi bisnis & database Tim Kerja BPS:
 * - Query list data berpaginasi & lookup hirarki
 * - Operasi CRUD dengan UUID slug
 * - Transaksi impor & ekspor Excel
 */
class TimKerjaService
{
    /**
     * Ambil data Tim Kerja berpaginasi
     */
    public function getPaginatedList(array $params): LengthAwarePaginator
    {
        $query = TimKerja::with(['satuanKerja', 'ketuaPegawai']);

        if (! empty($params['search'])) {
            $search = $params['search'];
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('kode', 'like', "%{$search}%")
                    ->orWhere('akronim', 'like', "%{$search}%");
            });
        }

        if (! empty($params['satuan_kerja_kode'])) {
            $query->where('satuan_kerja_kode', $params['satuan_kerja_kode']);
        }

        if (! empty($params['tahun'])) {
            $query->where('tahun', $params['tahun']);
        }

        if (isset($params['status'])) {
            $query->where('status', $params['status']);
        }

        $perPage = (int) ($params['per_page'] ?? $params['limit'] ?? 10);
        return $query
            ->orderBy('tahun', 'asc')
            ->orderByRaw('satuan_kerja_kode IS NULL asc')
            ->orderBy('satuan_kerja_kode', 'asc')
            ->orderBy('kode', 'asc')
            ->paginate($perPage);
    }

    /**
     * Lookup ringan untuk dropdown
     */
    public function lookup(array $params)
    {
        $query = TimKerja::with(['satuanKerja', 'ketuaPegawai']);
        if (! empty($params['satuan_kerja_kode'])) {
            $query->where('satuan_kerja_kode', $params['satuan_kerja_kode']);
        }
        if (! empty($params['tahun'])) {
            $query->where('tahun', $params['tahun']);
        }
        if (! empty($params['active_only'])) {
            $query->where('status', true);
        }
        if (! empty($params['search'])) {
            $s = $params['search'];
            $query->where(function ($q) use ($s) {
                $q->where('nama', 'like', "%{$s}%")
                    ->orWhere('kode', 'like', "%{$s}%");
            });
        }

        $query->orderByRaw("CAST(SUBSTRING_INDEX(kode, '-', 1) AS UNSIGNED) asc")
            ->orderByRaw("CAST(SUBSTRING_INDEX(kode, '-', -1) AS UNSIGNED) asc");

        if (! empty($params['per_page'])) {
            return $query->paginate((int) $params['per_page']);
        }
        return $query->get();
    }

    /**
     * Temukan Tim Kerja berdasarkan ID atau Slug
     */
    public function find(string $idOrSlug): ?TimKerja
    {
        return TimKerja::with(['satuanKerja', 'ketuaPegawai'])
            ->where('slug', $idOrSlug)
            ->orWhere('id', $idOrSlug)
            ->first();
    }

    /**
     * Tambah data Tim Kerja baru
     */
    public function create(array $data): TimKerja
    {
        DB::beginTransaction();
        try {
            $timKerja = TimKerja::create([
                'tahun' => $data['tahun'],
                'satuan_kerja_kode' => $data['satuan_kerja_kode'],
                'kode' => $data['kode'],
                'ketua_nip_baru' => $data['ketua_nip_baru'] ?? null,
                'slug' => (string) Str::uuid(),
                'nama' => $data['nama'],
                'akronim' => $data['akronim'] ?? null,
                'status' => isset($data['status']) ? (bool) $data['status'] : true,
            ]);

            DB::commit();
            return $timKerja;
        } catch (\Exception $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Perbarui data Tim Kerja
     */
    public function update(TimKerja $timKerja, array $data): TimKerja
    {
        DB::beginTransaction();
        try {
            $timKerja->update([
                'tahun' => $data['tahun'] ?? $timKerja->tahun,
                'satuan_kerja_kode' => $data['satuan_kerja_kode'] ?? $timKerja->satuan_kerja_kode,
                'ketua_nip_baru' => array_key_exists('ketua_nip_baru', $data) ? $data['ketua_nip_baru'] : $timKerja->ketua_nip_baru,
                'nama' => $data['nama'] ?? $timKerja->nama,
                'akronim' => array_key_exists('akronim', $data) ? $data['akronim'] : $timKerja->akronim,
                'status' => array_key_exists('status', $data) ? (bool) $data['status'] : $timKerja->status,
            ]);

            DB::commit();
            return $timKerja;
        } catch (\Exception $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Hapus Tim Kerja
     */
    public function delete(TimKerja $timKerja): bool
    {
        return (bool) $timKerja->delete();
    }

    /**
     * Import Excel
     */
    public function import($file): array
    {
        DB::beginTransaction();
        try {
            $import = new TimKerjaImport;
            Excel::import($import, $file);

            if (count($import->errors) > 0) {
                DB::rollBack();
                return [
                    'success' => false,
                    'errors' => $import->errors,
                ];
            }

            DB::commit();
            return [
                'success' => true,
                'count' => $import->importedCount,
            ];
        } catch (\Exception $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Export Excel
     */
    public function export($columns, $request)
    {
        $defaultColumns = ['tahun', 'satuan_kerja', 'kode', 'nama', 'akronim', 'ketua_tim', 'status'];

        if ($columns) {
            $decodedColumns = is_array($columns) ? $columns : json_decode($columns, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decodedColumns)) {
                $allowedColumns = ['tahun', 'satuan_kerja', 'kode', 'nama', 'akronim', 'ketua_tim', 'status'];
                $selectedColumns = array_intersect($decodedColumns, $allowedColumns);
                if (! empty($selectedColumns)) {
                    $defaultColumns = array_values($selectedColumns);
                }
            }
        }

        return Excel::download(new TimKerjaExport($defaultColumns, $request), 'tim_kerja_'.date('Y-m-d_H-i-s').'.xlsx');
    }
}
