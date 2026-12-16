<?php

namespace App\Services\Master;

use App\Exports\BankAccountExport;
use App\Imports\BankAccountImport;
use App\Models\BankAccount;
use App\Models\Mitra;
use App\Models\Pegawai;
use App\Models\Stakeholder;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;

/**
 * Service untuk mengelola logika bisnis Master Akun Bank.
 */
class BankAccountService
{
    /**
     * Mengambil daftar akun bank dengan filter, pencarian, dan paginasi.
     */
    public function getList(Request $request)
    {
        $query = BankAccount::with('satuanKerja', 'pegawai', 'mitra', 'stakeholder');

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('nip_baru', 'like', "%{$search}%")
                    ->orWhere('nik_nip', 'like', "%{$search}%")
                    ->orWhere('no_rekening', 'like', "%{$search}%")
                    ->orWhere('nama_rekening', 'like', "%{$search}%")
                    ->orWhere('nama_bank', 'like', "%{$search}%");
            });
        }

        if ($request->filled('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->has('status')) {
            $query->where('status', $request->boolean('status'));
        }

        if ($request->filled('tipe_pemilik')) {
            $query->where('tipe_pemilik', $request->tipe_pemilik);
        }

        $perPage = $request->query('per_page', 10);

        return $query->latest()->paginate($perPage);
    }

    /**
     * Validasi pemilik akun (Pegawai, Mitra, atau Stakeholder) dan duplikasi.
     */
    public function validateOwnerAndUniqueness(
        string $tipePemilik,
        ?string $nikNip,
        ?int $ignoreId = null,
        ?int $stakeholderId = null
    ): array {
        $cleanNikNip = trim((string) $nikNip);

        if ($tipePemilik === 'Stakeholder') {
            $stakeholder = $stakeholderId ? Stakeholder::find($stakeholderId) : null;
            if (! $stakeholder) {
                return ['valid' => false, 'message' => 'Data Stakeholder yang dipilih tidak ditemukan.'];
            }

            $query = BankAccount::where('tipe_pemilik', 'Stakeholder')
                ->where('stakeholder_id', $stakeholder->id);
            if ($ignoreId) {
                $query->where('id', '!=', $ignoreId);
            }
            if ($query->exists()) {
                return ['valid' => false, 'message' => 'Data rekening untuk Stakeholder tersebut sudah ada.'];
            }

            return ['valid' => true];
        }

        if ($tipePemilik === 'Pegawai') {
            $pegawai = Pegawai::where('nip_baru', $cleanNikNip)->first();
            if (! $pegawai) {
                return ['valid' => false, 'message' => 'Pegawai dengan NIP/NIK tersebut tidak ditemukan.'];
            }
        } else {
            $mitra = Mitra::where('nik_nip', $cleanNikNip)->first();
            if (! $mitra) {
                return ['valid' => false, 'message' => 'Mitra dengan NIP/NIK tersebut tidak ditemukan.'];
            }
        }

        $query = BankAccount::where('nik_nip', $cleanNikNip)->where('tipe_pemilik', $tipePemilik);
        if ($ignoreId) {
            $query->where('id', '!=', $ignoreId);
        }

        if ($query->exists()) {
            return ['valid' => false, 'message' => 'Data rekening untuk NIP/NIK tersebut sudah ada.'];
        }

        return ['valid' => true];
    }

    /**
     * Menyimpan data akun bank baru.
     */
    public function create(array $data): BankAccount
    {
        $tipePemilik = $data['tipe_pemilik'] ?? 'Pegawai';
        $nikNip = trim((string) ($data['nik_nip'] ?? ''));
        $stakeholderId = null;

        if ($tipePemilik === 'Stakeholder') {
            $stakeholder = ! empty($data['stakeholder_id']) ? Stakeholder::find($data['stakeholder_id']) : null;
            $stakeholderId = $stakeholder?->id;
            $resolvedNip = trim((string) ($stakeholder?->nip ?? ''));
            $nikNip = $resolvedNip !== '' ? $resolvedNip : ($nikNip !== '' ? $nikNip : null);
        }

        return BankAccount::create([
            'slug' => Str::uuid(),
            'satuan_kerja_kode' => $data['satuan_kerja_kode'],
            'nip_baru' => $tipePemilik === 'Pegawai' ? $nikNip : null,
            'nik_nip' => $nikNip ?: null,
            'stakeholder_id' => $stakeholderId,
            'tipe_pemilik' => $tipePemilik,
            'no_rekening' => $data['no_rekening'],
            'nama_rekening' => $data['nama_rekening'],
            'nama_bank' => $data['nama_bank'],
            'status' => isset($data['status']) ? (bool) $data['status'] : true,
        ]);
    }

    /**
     * Mengambil detail akun bank berdasarkan slug atau ID.
     */
    public function findByIdOrSlug(string $id): ?BankAccount
    {
        $item = BankAccount::with('pegawai', 'mitra', 'stakeholder')->where('slug', $id)->first();
        if (! $item) {
            $item = BankAccount::with('pegawai', 'mitra', 'stakeholder')->find($id);
        }

        return $item;
    }

    /**
     * Memperbarui data akun bank.
     */
    public function update(BankAccount $item, array $data): BankAccount
    {
        $tipePemilik = $data['tipe_pemilik'] ?? $item->tipe_pemilik;
        $nikNip = trim((string) ($data['nik_nip'] ?? ''));
        $stakeholderId = null;

        if ($tipePemilik === 'Stakeholder') {
            $stakeholder = ! empty($data['stakeholder_id']) ? Stakeholder::find($data['stakeholder_id']) : null;
            $stakeholderId = $stakeholder?->id;
            $resolvedNip = trim((string) ($stakeholder?->nip ?? ''));
            $nikNip = $resolvedNip !== '' ? $resolvedNip : ($nikNip !== '' ? $nikNip : null);
        }

        $item->update([
            'satuan_kerja_kode' => $data['satuan_kerja_kode'],
            'nip_baru' => $tipePemilik === 'Pegawai' ? $nikNip : null,
            'nik_nip' => $nikNip ?: null,
            'stakeholder_id' => $stakeholderId,
            'tipe_pemilik' => $tipePemilik,
            'no_rekening' => $data['no_rekening'],
            'nama_rekening' => $data['nama_rekening'],
            'nama_bank' => $data['nama_bank'],
            'status' => isset($data['status']) ? (bool) $data['status'] : $item->status,
        ]);

        return $item;
    }

    /**
     * Menghapus akun bank.
     */
    public function delete(BankAccount $item): bool
    {
        return $item->delete();
    }

    /**
     * Mengimpor data akun bank dari file Excel.
     */
    public function import($file): array
    {
        DB::beginTransaction();
        try {
            $import = new BankAccountImport;
            Excel::import($import, $file);

            if (count($import->errors) > 0) {
                DB::rollBack();

                return [
                    'success' => false,
                    'message' => 'Gagal import data. Terdapat kesalahan validasi.',
                    'errors' => $import->errors,
                ];
            }

            DB::commit();

            return [
                'success' => true,
                'message' => 'Import berhasil. '.$import->importedCount.' data diproses.',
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
     * Mengekspor data akun bank ke Excel.
     */
    public function export(Request $request)
    {
        $defaultColumns = ['nama_satuan_kerja', 'tipe_pemilik', 'nik_nip', 'no_rekening', 'nama_rekening', 'nama_bank', 'status'];

        $columns = $request->input('columns');
        if ($columns) {
            $decodedColumns = is_array($columns) ? $columns : json_decode($columns, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decodedColumns)) {
                $allowedColumns = ['nama_satuan_kerja', 'tipe_pemilik', 'nip_baru', 'nik_nip', 'no_rekening', 'nama_rekening', 'nama_bank', 'status'];
                $selectedColumns = array_intersect($decodedColumns, $allowedColumns);
                if (! empty($selectedColumns)) {
                    $defaultColumns = array_values($selectedColumns);
                }
            }
        }

        return Excel::download(
            new BankAccountExport($defaultColumns, $request),
            'bank_accounts_'.date('Y-m-d_H-i-s').'.xlsx'
        );
    }
}
