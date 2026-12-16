<?php

namespace App\Services\Master;

use App\Exports\MitraExport;
use App\Imports\MitraImport;
use App\Models\Mitra;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;

/**
 * Service untuk mengelola logika bisnis Master Mitra.
 */
class MitraService
{
    /**
     * Mengambil daftar Mitra dengan filter dan paginasi.
     */
    public function getList(Request $request)
    {
        $query = Mitra::with(['satuanKerja']);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('nik_nip', 'like', "%{$search}%");
            });
        }

        if ($request->filled('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        $perPage = $request->query('per_page', 10);

        return $query
            ->orderByRaw('satuan_kerja_kode IS NULL asc')
            ->orderBy('satuan_kerja_kode', 'asc')
            ->orderByRaw('nik_nip IS NULL asc')
            ->orderBy('nik_nip', 'asc')
            ->paginate($perPage);
    }

    /**
     * Lookup data mitra untuk dropdown/select.
     */
    public function lookup(Request $request)
    {
        $query = Mitra::with(['satuanKerja']);

        if ($request->filled('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('nama', 'like', "%{$s}%")
                    ->orWhere('nik_nip', 'like', "%{$s}%");
            });
        }
        $query->orderBy('nama', 'asc');

        if ($request->filled('per_page')) {
            return $query->paginate((int) $request->per_page);
        }

        return $query->get();
    }

    /**
     * Menyimpan data mitra baru.
     */
    public function create(array $data): Mitra
    {
        return Mitra::create([
            'satuan_kerja_kode' => $data['satuan_kerja_kode'],
            'slug' => Str::uuid(),
            'nama' => $data['nama'],
            'nik_nip' => $data['nik_nip'] ?? null,
            'jabatan' => $data['jabatan'] ?? null,
            'status' => $data['status'] ?? true,
        ]);
    }

    /**
     * Menemukan mitra berdasarkan ID atau slug.
     */
    public function findByIdOrSlug(string $id): ?Mitra
    {
        $item = Mitra::with(['satuanKerja'])->where('slug', $id)->first();
        if (! $item) {
            $item = Mitra::with(['satuanKerja'])->find($id);
        }

        return $item;
    }

    /**
     * Memperbarui data mitra.
     */
    public function update(Mitra $mitra, array $data): Mitra
    {
        $mitra->update([
            'satuan_kerja_kode' => $data['satuan_kerja_kode'],
            'nama' => $data['nama'],
            'nik_nip' => $data['nik_nip'] ?? null,
            'jabatan' => $data['jabatan'] ?? null,
            'status' => $data['status'] ?? $mitra->status,
        ]);

        return $mitra;
    }

    /**
     * Menghapus mitra.
     */
    public function delete(Mitra $mitra): bool
    {
        return $mitra->delete();
    }

    /**
     * Mengimpor data mitra dari file Excel.
     */
    public function import($file): array
    {
        DB::beginTransaction();
        try {
            $import = new MitraImport;
            Excel::import($import, $file);

            if (count($import->errors) > 0) {
                DB::rollBack();

                return [
                    'success' => false,
                    'message' => 'Gagal import data. Terdapat kesalahan pada data.',
                    'errors' => $import->errors,
                ];
            }

            DB::commit();

            return [
                'success' => true,
                'message' => "Berhasil mengimport {$import->importedCount} data Mitra",
            ];
        } catch (Exception $e) {
            DB::rollBack();

            return [
                'success' => false,
                'message' => 'Gagal import data: '.$e->getMessage(),
            ];
        }
    }

    /**
     * Mengekspor data mitra ke Excel.
     */
    public function export(Request $request)
    {
        $defaultColumns = ['nama_satuan_kerja', 'nama', 'nik_nip', 'jabatan', 'status'];

        $columns = $request->input('columns');
        if ($columns) {
            $decodedColumns = is_array($columns) ? $columns : json_decode($columns, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decodedColumns)) {
                $allowedColumns = ['nama_satuan_kerja', 'nama', 'nik_nip', 'jabatan', 'status'];
                $selectedColumns = array_intersect($decodedColumns, $allowedColumns);
                if (! empty($selectedColumns)) {
                    $defaultColumns = $selectedColumns;
                }
            }
        }

        return Excel::download(new MitraExport($defaultColumns, $request), 'mitra_'.date('Y-m-d_H-i-s').'.xlsx');
    }
}
