<?php

namespace App\Services\Master;

use App\Exports\SatuanKerjaExport;
use App\Imports\SatuanKerjaImport;
use App\Models\SatuanKerja;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;

/**
 * Service: SatuanKerjaService
 * 
 * Mengelola seluruh operasi bisnis & database Satuan Kerja BPS:
 * - Query list data berpaginasi & lookup ringan
 * - Operasi CRUD dengan UUID slug
 * - Transaksi impor & ekspor Excel
 */
class SatuanKerjaService
{
    /**
     * Ambil data Satuan Kerja berpaginasi
     */
    public function getPaginatedList(array $params): LengthAwarePaginator
    {
        $query = SatuanKerja::with(['kepalaPegawai']);

        if (! empty($params['search'])) {
            $search = $params['search'];
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('kode', 'like', "%{$search}%")
                    ->orWhere('ibukota', 'like', "%{$search}%");
            });
        }

        $perPage = (int) ($params['per_page'] ?? $params['limit'] ?? 10);
        return $query->orderBy('kode', 'asc')->paginate($perPage);
    }

    /**
     * Lookup ringan untuk dropdown
     */
    public function lookup(array $params)
    {
        $query = SatuanKerja::query();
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
        $query->orderBy('kode');
        if (! empty($params['per_page'])) {
            return $query->paginate((int) $params['per_page']);
        }
        return $query->get();
    }

    /**
     * Temukan Satuan Kerja berdasarkan ID, Slug, atau Kode
     */
    public function find(string $idOrCode): ?SatuanKerja
    {
        return SatuanKerja::with(['kepalaPegawai'])
            ->where('id', $idOrCode)
            ->orWhere('slug', $idOrCode)
            ->orWhere('kode', $idOrCode)
            ->first();
    }

    /**
     * Tambah data Satuan Kerja baru
     */
    public function create(array $data): SatuanKerja
    {
        DB::beginTransaction();
        try {
            $satuanKerja = SatuanKerja::create([
                'slug' => (string) Str::uuid(),
                'kode' => $data['kode'],
                'nama' => $data['nama'],
                'ibukota' => $data['ibukota'] ?? null,
                'alamat' => $data['alamat'] ?? null,
                'kode_pos' => $data['kode_pos'] ?? null,
                'telepon' => $data['telepon'] ?? null,
                'email' => $data['email'] ?? null,
                'website' => $data['website'] ?? null,
                'kepala_nip_baru' => $data['kepala_nip_baru'] ?? null,
                'status' => isset($data['status']) ? (bool) $data['status'] : true,
            ]);

            DB::commit();
            return $satuanKerja;
        } catch (\Exception $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Perbarui data Satuan Kerja
     */
    public function update(SatuanKerja $satuanKerja, array $data): SatuanKerja
    {
        DB::beginTransaction();
        try {
            $satuanKerja->update([
                'kode' => $data['kode'] ?? $satuanKerja->kode,
                'nama' => $data['nama'] ?? $satuanKerja->nama,
                'ibukota' => $data['ibukota'] ?? $satuanKerja->ibukota,
                'alamat' => $data['alamat'] ?? $satuanKerja->alamat,
                'kode_pos' => $data['kode_pos'] ?? $satuanKerja->kode_pos,
                'telepon' => $data['telepon'] ?? $satuanKerja->telepon,
                'email' => $data['email'] ?? $satuanKerja->email,
                'website' => $data['website'] ?? $satuanKerja->website,
                'kepala_nip_baru' => array_key_exists('kepala_nip_baru', $data) ? $data['kepala_nip_baru'] : $satuanKerja->kepala_nip_baru,
                'status' => array_key_exists('status', $data) ? (bool) $data['status'] : $satuanKerja->status,
            ]);

            DB::commit();
            return $satuanKerja;
        } catch (\Exception $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Hapus Satuan Kerja
     */
    public function delete(SatuanKerja $satuanKerja): bool
    {
        return (bool) $satuanKerja->delete();
    }

    /**
     * Import Excel
     */
    public function import($file): array
    {
        DB::beginTransaction();
        try {
            $import = new SatuanKerjaImport;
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
        $defaultColumns = ['kode', 'nama', 'ibukota', 'alamat', 'kode_pos', 'telepon', 'email', 'website', 'nama_kepala', 'status'];

        if ($columns) {
            $decodedColumns = is_array($columns) ? $columns : json_decode($columns, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decodedColumns)) {
                $allowedColumns = ['kode', 'nama', 'ibukota', 'alamat', 'kode_pos', 'telepon', 'email', 'website', 'nama_kepala', 'status'];
                $selectedColumns = array_intersect($decodedColumns, $allowedColumns);
                if (! empty($selectedColumns)) {
                    $defaultColumns = array_values($selectedColumns);
                }
            }
        }

        return Excel::download(new SatuanKerjaExport($defaultColumns, $request), 'satuan_kerja_'.date('Y-m-d_H-i-s').'.xlsx');
    }
}
