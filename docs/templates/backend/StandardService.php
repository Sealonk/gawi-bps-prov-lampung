<?php

namespace App\Services\Master;

use App\Models\Mitra; // Sesuaikan dengan Model target
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Exception;

/**
 * Class StandardEntityService
 * 
 * Service Layer yang mengisolasi seluruh logika bisnis, transaksi database,
 * dan query kompleks dari Controller.
 * 
 * Standar baris kode file ini: 100 - 200 baris.
 */
class StandardEntityService
{
    /**
     * Mengambil daftar data dengan filter pencarian dan paginasi.
     * 
     * @param array $filters Filter seperti 'search', 'satuan_kerja_kode', dsb.
     * @param int $perPage Jumlah item per halaman.
     */
    public function getPaginatedList(array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $query = Mitra::with(['satuanKerja']);

        // Filter Pencarian Teks
        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                  ->orWhere('kode', 'like', "%{$search}%");
            });
        }

        // Filter Satuan Kerja
        if (!empty($filters['satuan_kerja_kode'])) {
            $query->where('satuan_kerja_kode', $filters['satuan_kerja_kode']);
        }

        // Filter Status
        if (isset($filters['status'])) {
            $query->where('status', (bool) $filters['status']);
        }

        return $query->latest()->paginate($perPage);
    }

    /**
     * Mencari data entitas berdasarkan ID.
     */
    public function find(int $id): Mitra
    {
        return Mitra::with(['satuanKerja'])->findOrFail($id);
    }

    /**
     * Menyimpan entitas baru dengan Database Transaction.
     * [PENTING] Menggunakan DB::transaction memastikan integritas data jika terjadi kegagalan.
     */
    public function create(array $data): Mitra
    {
        DB::beginTransaction();
        try {
            // [LOGIC PENTING] Sanitasi atau transformasi atribut khusus sebelum simpan
            $item = Mitra::create($data);

            DB::commit();
            return $item;
        } catch (Exception $e) {
            DB::rollBack();
            Log::error('StandardEntityService::create failed: ' . $e->getMessage(), ['data' => $data]);
            throw $e;
        }
    }

    /**
     * Memperbarui entitas yang ada dengan Database Transaction.
     */
    public function update(int $id, array $data): Mitra
    {
        DB::beginTransaction();
        try {
            $item = $this->find($id);
            $item->update($data);

            DB::commit();
            return $item;
        } catch (Exception $e) {
            DB::rollBack();
            Log::error("StandardEntityService::update failed for ID {$id}: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Menghapus entitas secara permanen atau soft delete.
     */
    public function delete(int $id): bool
    {
        DB::beginTransaction();
        try {
            $item = $this->find($id);
            $deleted = $item->delete();

            DB::commit();
            return $deleted;
        } catch (Exception $e) {
            DB::rollBack();
            Log::error("StandardEntityService::delete failed for ID {$id}: " . $e->getMessage());
            throw $e;
        }
    }
}
