<?php

namespace App\Services\Master;

use App\Exports\PegawaiExport;
use App\Imports\PegawaiImport;
use App\Models\Pegawai;
use App\Models\TimKerja;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Service Layer: PegawaiService
 *
 * Mengelola CRUD, lookup, impor, dan ekspor data Pegawai.
 * Sinkronisasi massal dari API Wawai didelegasikan ke PegawaiSyncService.
 */
class PegawaiService
{
    protected PegawaiSyncService $syncService;

    public function __construct(?PegawaiSyncService $syncService = null)
    {
        $this->syncService = $syncService ?? new PegawaiSyncService;
    }

    /**
     * Mengambil daftar pegawai terpaginasi dengan filter pencarian dan unit kerja.
     */
    public function getPaginatedList(array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $query = Pegawai::with(['satuanKerja', 'timKerja']);
        $this->applyBaseFilters($query, $filters, true);

        return $this->applyDefaultOrdering($query)->paginate($perPage);
    }

    /**
     * Lookup ringan untuk komponen dropdown/select pegawai.
     */
    public function lookup(array $filters, ?int $perPage = null)
    {
        $query = Pegawai::with(['satuanKerja', 'timKerja']);
        $this->applyBaseFilters($query, $filters, false);

        if (isset($filters['active_only']) ? (bool) $filters['active_only'] : true) {
            $query->where('status', true);
        }

        $this->applyDefaultOrdering($query);

        return $perPage ? $query->paginate($perPage) : $query->get();
    }

    /**
     * Cari pegawai berdasarkan UUID slug atau ID primer.
     */
    public function findBySlugOrId(string $identifier): ?Pegawai
    {
        return Pegawai::with(['satuanKerja', 'timKerja'])
            ->where('slug', $identifier)
            ->orWhere('id', $identifier)
            ->first();
    }

    /**
     * Membuat pegawai baru dengan resolusi kode tim kerja.
     */
    public function create(array $data): Pegawai
    {
        DB::beginTransaction();
        try {
            $payload = $this->mapPegawaiAttributes($data, true);
            $payload['slug'] = Str::uuid();
            $pegawai = Pegawai::create($payload);
            DB::commit();

            return $pegawai->load(['satuanKerja', 'timKerja']);
        } catch (\Throwable $e) {
            DB::rollBack();
            Log::error('PegawaiService::create failed: '.$e->getMessage());
            throw $e;
        }
    }

    /**
     * Memperbarui data pegawai yang sudah ada.
     */
    public function update(Pegawai $pegawai, array $data): Pegawai
    {
        DB::beginTransaction();
        try {
            $pegawai->update($this->mapPegawaiAttributes($data, (bool) $pegawai->status));
            DB::commit();

            return $pegawai->load(['satuanKerja', 'timKerja']);
        } catch (\Throwable $e) {
            DB::rollBack();
            Log::error('PegawaiService::update failed: '.$e->getMessage());
            throw $e;
        }
    }

    /**
     * Sinkronisasi data Pegawai massal dari API Wawai frontend.
     */
    public function sync(array $allRows): array
    {
        return $this->syncService->sync($allRows);
    }

    /**
     * Memproses file impor Excel pegawai.
     */
    public function import($file): array
    {
        DB::beginTransaction();
        try {
            $import = new PegawaiImport;
            Excel::import($import, $file);

            if (count($import->errors) > 0) {
                DB::rollBack();

                return ['success' => false, 'errors' => $import->errors];
            }

            DB::commit();

            return ['success' => true, 'count' => $import->importedCount];
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Menghasilkan file download Excel pegawai berdasarkan kolom terpilih.
     */
    public function export(Request $request): BinaryFileResponse
    {
        $allowedColumns = [
            'nama_satuan_kerja', 'nama_tim_kerja', 'nama', 'nama_gelar', 'jenis_kelamin',
            'nip_baru', 'nip_lama', 'email_bps', 'email_personal', 'nomor_hp',
            'jabatan', 'golongan', 'pangkat', 'status',
        ];
        $columns = $request->input('columns');
        $defaultColumns = $allowedColumns;

        if ($columns) {
            $decoded = is_array($columns) ? $columns : json_decode($columns, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                $selected = array_intersect($decoded, $allowedColumns);
                if (! empty($selected)) {
                    $defaultColumns = $selected;
                }
            }
        }

        return Excel::download(new PegawaiExport($defaultColumns, $request), 'pegawai_'.date('Y-m-d_H-i-s').'.xlsx');
    }

    private function applyBaseFilters(Builder $query, array $filters, bool $includeNipLama): void
    {
        if (! empty($filters['satuan_kerja_kode'])) {
            $query->where('satuan_kerja_kode', $filters['satuan_kerja_kode']);
        }
        if (! empty($filters['tim_kerja_kode'])) {
            $query->where('tim_kerja_kode', $filters['tim_kerja_kode']);
        }
        if (! empty($filters['tim_kerja_id'])) {
            $timKerjaKode = TimKerja::whereKey($filters['tim_kerja_id'])->value('kode');
            $timKerjaKode ? $query->where('tim_kerja_kode', $timKerjaKode) : $query->whereNull('tim_kerja_kode');
        }
        if (! empty($filters['search'])) {
            $s = $filters['search'];
            $query->where(function ($q) use ($s, $includeNipLama) {
                $q->where('nama', 'like', "%{$s}%")
                    ->orWhere('nip_baru', 'like', "%{$s}%")
                    ->orWhere('email_bps', 'like', "%{$s}%");
                if ($includeNipLama) {
                    $q->orWhere('nip_lama', 'like', "%{$s}%");
                }
            });
        }
    }

    private function applyDefaultOrdering(Builder $query): Builder
    {
        return $query
            ->orderByRaw('satuan_kerja_kode IS NULL asc')
            ->orderBy('satuan_kerja_kode', 'asc')
            ->orderByRaw('nip_baru IS NULL asc')
            ->orderBy('nip_baru', 'asc');
    }

    private function mapPegawaiAttributes(array $data, bool $defaultStatus): array
    {
        $timKerjaKode = $data['tim_kerja_kode'] ?? null;
        if (! $timKerjaKode && ! empty($data['tim_kerja_id'])) {
            $timKerjaKode = TimKerja::whereKey($data['tim_kerja_id'])->value('kode');
        }

        return [
            'satuan_kerja_kode' => $data['satuan_kerja_kode'],
            'tim_kerja_kode' => $timKerjaKode,
            'nama' => $data['nama'],
            'nama_gelar' => $data['nama_gelar'] ?? null,
            'jenis_kelamin' => $data['jenis_kelamin'],
            'nip_baru' => $data['nip_baru'] ?? null,
            'nip_lama' => $data['nip_lama'] ?? null,
            'email_bps' => $data['email_bps'],
            'email_personal' => $data['email_personal'] ?? null,
            'nomor_hp' => $data['nomor_hp'] ?? null,
            'jabatan' => $data['jabatan'] ?? null,
            'golongan' => $data['golongan'] ?? null,
            'pangkat' => $data['pangkat'] ?? null,
            'status' => $data['status'] ?? $defaultStatus,
        ];
    }
}
