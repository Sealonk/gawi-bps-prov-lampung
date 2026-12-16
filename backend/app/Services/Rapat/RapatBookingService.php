<?php

namespace App\Services\Rapat;

use App\Models\RapatBooking;
use App\Support\RoleGroups;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Service Layer: RapatBookingService
 *
 * Mengelola ketersediaan ruangan/zoom, penjadwalan, dan siklus hidup pemesanan ruangan rapat (CRUD).
 * Logika verifikasi persetujuan operator didelegasikan ke RapatVerificationService.
 */
class RapatBookingService
{
    protected RapatVerificationService $verificationService;

    public function __construct(?RapatVerificationService $verificationService = null)
    {
        $this->verificationService = $verificationService ?? new RapatVerificationService;
    }

    public function canDeleteBooking($user): bool
    {
        return RoleGroups::hasGroup($user, 'rapat_admin');
    }

    public function canEditBooking($user, RapatBooking $booking): bool
    {
        if (! $user) {
            return false;
        }
        if (RoleGroups::hasGroup($user, 'rapat_admin')) {
            return true;
        }

        $email = trim((string) ($user->email ?? ''));
        $created = trim((string) ($booking->created_by_email ?? ''));

        return $email !== '' && $created !== '' && strtolower($email) === strtolower($created) && $booking->status === RapatBooking::STATUS_DRAF;
    }

    public function isSuperadmin($user): bool
    {
        return RoleGroups::hasGroup($user, 'superadmin');
    }

    public function findBookingByIdOrSlug(string $identifier, array $with = [])
    {
        if (in_array('peserta', $with, true) && ! Schema::hasTable('rapat_booking_pesertas')) {
            $with = array_values(array_diff($with, ['peserta']));
        }
        $query = RapatBooking::with($with);
        if (is_numeric($identifier)) {
            $found = (clone $query)->where('id', $identifier)->first();
            if ($found) {
                return $found;
            }
        }

        return $query->where('slug', $identifier)->first();
    }

    public function checkAvailability(array $params): array
    {
        $startDate = $params['tanggal'];
        $endDate = $params['tanggal_selesai'] ?? $startDate;
        $startTime = $params['waktu_mulai'];
        $endTime = $params['waktu_selesai'];

        $query = RapatBooking::where('rapat_room_id', $params['rapat_room_id'])
            ->where('tanggal', '<=', $endDate)
            ->whereRaw('COALESCE(tanggal_selesai, tanggal) >= ?', [$startDate])
            ->where(fn ($q) => $q->where('waktu_mulai', '<', $endTime)->where('waktu_selesai', '>', $startTime))
            ->when(! empty($params['exclude_booking_id']), fn ($q) => $q->where('id', '!=', $params['exclude_booking_id']))
            ->whereDoesntHave('approvals', fn ($q) => $q->where('status', 'reject'));

        $conflicts = $query->with(['satuanKerja', 'rapatRoom'])->get();

        return ['available' => $conflicts->isEmpty(), 'conflicts' => $conflicts];
    }

    public function getSchedule(array $params)
    {
        $startDate = $params['start_date'];
        $endDate = $params['end_date'] ?? $startDate;

        return RapatBooking::with(['satuanKerja', 'rapatRoom', 'approvals'])
            ->where('tanggal', '<=', $endDate)
            ->whereRaw('COALESCE(tanggal_selesai, tanggal) >= ?', [$startDate])
            ->when(! empty($params['rapat_room_id']), fn ($q) => $q->where('rapat_room_id', $params['rapat_room_id']))
            ->whereDoesntHave('approvals', fn ($q) => $q->where('status', 'reject'))
            ->orderBy('tanggal')
            ->orderBy('waktu_mulai')
            ->get();
    }

    public function getKalender(int $bulan, int $tahun, ?string $jenisRapat = null, ?string $satkerKode = null)
    {
        $startOfMonth = Carbon::create($tahun, $bulan, 1)->startOfMonth()->toDateString();
        $endOfMonth = Carbon::create($tahun, $bulan, 1)->endOfMonth()->toDateString();

        return RapatBooking::with(['satuanKerja', 'rapatRoom', 'zoomAccount', 'approvals'])
            ->where('tanggal', '<=', $endOfMonth)
            ->whereRaw('COALESCE(tanggal_selesai, tanggal) >= ?', [$startOfMonth])
            ->when($jenisRapat, fn ($q) => $q->where('jenis_rapat', $jenisRapat))
            ->when($satkerKode, fn ($q) => $q->where('satuan_kerja_kode', $satkerKode))
            ->orderBy('tanggal')
            ->orderBy('waktu_mulai')
            ->get();
    }

    public function paginateBookings(Request $request)
    {
        $with = ['satuanKerja', 'rapatRoom', 'zoomAccount', 'approvals', 'documents', 'penanggungJawab', 'pemimpinRapat', 'notulis', 'pembuatBooking'];
        $usePeserta = Schema::hasTable('rapat_booking_pesertas');
        if ($usePeserta) {
            $with[] = 'peserta';
        }

        $query = RapatBooking::with($with)
            ->when($usePeserta, fn ($q) => $q->withCount('peserta as jumlah_peserta_relasi'))
            ->when($request->filled('satuan_kerja_kode'), fn ($q) => $q->where('satuan_kerja_kode', $request->satuan_kerja_kode))
            ->when($request->filled('jenis_rapat'), fn ($q) => $q->where('jenis_rapat', $request->jenis_rapat))
            ->when($request->filled('tanggal'), fn ($q) => $q->where('tanggal', $request->tanggal))
            ->when($request->filled('tahun') && $request->tahun !== 'all', fn ($q) => $q->whereYear('tanggal', $request->tahun))
            ->when($request->filled('bulan') && $request->bulan !== 'all', fn ($q) => $q->whereMonth('tanggal', $request->bulan));

        if ($request->filled('status')) {
            $statusVal = $request->status;
            if (is_array($statusVal)) {
                $query->whereIn('status', $statusVal);
            } elseif (str_contains($statusVal, ',')) {
                $query->whereIn('status', array_filter(array_map('trim', explode(',', $statusVal))));
            } else {
                $query->where('status', $statusVal);
            }
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('nama_kegiatan', 'like', "%{$search}%")
                    ->orWhere('penanggung_jawab_nip_baru', 'like', "%{$search}%")
                    ->orWhereHas('penanggungJawab', function ($pq) use ($search) {
                        $pq->where('nama', 'like', "%{$search}%")
                            ->orWhere('nama_gelar', 'like', "%{$search}%");
                    });
            });
        }

        $bookings = $query->latest()->paginate((int) $request->query('per_page', 10));

        foreach ($bookings as $booking) {
            $booking->jumlah_peserta = $usePeserta
                ? (int) ($booking->jumlah_peserta_relasi ?? 0)
                : (int) ($booking->jumlah_peserta ?? 0);
            if (! $booking->relationLoaded('peserta')) {
                $booking->setRelation('peserta', collect());
            }
        }

        return $bookings;
    }

    public function createBooking(array $data, $user): RapatBooking
    {
        $data = $this->normalizeBookingPayload($data, true);
        $rawPeserta = isset($data['peserta']) && is_array($data['peserta']) ? array_values($data['peserta']) : [];
        $data['jumlah_peserta'] = count($rawPeserta);
        $data['slug'] = Str::uuid();
        $data['status'] = RapatBooking::STATUS_DRAF;
        $data['created_by_email'] = $user?->email;
        $data['pembuat_booking_nip_baru'] = $user?->pegawai?->nip_baru ?? $user?->nip_baru;

        return DB::transaction(function () use ($data, $rawPeserta) {
            $booking = RapatBooking::create($data);
            $this->insertPesertaRows($booking->id, $rawPeserta);

            if (Schema::hasTable('rapat_booking_pesertas')) {
                return $booking->loadMissing(['peserta']);
            }
            $booking->setRelation('peserta', collect());

            return $booking;
        });
    }

    public function updateBooking(RapatBooking $booking, array $data): RapatBooking
    {
        $data = $this->normalizeBookingPayload($data, false);
        $rawPeserta = isset($data['peserta']) && is_array($data['peserta']) ? array_values($data['peserta']) : null;
        if (is_array($rawPeserta)) {
            $data['jumlah_peserta'] = count($rawPeserta);
        }

        return DB::transaction(function () use ($booking, $data, $rawPeserta) {
            $booking->update($data);

            if (is_array($rawPeserta) && Schema::hasTable('rapat_booking_pesertas')) {
                $booking->peserta()->delete();
                $this->insertPesertaRows($booking->id, $rawPeserta);
            }

            if (Schema::hasTable('rapat_booking_pesertas')) {
                return $booking->loadMissing(['peserta']);
            }
            $booking->setRelation('peserta', $booking->peserta ?? collect());

            return $booking;
        });
    }

    public function deleteBooking(RapatBooking $booking): bool
    {
        return (bool) $booking->delete();
    }

    public function verify(RapatBooking $booking, Request $request, $user): array
    {
        return $this->verificationService->verify($booking, $request, $user);
    }

    private function normalizeBookingPayload(array $data, bool $isCreate): array
    {
        if (($isCreate || isset($data['tanggal'])) && empty($data['tanggal_selesai'])) {
            $data['tanggal_selesai'] = $data['tanggal'];
        }

        foreach (['jumlah_peserta', 'jumlah_konsumsi', 'rapat_room_id', 'zoom_account_id'] as $field) {
            if (isset($data[$field]) && $data[$field] === '') {
                $data[$field] = null;
            }
        }

        foreach (['snack_corner', 'snack_box', 'kopi_teh'] as $field) {
            if (isset($data[$field]) && $data[$field] === '') {
                $data[$field] = false;
            }
        }

        return $data;
    }

    private function insertPesertaRows(int|string $bookingId, array $rawPeserta): void
    {
        if (empty($rawPeserta) || ! Schema::hasTable('rapat_booking_pesertas')) {
            return;
        }

        $now = now();
        $rows = [];
        foreach ($rawPeserta as $p) {
            $nip = isset($p['nip_baru']) && trim((string) $p['nip_baru']) !== '' ? trim((string) $p['nip_baru']) : null;
            $rows[] = [
                'rapat_booking_id' => $bookingId,
                'kategori' => in_array($p['kategori'] ?? null, ['bps', 'non_bps'], true) ? $p['kategori'] : (Str::length((string) ($p['nip_baru'] ?? '')) >= 14 ? 'bps' : 'non_bps'),
                'nip_baru' => $nip,
                'nama' => $p['nama'] ?? null,
                'jabatan' => isset($p['jabatan']) && trim((string) $p['jabatan']) !== '' ? trim((string) $p['jabatan']) : null,
                'satker' => isset($p['satker']) && trim((string) $p['satker']) !== '' ? trim((string) $p['satker']) : null,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        foreach (array_chunk($rows, 100) as $chunk) {
            DB::table('rapat_booking_pesertas')->insert($chunk);
        }
    }
}
