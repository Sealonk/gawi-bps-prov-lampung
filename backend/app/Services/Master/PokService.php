<?php

namespace App\Services\Master;

use App\Exports\PokExport;
use App\Imports\PokImport;
use App\Models\Pok;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Facades\Excel;

/**
 * Service: PokService
 * 
 * Mengelola seluruh operasi bisnis & database POK (Petunjuk Operasional Kegiatan):
 * - Paginasi list & lookup POK per satker/tahun
 * - Operasi CRUD data anggaran
 * - Transaksi impor & ekspor Excel POK
 */
class PokService
{
    /**
     * Ambil list POK berpaginasi
     */
    public function getPaginatedList(array $params): LengthAwarePaginator
    {
        $query = Pok::with('satuanKerja');

        if (! empty($params['search'])) {
            $search = $params['search'];
            $query->where(function ($q) use ($search) {
                $q->where('nama_kegiatan', 'like', "%{$search}%")
                    ->orWhere('kode_kegiatan', 'like', "%{$search}%")
                    ->orWhere('nama_program', 'like', "%{$search}%")
                    ->orWhere('nama_output', 'like', "%{$search}%")
                    ->orWhere('nama_komponen', 'like', "%{$search}%")
                    ->orWhere('full_code', 'like', "%{$search}%");
            });
        }

        if (! empty($params['satuan_kerja_kode'])) {
            $query->where('satuan_kerja_kode', $params['satuan_kerja_kode']);
        }
        if (! empty($params['tahun_anggaran'])) {
            $query->where('tahun_anggaran', $params['tahun_anggaran']);
        }
        if (! empty($params['kode_program'])) {
            $query->where('kode_program', $params['kode_program']);
        }
        if (! empty($params['kode_kegiatan'])) {
            $query->where('kode_kegiatan', $params['kode_kegiatan']);
        }
        if (! empty($params['kode_output'])) {
            $query->where('kode_output', $params['kode_output']);
        }
        if (! empty($params['kode_sub_output'])) {
            $query->where('kode_sub_output', $params['kode_sub_output']);
        }
        if (! empty($params['kode_komponen'])) {
            $query->where('kode_komponen', $params['kode_komponen']);
        }

        $query->orderBy('tahun_anggaran')->orderBy('satuan_kerja_kode');
        $perPage = (int) ($params['per_page'] ?? $params['limit'] ?? 10);
        return $query->paginate($perPage);
    }

    /**
     * Lookup POK untuk dropdown
     */
    public function lookup(array $params)
    {
        $query = Pok::with('satuanKerja');
        if (! empty($params['satuan_kerja_kode'])) {
            $query->where('satuan_kerja_kode', $params['satuan_kerja_kode']);
        }
        if (! empty($params['tahun_anggaran'])) {
            $query->where('tahun_anggaran', $params['tahun_anggaran']);
        }
        if (! empty($params['search'])) {
            $s = $params['search'];
            $query->where(function ($q) use ($s) {
                $q->where('nama_program', 'like', "%{$s}%")
                    ->orWhere('nama_kegiatan', 'like', "%{$s}%")
                    ->orWhere('nama_komponen', 'like', "%{$s}%")
                    ->orWhere('full_code', 'like', "%{$s}%");
            });
        }
        $query->orderBy('tahun_anggaran')->orderBy('satuan_kerja_kode');
        if (! empty($params['per_page'])) {
            return $query->paginate((int) $params['per_page']);
        }
        return $query->get();
    }

    /**
     * Temukan POK berdasarkan ID
     */
    public function find(string $id): ?Pok
    {
        return Pok::with('satuanKerja')->find($id);
    }

    /**
     * Tambah POK baru
     */
    public function create(array $data): Pok
    {
        return Pok::create($data);
    }

    /**
     * Update POK
     */
    public function update(Pok $pok, array $data): Pok
    {
        $pok->update($data);
        return $pok;
    }

    /**
     * Hapus POK
     */
    public function delete(Pok $pok): bool
    {
        return (bool) $pok->delete();
    }

    /**
     * Impor POK dari Excel
     */
    public function import($file): array
    {
        DB::beginTransaction();
        try {
            $import = new PokImport;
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
     * Ekspor POK ke Excel
     */
    public function export($columns, $request)
    {
        $defaultColumns = [
            'tahun_anggaran', 'satuan_kerja', 'kode_program', 'nama_program',
            'kode_kegiatan', 'nama_kegiatan', 'kode_output', 'nama_output',
            'kode_komponen', 'nama_komponen', 'full_code',
        ];

        if ($columns) {
            $decodedColumns = is_array($columns) ? $columns : json_decode($columns, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decodedColumns)) {
                $allowedColumns = [
                    'tahun_anggaran', 'satuan_kerja', 'kode_program', 'nama_program',
                    'kode_kegiatan', 'nama_kegiatan', 'kode_output', 'nama_output',
                    'kode_sub_output', 'nama_sub_output', 'kode_komponen', 'nama_komponen',
                    'kode_sub_komponen', 'nama_sub_komponen', 'kode_akun', 'nama_akun',
                    'detil', 'full_code',
                ];
                $selectedColumns = array_intersect($decodedColumns, $allowedColumns);
                if (! empty($selectedColumns)) {
                    $defaultColumns = array_values($selectedColumns);
                }
            }
        }

        return Excel::download(new PokExport($defaultColumns, $request), 'pok_'.date('Y-m-d_H-i-s').'.xlsx');
    }
}
