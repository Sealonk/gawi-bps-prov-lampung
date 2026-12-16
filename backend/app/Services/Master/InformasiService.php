<?php

namespace App\Services\Master;

use App\Models\Informasi;
use App\Models\User;
use App\Support\RoleGroups;
use Illuminate\Pagination\LengthAwarePaginator;

/**
 * Service Layer: InformasiService
 * 
 * Mengisolasi logika verifikasi, persetujuan (approval workflow),
 * dan pengelolaan publikasi pengumuman/informasi dari Controller.
 */
class InformasiService
{
    /**
     * Memeriksa apakah user memiliki peran admin informasi atau general superadmin.
     */
    public function isInformasiAdmin(User $user): bool
    {
        return RoleGroups::hasGroup($user, 'informasi_admin');
    }

    /**
     * Memeriksa apakah user merupakan operator informasi.
     */
    public function isInformasiOperator(User $user): bool
    {
        return RoleGroups::hasGroup($user, 'informasi_operator');
    }

    /**
     * Memeriksa apakah user memiliki akses ke modul informasi.
     */
    public function hasInformasiAccess(User $user): bool
    {
        return $this->isInformasiAdmin($user) || $this->isInformasiOperator($user);
    }

    /**
     * Mengambil daftar informasi terpaginasi sesuai hak akses dan filter.
     */
    public function getPaginatedList(User $user, array $filters, int $perPage = 15): LengthAwarePaginator
    {
        $query = Informasi::with(['creator', 'approver']);

        // Operator hanya dapat melihat informasi buatannya sendiri
        if (!$this->isInformasiAdmin($user)) {
            $query->where('created_by', $user->id);
        }

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('judul', 'like', "%{$search}%")
                  ->orWhere('kategori', 'like', "%{$search}%")
                  ->orWhere('pembuat_berita', 'like', "%{$search}%")
                  ->orWhere('isi_berita', 'like', "%{$search}%");
            });
        }

        if (!empty($filters['kategori'])) {
            $query->where('kategori', $filters['kategori']);
        }

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (isset($filters['is_tampil'])) {
            $query->where('is_tampil', filter_var($filters['is_tampil'], FILTER_VALIDATE_BOOLEAN));
        }

        return $query->latest()->paginate($perPage);
    }

    /**
     * Membuat data informasi baru dengan pembatasan status untuk operator.
     */
    public function create(User $user, array $data): Informasi
    {
        $data['created_by'] = $user->id;

        if ($this->isInformasiOperator($user) && !$this->isInformasiAdmin($user)) {
            $status = $data['status'] ?? 'draft';
            $data['status'] = in_array($status, ['draft', 'pending']) ? $status : 'draft';
            $data['is_tampil'] = false;
        } else {
            $data['status'] = $data['status'] ?? 'draft';
            if (in_array($data['status'], ['published', 'approved'])) {
                $data['approved_by'] = $user->id;
                $data['approved_at'] = now();
            }
        }

        $informasi = Informasi::create($data);
        return $informasi->load(['creator', 'approver']);
    }

    /**
     * Memperbarui data informasi.
     */
    public function update(User $user, Informasi $informasi, array $data): Informasi
    {
        if (!$this->isInformasiAdmin($user)) {
            if (isset($data['status']) && !in_array($data['status'], ['draft', 'pending'])) {
                $data['status'] = 'draft';
            }
            if ($informasi->status === 'rejected') {
                $data['rejected_reason'] = null;
            }
        } else {
            if (in_array($data['status'] ?? '', ['published', 'approved'])) {
                $data['approved_by'] = $user->id;
                $data['approved_at'] = now();
            }
        }

        $informasi->update($data);
        return $informasi->load(['creator', 'approver']);
    }

    /**
     * Operator mengajukan informasi untuk disetujui (draft -> pending).
     */
    public function submit(Informasi $informasi): Informasi
    {
        $informasi->update([
            'status' => 'pending',
            'rejected_reason' => null,
        ]);
        return $informasi->load(['creator', 'approver']);
    }

    /**
     * Menyetujui informasi.
     */
    public function approve(Informasi $informasi, User $approver, bool $publishDirectly = false): Informasi
    {
        $informasi->update([
            'status' => $publishDirectly ? 'published' : 'approved',
            'is_tampil' => $publishDirectly ? true : $informasi->is_tampil,
            'approved_by' => $approver->id,
            'approved_at' => now(),
            'rejected_reason' => null,
        ]);
        return $informasi->load(['creator', 'approver']);
    }

    /**
     * Menolak pengajuan informasi.
     */
    public function reject(Informasi $informasi, User $rejector, string $reason): Informasi
    {
        $informasi->update([
            'status' => 'rejected',
            'rejected_reason' => $reason,
            'approved_by' => $rejector->id,
            'approved_at' => now(),
        ]);
        return $informasi->load(['creator', 'approver']);
    }

    /**
     * Mengubah visibilitas tampil informasi di dashboard.
     */
    public function toggleTampil(Informasi $informasi): Informasi
    {
        $informasi->update(['is_tampil' => !$informasi->is_tampil]);
        return $informasi->load(['creator', 'approver']);
    }
}
