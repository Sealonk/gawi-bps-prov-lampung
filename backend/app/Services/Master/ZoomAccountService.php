<?php

namespace App\Services\Master;

use App\Exports\ZoomAccountExport;
use App\Imports\ZoomAccountImport;
use App\Models\SatuanKerja;
use App\Models\ZoomAccount;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;

/**
 * Service untuk mengelola logika bisnis Master Akun Zoom.
 */
class ZoomAccountService
{
    /**
     * Resolusi kode Satuan Kerja dari nilai kode atau ID.
     */
    public function resolveSatuanKerjaKode($value): ?string
    {
        if ($value === null) {
            return null;
        }

        $raw = trim((string) $value);
        if ($raw === '') {
            return null;
        }

        $byKode = SatuanKerja::where('kode', $raw)->first();
        if ($byKode) {
            return $byKode->kode;
        }

        if (ctype_digit($raw)) {
            $byId = SatuanKerja::find((int) $raw);
            if ($byId) {
                return $byId->kode;
            }
        }

        return null;
    }

    /**
     * Mengambil daftar Akun Zoom dengan filter dan paginasi.
     */
    public function getList(Request $request)
    {
        $query = ZoomAccount::with(['satuanKerja']);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('nama_akun', 'like', "%{$search}%")
                    ->orWhere('email_akun', 'like', "%{$search}%");
            });
        }

        if ($request->filled('satuan_kerja_kode')) {
            $satkerKode = $this->resolveSatuanKerjaKode($request->satuan_kerja_kode);
            if ($satkerKode) {
                $query->where('satuan_kerja_kode', $satkerKode);
            } else {
                $query->whereRaw('1=0');
            }
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $perPage = $request->query('per_page', 10);

        return $query->latest()->paginate($perPage);
    }

    /**
     * Lookup data ringan untuk dropdown.
     */
    public function lookup(Request $request)
    {
        $query = ZoomAccount::with(['satuanKerja']);
        if ($request->filled('satuan_kerja_kode')) {
            $satkerKode = $this->resolveSatuanKerjaKode($request->satuan_kerja_kode);
            if ($satkerKode) {
                $query->where('satuan_kerja_kode', $satkerKode);
            } else {
                $query->whereRaw('1=0');
            }
        }
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('nama_akun', 'like', "%{$s}%")
                    ->orWhere('email_akun', 'like', "%{$s}%");
            });
        }
        $query->orderBy('satuan_kerja_kode')->orderBy('nama_akun');

        if ($request->filled('per_page')) {
            return $query->paginate((int) $request->per_page);
        }

        return $query->get();
    }

    /**
     * Menyimpan data akun Zoom baru.
     */
    public function create(array $data, string $satkerKode): ZoomAccount
    {
        return ZoomAccount::create([
            'satuan_kerja_kode' => $satkerKode,
            'slug' => Str::uuid(),
            'nama_akun' => $data['nama_akun'],
            'email_akun' => $data['email_akun'] ?? null,
            'deskripsi' => $data['deskripsi'] ?? null,
            'kapasitas' => $data['kapasitas'],
            'jumlah_lisensi' => $data['jumlah_lisensi'],
            'status' => $data['status'] ?? true,
        ]);
    }

    /**
     * Menemukan akun Zoom berdasarkan slug atau ID.
     */
    public function findByIdOrSlug(string $id): ?ZoomAccount
    {
        $item = ZoomAccount::with(['satuanKerja'])->where('slug', $id)->first();
        if (! $item) {
            $item = ZoomAccount::with(['satuanKerja'])->find($id);
        }

        return $item;
    }

    /**
     * Memperbarui akun Zoom.
     */
    public function update(ZoomAccount $account, array $data, string $satkerKode): ZoomAccount
    {
        $account->update([
            'satuan_kerja_kode' => $satkerKode,
            'nama_akun' => $data['nama_akun'],
            'email_akun' => $data['email_akun'] ?? null,
            'deskripsi' => $data['deskripsi'] ?? null,
            'kapasitas' => $data['kapasitas'],
            'jumlah_lisensi' => $data['jumlah_lisensi'],
            'status' => $data['status'] ?? $account->status,
        ]);

        return $account;
    }

    /**
     * Menghapus akun Zoom.
     */
    public function delete(ZoomAccount $account): bool
    {
        return $account->delete();
    }

    /**
     * Mengimpor data dari Excel.
     */
    public function import($file): array
    {
        DB::beginTransaction();
        try {
            $import = new ZoomAccountImport;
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
                'message' => "Berhasil mengimport {$import->importedCount} data Zoom Account",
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
     * Mengekspor data ke Excel.
     */
    public function export(Request $request)
    {
        $defaultColumns = ['nama_satuan_kerja', 'nama_akun', 'email_akun', 'deskripsi', 'kapasitas', 'jumlah_lisensi', 'status'];

        $columns = $request->input('columns');
        if ($columns) {
            $decodedColumns = is_array($columns) ? $columns : json_decode($columns, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decodedColumns)) {
                $allowedColumns = ['nama_satuan_kerja', 'nama_akun', 'email_akun', 'deskripsi', 'kapasitas', 'jumlah_lisensi', 'status'];
                $selectedColumns = array_intersect($decodedColumns, $allowedColumns);
                if (! empty($selectedColumns)) {
                    $defaultColumns = $selectedColumns;
                }
            }
        }

        return Excel::download(new ZoomAccountExport($defaultColumns, $request), 'zoom_account_'.date('Y-m-d_H-i-s').'.xlsx');
    }
}
