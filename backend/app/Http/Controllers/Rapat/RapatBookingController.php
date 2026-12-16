<?php

namespace App\Http\Controllers\Rapat;

use App\Http\Controllers\Controller;
use App\Models\RapatApproval;
use App\Models\RapatBooking;
use App\Models\RapatDocument;
use App\Models\RapatRoom;
use App\Models\RapatTindakLanjut;
use App\Support\RoleGroups;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use ZipArchive;

class RapatBookingController extends Controller
{
    /**
     * Memvalidasi pilihan ruangan rapat (maksimal 2 ruangan dalam satu Satuan Kerja yang sama).
     *
     * @return array{valid: bool, room_ids: array<int, int>, message?: string}
     */
    private function resolveAndValidateRoomIds(array $input, ?string $satkerKode, string $jenisRapat): array
    {
        if ($jenisRapat === 'online') {
            return ['valid' => true, 'room_ids' => []];
        }

        $rawIds = [];
        if (array_key_exists('rapat_room_ids', $input) && is_array($input['rapat_room_ids'])) {
            $rawIds = $input['rapat_room_ids'];
        } elseif (! empty($input['rapat_room_id'])) {
            $rawIds = [$input['rapat_room_id']];
        }

        $roomIds = array_values(array_unique(array_filter(
            array_map(fn ($id) => is_numeric($id) ? (int) $id : 0, $rawIds),
            fn ($id) => $id > 0
        )));

        if (count($roomIds) > 2) {
            return [
                'valid' => false,
                'room_ids' => [],
                'message' => 'Maksimal 2 ruangan yang dapat dipilih dalam satu booking rapat.',
            ];
        }

        if (empty($roomIds)) {
            return ['valid' => true, 'room_ids' => []];
        }

        $rooms = RapatRoom::whereIn('id', $roomIds)->get(['id', 'satuan_kerja_kode', 'nama_room']);
        if ($rooms->count() !== count($roomIds)) {
            return [
                'valid' => false,
                'room_ids' => [],
                'message' => 'Salah satu ruangan yang dipilih tidak ditemukan.',
            ];
        }

        if ($satkerKode) {
            $mismatch = $rooms->first(fn ($r) => (string) $r->satuan_kerja_kode !== (string) $satkerKode);
            if ($mismatch) {
                return [
                    'valid' => false,
                    'room_ids' => [],
                    'message' => 'Semua ruangan yang dipilih harus berada dalam satu Satuan Kerja yang sama.',
                ];
            }
        } else {
            $uniqueSatkers = $rooms->pluck('satuan_kerja_kode')->filter()->unique();
            if ($uniqueSatkers->count() > 1) {
                return [
                    'valid' => false,
                    'room_ids' => [],
                    'message' => 'Semua ruangan yang dipilih harus berada dalam satu Satuan Kerja yang sama.',
                ];
            }
        }

        return ['valid' => true, 'room_ids' => $roomIds];
    }

    /**
     * Memeriksa apakah salah satu ruangan bentrok dengan booking aktif lain pada rentang tanggal & jam tersebut.
     */
    private function findConflictingRoomName(
        array $roomIds,
        $startDate,
        $endDate,
        string $startTime,
        string $endTime,
        ?int $excludeId = null
    ): ?string {
        if (empty($roomIds)) {
            return null;
        }

        $hasPivot = Schema::hasTable('rapat_booking_rooms');

        $query = RapatBooking::with(['rapatRoom:id,nama_room', 'rapatRooms:id,nama_room'])
            ->where(function ($q) use ($roomIds, $hasPivot) {
                $q->whereIn('rapat_room_id', $roomIds);
                if ($hasPivot) {
                    $q->orWhereHas('rapatRooms', fn ($rq) => $rq->whereIn('rapat_rooms.id', $roomIds));
                }
            })
            ->where('status', '!=', RapatBooking::STATUS_DITOLAK)
            ->where('tanggal', '<=', $endDate)
            ->whereRaw('COALESCE(tanggal_selesai, tanggal) >= ?', [$startDate])
            ->where('waktu_mulai', '<', $endTime)
            ->where('waktu_selesai', '>', $startTime)
            ->whereDoesntHave('approvals', function ($q) {
                $q->where('jenis_approval', 'umum')->where('status', 'reject');
            });

        if ($excludeId) {
            $query->where('id', '!=', $excludeId);
        }

        $conflict = $query->first();
        if (! $conflict) {
            return null;
        }

        $conflictRoom = $conflict->rapatRooms->first(fn ($r) => in_array((int) $r->id, $roomIds, true))
            ?: ($conflict->rapatRoom && in_array((int) $conflict->rapat_room_id, $roomIds, true) ? $conflict->rapatRoom : null);

        return $conflictRoom?->nama_room ?? 'Ruangan terpilih';
    }

    private function isAdminOrSuperadmin($user): bool
    {
        return RoleGroups::hasGroup($user, 'admin');
    }

    private function isBookingCreator($user, ?RapatBooking $booking): bool
    {
        if (! $user || ! $booking) {
            return false;
        }

        $email = trim((string) ($user->email ?? ''));
        $created = trim((string) ($booking->created_by_email ?? ''));
        if ($email !== '' && $created !== '' && strtolower($email) === strtolower($created)) {
            return true;
        }

        $nipUser = trim((string) ($user->nip_baru ?? $user->pegawai?->nip_baru ?? ''));
        $nipBooking = trim((string) ($booking->pembuat_booking_nip_baru ?? ''));
        if ($nipUser !== '' && $nipBooking !== '' && $nipUser === $nipBooking) {
            return true;
        }

        if (! empty($user->id)) {
            if (! empty($booking->user_id) && (int) $user->id === (int) $booking->user_id) {
                return true;
            }
            if (! empty($booking->created_by) && (int) $user->id === (int) $booking->created_by) {
                return true;
            }
        }

        return false;
    }

    private function canDeleteBooking($user, ?RapatBooking $booking = null): bool
    {
        if (! $user) {
            return false;
        }

        if ($this->isAdminOrSuperadmin($user)) {
            return true;
        }

        if ($booking) {
            $statusLower = strtolower(trim((string) $booking->status));
            $isDraft = in_array($statusLower, [RapatBooking::STATUS_DRAF, 'draf', 'draft'], true);
            if ($isDraft && $this->isBookingCreator($user, $booking)) {
                return true;
            }

            // Operator TI dan Operator Umum berhak menghapus booking yang sudah di-approve
            // (untuk antisipasi apabila rapat tidak jadi dilaksanakan)
            $isOperatorRapat = RoleGroups::hasGroup($user, 'rapat_operator_ti')
                || RoleGroups::hasGroup($user, 'rapat_operator_umum');
            if ($isOperatorRapat && $statusLower !== RapatBooking::STATUS_SELESAI) {
                $isApproved = $statusLower === RapatBooking::STATUS_DISETUJUI
                    || $booking->approvals()->where('status', 'approve')->exists();
                if ($isApproved) {
                    return true;
                }
            }
        }

        return false;
    }

    private function canEditBooking($user, RapatBooking $booking): bool
    {
        if (! $user) {
            return false;
        }

        if ($this->isAdminOrSuperadmin($user)) {
            return true;
        }

        $isDraft = in_array(strtolower((string) $booking->status), [RapatBooking::STATUS_DRAF, 'draf', 'draft'], true);
        if ($isDraft && $this->isBookingCreator($user, $booking)) {
            return true;
        }

        return false;
    }

    private function isSuperadmin($user): bool
    {
        return RoleGroups::hasGroup($user, 'superadmin');
    }

    private function canSubmitDokumen($user, RapatBooking $booking): bool
    {
        if (! $user) {
            return false;
        }

        if (RoleGroups::hasGroup($user, 'rapat_admin')) {
            return true;
        }

        $userNipBaru = (string) ($user->nip_baru ?? ($user->pegawai->nip_baru ?? ''));
        if ($userNipBaru === '') {
            return false;
        }

        $candidates = [
            (string) ($booking->pembuat_booking_nip_baru ?? ''),
            (string) ($booking->notulis_nip_baru ?? ''),
            (string) ($booking->penanggung_jawab_nip_baru ?? ''),
        ];

        foreach ($candidates as $nip) {
            if ($nip !== '' && $nip === $userNipBaru) {
                return true;
            }
        }

        return false;
    }

    public function kalender(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'bulan' => 'required|integer|min:1|max:12',
            'tahun' => 'required|integer|min:2000',
            'jenis_rapat' => 'nullable|in:online,offline,hybrid',
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        $bulan = $request->bulan;
        $tahun = $request->tahun;

        $startOfMonth = Carbon::create($tahun, $bulan, 1)->startOfMonth()->toDateString();
        $endOfMonth = Carbon::create($tahun, $bulan, 1)->endOfMonth()->toDateString();

        $query = RapatBooking::with(['satuanKerja', 'rapatRoom', 'rapatRooms', 'zoomAccount', 'approvals'])
            ->where('tanggal', '<=', $endOfMonth)
            ->whereRaw('COALESCE(tanggal_selesai, tanggal) >= ?', [$startOfMonth]);

        if ($request->has('jenis_rapat')) {
            $query->where('jenis_rapat', $request->jenis_rapat);
        }

        if ($request->has('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        $bookings = $query->orderBy('tanggal')->orderBy('waktu_mulai')->get();

        return response()->json([
            'status' => 'success',
            'data' => $bookings,
        ]);
    }

    public function monitoringStats(Request $request)
    {
        $bulan = $request->query('bulan', now()->month);
        $tahun = $request->query('tahun', now()->year);

        $baseQuery = RapatBooking::whereMonth('tanggal', $bulan)
            ->whereYear('tanggal', $tahun);

        $total = (clone $baseQuery)->count();
        $finished = (clone $baseQuery)->where('status', RapatBooking::STATUS_SELESAI)->count();
        $ongoing = (clone $baseQuery)->where('tanggal', '<=', now())
            ->where('tanggal', '>=', now()->subDays(7))
            ->where('status', '!=', RapatBooking::STATUS_SELESAI)
            ->where('status', '!=', RapatBooking::STATUS_DITOLAK)
            ->count();
        $upcoming = (clone $baseQuery)->where('tanggal', '>', now())->count();

        $trend = RapatBooking::selectRaw('MONTH(tanggal) as bulan, COUNT(*) as total')
            ->whereYear('tanggal', $tahun)
            ->groupBy('bulan')
            ->orderBy('bulan')
            ->get();

        $jenisDistribution = RapatBooking::selectRaw('jenis_rapat, COUNT(*) as total')
            ->whereMonth('tanggal', $bulan)
            ->whereYear('tanggal', $tahun)
            ->groupBy('jenis_rapat')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => [
                'total' => $total,
                'finished' => $finished,
                'ongoing' => $ongoing,
                'upcoming' => $upcoming,
                'trend' => $trend,
                'jenis_distribution' => $jenisDistribution,
            ],
        ]);
    }

    /**
     * Monitoring chart data: line chart + pie chart by period.
     * period = daily | weekly | monthly
     * bulan = all | 1-12
     */
    public function monitoringChart(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'tahun' => 'required|integer|min:2000|max:2100',
            'period' => 'nullable|in:daily,weekly,monthly',
            'bulan' => 'nullable|in:all,1,2,3,4,5,6,7,8,9,10,11,12',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        $tahun = (int) $request->input('tahun');
        $period = $request->input('period', 'daily');
        $now = now();
        $bulanParam = $request->input('bulan', $now->month);
        $bulan = $bulanParam === 'all' ? null : (int) $bulanParam;

        $baseQuery = RapatBooking::whereYear('tanggal', $tahun);

        if ($period === 'monthly') {
            // 12 bulan: Jan - Des
            $labels = [];
            for ($m = 1; $m <= 12; $m++) {
                $labels[] = Carbon::create($tahun, $m, 1)->locale('id')->isoFormat('MMM');
            }

            $totals = [];
            $byJenis = ['online' => [], 'offline' => [], 'hybrid' => []];
            for ($m = 1; $m <= 12; $m++) {
                $count = (clone $baseQuery)->whereMonth('tanggal', $m)->count();
                $totals[] = $count;

                foreach (['online', 'offline', 'hybrid'] as $jenis) {
                    $byJenis[$jenis][] = (clone $baseQuery)
                        ->whereMonth('tanggal', $m)
                        ->where('jenis_rapat', $jenis)
                        ->count();
                }
            }
        } elseif ($period === 'weekly') {
            if ($bulan) {
                // Pekan dalam bulan tertentu
                $targetMonth = Carbon::create($tahun, $bulan, 1);
                $weeksInMonth = $targetMonth->daysInMonth <= 28 ? 4 : 5;
                $labels = [];
                for ($w = 1; $w <= $weeksInMonth; $w++) {
                    $labels[] = 'Week '.$w;
                }

                $totals = [];
                $byJenis = ['online' => [], 'offline' => [], 'hybrid' => []];

                for ($w = 1; $w <= $weeksInMonth; $w++) {
                    $startDay = ($w - 1) * 7 + 1;
                    $endDay = min($startDay + 6, $targetMonth->daysInMonth);

                    $count = (clone $baseQuery)
                        ->whereMonth('tanggal', $bulan)
                        ->whereBetween(DB::raw('DAY(tanggal)'), [$startDay, $endDay])
                        ->count();
                    $totals[] = $count;

                    foreach (['online', 'offline', 'hybrid'] as $jenis) {
                        $byJenis[$jenis][] = (clone $baseQuery)
                            ->whereMonth('tanggal', $bulan)
                            ->whereBetween(DB::raw('DAY(tanggal)'), [$startDay, $endDay])
                            ->where('jenis_rapat', $jenis)
                            ->count();
                    }
                }
            } else {
                // Semua bulan: tampilkan total per bulan
                $labels = [];
                for ($m = 1; $m <= 12; $m++) {
                    $labels[] = Carbon::create($tahun, $m, 1)->locale('id')->isoFormat('MMM');
                }

                $totals = [];
                $byJenis = ['online' => [], 'offline' => [], 'hybrid' => []];
                for ($m = 1; $m <= 12; $m++) {
                    $count = (clone $baseQuery)->whereMonth('tanggal', $m)->count();
                    $totals[] = $count;

                    foreach (['online', 'offline', 'hybrid'] as $jenis) {
                        $byJenis[$jenis][] = (clone $baseQuery)
                            ->whereMonth('tanggal', $m)
                            ->where('jenis_rapat', $jenis)
                            ->count();
                    }
                }
            }
        } else {
            // daily
            if ($bulan) {
                // Hari dalam bulan tertentu
                $targetMonth = Carbon::create($tahun, $bulan, 1);
                $daysInMonth = $targetMonth->daysInMonth;
                $labels = [];
                for ($d = 1; $d <= $daysInMonth; $d++) {
                    $labels[] = $targetMonth->copy()->day($d)->format('d/m');
                }

                $totals = [];
                $byJenis = ['online' => [], 'offline' => [], 'hybrid' => []];

                for ($d = 1; $d <= $daysInMonth; $d++) {
                    $count = (clone $baseQuery)
                        ->whereMonth('tanggal', $bulan)
                        ->whereDay('tanggal', $d)
                        ->count();
                    $totals[] = $count;

                    foreach (['online', 'offline', 'hybrid'] as $jenis) {
                        $byJenis[$jenis][] = (clone $baseQuery)
                            ->whereMonth('tanggal', $bulan)
                            ->whereDay('tanggal', $d)
                            ->where('jenis_rapat', $jenis)
                            ->count();
                    }
                }
            } else {
                // Semua bulan: tampilkan total per bulan
                $labels = [];
                for ($m = 1; $m <= 12; $m++) {
                    $labels[] = Carbon::create($tahun, $m, 1)->locale('id')->isoFormat('MMM');
                }

                $totals = [];
                $byJenis = ['online' => [], 'offline' => [], 'hybrid' => []];
                for ($m = 1; $m <= 12; $m++) {
                    $count = (clone $baseQuery)->whereMonth('tanggal', $m)->count();
                    $totals[] = $count;

                    foreach (['online', 'offline', 'hybrid'] as $jenis) {
                        $byJenis[$jenis][] = (clone $baseQuery)
                            ->whereMonth('tanggal', $m)
                            ->where('jenis_rapat', $jenis)
                            ->count();
                    }
                }
            }
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'labels' => $labels,
                'totals' => $totals,
                'by_jenis' => $byJenis,
                'period' => $period,
                'tahun' => $tahun,
            ],
        ]);
    }

    public function monitoringTindakLanjut(Request $request)
    {
        $query = RapatTindakLanjut::query();

        $selesai = (clone $query)->where('status', 'selesai')->count();
        $sedang = (clone $query)->where('status', 'sedang')->count();
        $belum = (clone $query)->where('status', 'belum')->count();

        $byRapat = RapatTindakLanjut::select('rapat_booking_id')
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('SUM(CASE WHEN status = "selesai" THEN 1 ELSE 0 END) as selesai')
            ->groupBy('rapat_booking_id')
            ->with(['rapatBooking' => function ($q) {
                $q->with(['satuanKerja', 'rapatRoom']);
            }])
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => [
                'selesai' => $selesai,
                'sedang' => $sedang,
                'belum' => $belum,
                'by_rapat' => $byRapat,
            ],
        ]);
    }

    public function rekapitulasi(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'tahun' => 'required|integer|min:2000|max:2100',
            'jenis_rapat' => 'nullable|in:online,offline,hybrid',
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = $request->user();
        $isSuperadmin = $this->isSuperadmin($user);
        $satkerKode = $request->input('satuan_kerja_kode');
        if (! $isSuperadmin) {
            $satkerKode = $user?->pegawai?->satuan_kerja_kode ?? $user?->satuan_kerja_kode;
        }

        $tahun = (int) $request->input('tahun');
        $jenisRapat = $request->input('jenis_rapat');

        $query = RapatBooking::query()->whereYear('tanggal', $tahun);

        if ($jenisRapat) {
            $query->where('jenis_rapat', $jenisRapat);
        }

        if ($satkerKode) {
            $query->where('satuan_kerja_kode', $satkerKode);
        }

        $rows = $query
            ->selectRaw('jenis_rapat, MONTH(tanggal) as bulan, COUNT(*) as jumlah')
            ->groupBy('jenis_rapat', DB::raw('MONTH(tanggal)'))
            ->orderBy('jenis_rapat')
            ->orderBy('bulan')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $rows,
        ]);
    }

    public function rekapitulasiAllSatker(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'tahun' => 'required|integer|min:2000|max:2100',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = $request->user();
        if (! $this->isSuperadmin($user)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Forbidden',
            ], 403);
        }

        $tahun = (int) $request->input('tahun');

        $rows = RapatBooking::query()
            ->whereYear('tanggal', $tahun)
            ->selectRaw('satuan_kerja_kode, MONTH(tanggal) as bulan, COUNT(*) as jumlah')
            ->whereNotNull('satuan_kerja_kode')
            ->where('satuan_kerja_kode', '!=', '')
            ->groupBy('satuan_kerja_kode', DB::raw('MONTH(tanggal)'))
            ->orderBy('satuan_kerja_kode')
            ->orderBy('bulan')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $rows,
        ]);
    }

    /**
     * Check room availability for a specific time slot.
     */
    public function checkAvailability(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'rapat_room_id' => 'required|exists:rapat_rooms,id',
            'tanggal' => 'required|date',
            'tanggal_selesai' => 'nullable|date|after_or_equal:tanggal',
            'waktu_mulai' => 'required|date_format:H:i',
            'waktu_selesai' => 'required|date_format:H:i|after:waktu_mulai',
            'exclude_booking_id' => 'nullable|exists:rapat_bookings,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        $roomIds = [];
        if ($request->filled('rapat_room_ids') && is_array($request->rapat_room_ids)) {
            $roomIds = array_values(array_unique(array_map('intval', $request->rapat_room_ids)));
        } elseif ($request->filled('rapat_room_id')) {
            $roomIds = [(int) $request->rapat_room_id];
        }

        $startDate = $request->tanggal;
        $endDate = $request->tanggal_selesai ?? $startDate;
        $startTime = $request->waktu_mulai;
        $endTime = $request->waktu_selesai;
        $excludeId = $request->exclude_booking_id;
        $hasPivot = Schema::hasTable('rapat_booking_rooms');

        // Query overlapping bookings across single column and multi-room pivot
        $query = RapatBooking::where(function ($q) use ($roomIds, $hasPivot) {
                $q->whereIn('rapat_room_id', $roomIds);
                if ($hasPivot) {
                    $q->orWhereHas('rapatRooms', fn ($rq) => $rq->whereIn('rapat_rooms.id', $roomIds));
                }
            })
            ->where('tanggal', '<=', $endDate)
            ->whereRaw('COALESCE(tanggal_selesai, tanggal) >= ?', [$startDate])
            ->where(function ($q) use ($startTime, $endTime) {
                $q->where(function ($q2) use ($startTime, $endTime) {
                    $q2->where('waktu_mulai', '<', $endTime)
                        ->where('waktu_selesai', '>', $startTime);
                });
            });

        if ($excludeId) {
            $query->where('id', '!=', $excludeId);
        }

        // Filter out rejected bookings
        $query->whereDoesntHave('approvals', function ($q) {
            $q->where('status', 'reject');
        });

        $conflicts = $query->with(['satuanKerja', 'rapatRoom', 'rapatRooms'])->get();

        $isAvailable = $conflicts->isEmpty();

        return response()->json([
            'status' => 'success',
            'data' => [
                'available' => $isAvailable,
                'conflicts' => $conflicts,
            ],
        ]);
    }

    /**
     * Get schedule of bookings for a date range.
     */
    public function schedule(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'start_date' => 'required|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'rapat_room_id' => 'nullable|exists:rapat_rooms,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        $startDate = $request->start_date;
        $endDate = $request->end_date ?? $startDate;
        $roomId = $request->rapat_room_id;

        $query = RapatBooking::with(['satuanKerja', 'rapatRoom', 'rapatRooms', 'approvals'])
            ->where('tanggal', '<=', $endDate)
            ->whereRaw('COALESCE(tanggal_selesai, tanggal) >= ?', [$startDate]);

        if ($roomId) {
            $hasPivot = Schema::hasTable('rapat_booking_rooms');
            $query->where(function ($q) use ($roomId, $hasPivot) {
                $q->where('rapat_room_id', $roomId);
                if ($hasPivot) {
                    $q->orWhereHas('rapatRooms', fn ($rq) => $rq->where('rapat_rooms.id', $roomId));
                }
            });
        }

        // Filter out rejected bookings
        $query->whereDoesntHave('approvals', function ($q) {
            $q->where('status', 'reject');
        });

        $bookings = $query->orderBy('tanggal')->orderBy('waktu_mulai')->get();

        return response()->json([
            'status' => 'success',
            'data' => $bookings,
        ]);
    }

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $with = ['satuanKerja', 'rapatRoom', 'rapatRooms', 'zoomAccount', 'approvals', 'documents', 'penanggungJawab', 'pemimpinRapat', 'notulis', 'pembuatBooking'];
        $usePesertaRelation = Schema::hasTable('rapat_booking_pesertas');
        if ($usePesertaRelation) {
            $with[] = 'peserta';
        }

        $query = RapatBooking::with($with);
        if ($usePesertaRelation) {
            $query->withCount('peserta as jumlah_peserta_relasi');
        }

        if ($request->filled('satuan_kerja_kode')) {
            $query->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->filled('jenis_rapat')) {
            $query->where('jenis_rapat', $request->jenis_rapat);
        }

        if ($request->filled('tanggal')) {
            $query->where('tanggal', $request->tanggal);
        }

        $tahunParam = $request->filled('tahun') ? $request->tahun : ($request->filled('year') ? $request->year : null);
        $bulanParam = $request->filled('bulan') ? $request->bulan : ($request->filled('month') ? $request->month : null);

        if ($tahunParam && $tahunParam !== 'all' && $bulanParam && $bulanParam !== 'all') {
            $startOfMonth = Carbon::create((int) $tahunParam, (int) $bulanParam, 1)->startOfMonth()->toDateString();
            $endOfMonth = Carbon::create((int) $tahunParam, (int) $bulanParam, 1)->endOfMonth()->toDateString();
            $query->where('tanggal', '<=', $endOfMonth)
                ->whereRaw('COALESCE(tanggal_selesai, tanggal) >= ?', [$startOfMonth]);
        } else {
            if ($tahunParam && $tahunParam !== 'all') {
                $query->whereYear('tanggal', $tahunParam);
            }

            if ($bulanParam && $bulanParam !== 'all') {
                $query->whereMonth('tanggal', $bulanParam);
            }
        }

        if ($request->filled('status')) {
            $statusVal = $request->status;
            if (is_array($statusVal)) {
                $query->whereIn('status', $statusVal);
            } elseif (str_contains($statusVal, ',')) {
                $statuses = array_filter(array_map('trim', explode(',', $statusVal)));
                $query->whereIn('status', $statuses);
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

        $perPage = $request->query('per_page', $request->query('limit', 10));
        $bookings = $query->latest()->paginate($perPage);

        foreach ($bookings as $booking) {
            $jumlahTabel = (int) ($booking->jumlah_peserta ?? 0);
            if ($usePesertaRelation) {
                $jumlahRelasi = (int) ($booking->jumlah_peserta_relasi ?? 0);
                $booking->jumlah_peserta = $jumlahRelasi;
            } else {
                $booking->jumlah_peserta = $jumlahTabel;
            }
            if (! $booking->relationLoaded('peserta')) {
                $booking->setRelation('peserta', collect());
            }
        }

        // Summary counts by status (respects satker, tahun, bulan, jenis_rapat, tanggal, search)
        $summaryQuery = RapatBooking::query();

        if ($request->filled('satuan_kerja_kode')) {
            $summaryQuery->where('satuan_kerja_kode', $request->satuan_kerja_kode);
        }

        if ($request->filled('jenis_rapat')) {
            $summaryQuery->where('jenis_rapat', $request->jenis_rapat);
        }

        if ($request->filled('tanggal')) {
            $summaryQuery->where('tanggal', $request->tanggal);
        }

        if ($tahunParam && $tahunParam !== 'all' && $bulanParam && $bulanParam !== 'all') {
            $startOfMonth = Carbon::create((int) $tahunParam, (int) $bulanParam, 1)->startOfMonth()->toDateString();
            $endOfMonth = Carbon::create((int) $tahunParam, (int) $bulanParam, 1)->endOfMonth()->toDateString();
            $summaryQuery->where('tanggal', '<=', $endOfMonth)
                ->whereRaw('COALESCE(tanggal_selesai, tanggal) >= ?', [$startOfMonth]);
        } else {
            if ($tahunParam && $tahunParam !== 'all') {
                $summaryQuery->whereYear('tanggal', $tahunParam);
            }

            if ($bulanParam && $bulanParam !== 'all') {
                $summaryQuery->whereMonth('tanggal', $bulanParam);
            }
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $summaryQuery->where(function ($q) use ($search) {
                $q->where('nama_kegiatan', 'like', "%{$search}%")
                    ->orWhere('penanggung_jawab_nip_baru', 'like', "%{$search}%")
                    ->orWhereHas('penanggungJawab', function ($pq) use ($search) {
                        $pq->where('nama', 'like', "%{$search}%")
                            ->orWhere('nama_gelar', 'like', "%{$search}%");
                    });
            });
        }

        $statusCounts = (clone $summaryQuery)
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status')
            ->toArray();

        $summary = [
            'total' => array_sum($statusCounts),
            'draf' => (int) ($statusCounts[RapatBooking::STATUS_DRAF] ?? 0),
            'menunggu_approval' => (int) ($statusCounts[RapatBooking::STATUS_MENUNGGU_APPROVAL] ?? 0),
            'disetujui' => (int) ($statusCounts[RapatBooking::STATUS_DISETUJUI] ?? 0),
            'ditolak' => (int) ($statusCounts[RapatBooking::STATUS_DITOLAK] ?? 0),
            'dokumentasi' => (int) ($statusCounts[RapatBooking::STATUS_DOKUMENTASI] ?? 0),
            'tindak_lanjut' => (int) ($statusCounts[RapatBooking::STATUS_TINDAK_LANJUT] ?? 0),
            'selesai' => (int) ($statusCounts[RapatBooking::STATUS_SELESAI] ?? 0),
        ];

        return response()->json([
            'status' => 'success',
            'data' => $bookings,
            'summary' => $summary,
        ]);
    }

    private function findBookingByIdOrSlug(string $identifier, array $with = [])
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

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'satuan_kerja_kode' => 'required|exists:satuan_kerjas,kode',
            'jenis_rapat' => 'required|in:online,offline,hybrid',
            'nama_kegiatan' => 'required|string|max:200',
            'tanggal' => 'required|date',
            'tanggal_selesai' => 'nullable|date|after_or_equal:tanggal',
            'waktu_mulai' => 'required',
            'waktu_selesai' => 'required',
            'rapat_room_id' => 'nullable|exists:rapat_rooms,id',
            'rapat_room_ids' => 'nullable|array|max:2',
            'rapat_room_ids.*' => 'integer|exists:rapat_rooms,id',
            'zoom_account_id' => 'nullable|exists:zoom_accounts,id',
            'penanggung_jawab_nip_baru' => 'required|exists:pegawais,nip_baru',
            'pemimpin_rapat_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'notulis_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'jumlah_peserta' => 'nullable|integer',
            'snack_corner' => 'nullable|boolean',
            'snack_box' => 'nullable|boolean',
            'kopi_teh' => 'nullable|boolean',
            'jumlah_konsumsi' => 'nullable|integer',
            'catatan' => 'nullable|string',
            'peserta' => 'nullable|array',
            'peserta.*.kategori' => 'required_with:peserta|in:bps,stakeholder,non_bps',
            'peserta.*.nama' => 'required_with:peserta|string|max:255',
            'peserta.*.nip_baru' => 'nullable|string|max:50',
            'peserta.*.jabatan' => 'nullable|string|max:255',
            'peserta.*.satker' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        $roomCheck = $this->resolveAndValidateRoomIds(
            $request->all(),
            $request->input('satuan_kerja_kode'),
            (string) $request->input('jenis_rapat', 'online')
        );
        if (! $roomCheck['valid']) {
            return response()->json([
                'status' => 'error',
                'message' => $roomCheck['message'],
            ], 422);
        }

        $data = $request->except(['rapat_room_ids']);
        $resolvedRoomIds = $roomCheck['room_ids'];
        $data['rapat_room_id'] = $resolvedRoomIds[0] ?? null;

        if (empty($data['tanggal_selesai'])) {
            $data['tanggal_selesai'] = $data['tanggal'];
        }

        // Sanitize integer and boolean fields from empty strings
        $intFields = ['jumlah_peserta', 'jumlah_konsumsi', 'rapat_room_id', 'zoom_account_id'];
        foreach ($intFields as $field) {
            if (isset($data[$field]) && $data[$field] === '') {
                $data[$field] = null;
            }
        }

        $boolFields = ['snack_corner', 'snack_box', 'kopi_teh'];
        foreach ($boolFields as $field) {
            if (isset($data[$field]) && $data[$field] === '') {
                $data[$field] = false;
            }
        }

        $rawPeserta = isset($data['peserta']) && is_array($data['peserta']) ? array_values($data['peserta']) : [];
        $data['jumlah_peserta'] = count($rawPeserta);

        $data['slug'] = Str::uuid();
        $data['status'] = RapatBooking::STATUS_DRAF;
        $data['created_by_email'] = $request->user()?->email;
        $data['pembuat_booking_nip_baru'] = $request->user()?->pegawai?->nip_baru ?? $request->user()?->nip_baru;

        DB::beginTransaction();
        try {
            $booking = RapatBooking::create($data);

            if (Schema::hasTable('rapat_booking_rooms')) {
                $booking->rapatRooms()->sync($resolvedRoomIds);
            }

            if (count($rawPeserta) > 0 && Schema::hasTable('rapat_booking_pesertas')) {
                $now = now();
                $rows = [];
                foreach ($rawPeserta as $p) {
                    $rows[] = [
                        'rapat_booking_id' => $booking->id,
                        'kategori' => in_array($p['kategori'] ?? null, ['bps', 'stakeholder', 'non_bps'], true) ? $p['kategori'] : (Str::length((string) ($p['nip_baru'] ?? '')) >= 14 ? 'bps' : 'non_bps'),
                        'nip_baru' => isset($p['nip_baru']) && trim((string) $p['nip_baru']) !== '' ? trim((string) $p['nip_baru']) : null,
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

            DB::commit();

            $responseData = clone $booking;
            if (Schema::hasTable('rapat_booking_rooms')) {
                $responseData->loadMissing(['rapatRoom', 'rapatRooms']);
            }
            if (Schema::hasTable('rapat_booking_pesertas')) {
                $responseData = $booking->loadMissing(['peserta', 'rapatRoom', 'rapatRooms']);
            } else {
                $responseData->setRelation('peserta', collect());
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Booking created successfully',
                'data' => $responseData,
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Gagal membuat booking rapat: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $booking = $this->findBookingByIdOrSlug($id, ['satuanKerja', 'rapatRoom', 'rapatRooms', 'zoomAccount', 'approvals', 'documents', 'penanggungJawab', 'pemimpinRapat', 'notulis', 'tindakLanjut', 'pembuatBooking', 'peserta']);

        if (! $booking) {
            return response()->json([
                'status' => 'error',
                'message' => 'Booking not found',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $booking,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $booking = $this->findBookingByIdOrSlug($id);

        if (! $booking) {
            return response()->json([
                'status' => 'error',
                'message' => 'Booking not found',
            ], 404);
        }

        if (! $this->canEditBooking($request->user(), $booking)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akses ditolak',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'satuan_kerja_kode' => 'nullable|exists:satuan_kerjas,kode',
            'jenis_rapat' => 'nullable|in:online,offline,hybrid',
            'nama_kegiatan' => 'nullable|string|max:200',
            'tanggal' => 'nullable|date',
            'tanggal_selesai' => 'nullable|date|after_or_equal:tanggal',
            'waktu_mulai' => 'nullable',
            'waktu_selesai' => 'nullable',
            'rapat_room_id' => 'nullable|exists:rapat_rooms,id',
            'rapat_room_ids' => 'nullable|array|max:2',
            'rapat_room_ids.*' => 'integer|exists:rapat_rooms,id',
            'zoom_account_id' => 'nullable|exists:zoom_accounts,id',
            'penanggung_jawab_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'pemimpin_rapat_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'notulis_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'jumlah_peserta' => 'nullable|integer',
            'snack_corner' => 'nullable|boolean',
            'snack_box' => 'nullable|boolean',
            'kopi_teh' => 'nullable|boolean',
            'jumlah_konsumsi' => 'nullable|integer',
            'catatan' => 'nullable|string',
            'peserta' => 'nullable|array',
            'peserta.*.kategori' => 'required_with:peserta|in:bps,stakeholder,non_bps',
            'peserta.*.nama' => 'required_with:peserta|string|max:255',
            'peserta.*.nip_baru' => 'nullable|string|max:50',
            'peserta.*.jabatan' => 'nullable|string|max:255',
            'peserta.*.satker' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $request->except(['rapat_room_ids']);
        $targetJenis = (string) ($request->input('jenis_rapat') ?? $booking->jenis_rapat ?? 'online');
        $targetSatker = $request->input('satuan_kerja_kode') ?? $booking->satuan_kerja_kode;
        $shouldSyncRooms = $request->has('rapat_room_ids') || $request->has('rapat_room_id') || $targetJenis === 'online';
        $resolvedRoomIds = [];

        if ($shouldSyncRooms) {
            $roomCheck = $this->resolveAndValidateRoomIds($request->all(), $targetSatker, $targetJenis);
            if (! $roomCheck['valid']) {
                return response()->json([
                    'status' => 'error',
                    'message' => $roomCheck['message'],
                ], 422);
            }
            $resolvedRoomIds = $roomCheck['room_ids'];
            $data['rapat_room_id'] = $resolvedRoomIds[0] ?? null;
        }

        if (isset($data['tanggal']) && empty($data['tanggal_selesai'])) {
            $data['tanggal_selesai'] = $data['tanggal'];
        }

        // Sanitize integer and boolean fields from empty strings
        $intFields = ['jumlah_peserta', 'jumlah_konsumsi', 'rapat_room_id', 'zoom_account_id'];
        foreach ($intFields as $field) {
            if (isset($data[$field]) && $data[$field] === '') {
                $data[$field] = null;
            }
        }

        $boolFields = ['snack_corner', 'snack_box', 'kopi_teh'];
        foreach ($boolFields as $field) {
            if (isset($data[$field]) && $data[$field] === '') {
                $data[$field] = false;
            }
        }

        $rawPeserta = isset($data['peserta']) && is_array($data['peserta']) ? array_values($data['peserta']) : null;
        if (is_array($rawPeserta)) {
            $data['jumlah_peserta'] = count($rawPeserta);
        }

        DB::beginTransaction();
        try {
            $booking->update($data);

            if ($shouldSyncRooms && Schema::hasTable('rapat_booking_rooms')) {
                $booking->rapatRooms()->sync($resolvedRoomIds);
            }

            if (is_array($rawPeserta) && Schema::hasTable('rapat_booking_pesertas')) {
                $booking->peserta()->delete();

                if (count($rawPeserta) > 0) {
                    $now = now();
                    $rows = [];
                    foreach ($rawPeserta as $p) {
                        $rows[] = [
                            'rapat_booking_id' => $booking->id,
                            'kategori' => in_array($p['kategori'] ?? null, ['bps', 'stakeholder', 'non_bps'], true) ? $p['kategori'] : (Str::length((string) ($p['nip_baru'] ?? '')) >= 14 ? 'bps' : 'non_bps'),
                            'nip_baru' => isset($p['nip_baru']) && trim((string) $p['nip_baru']) !== '' ? trim((string) $p['nip_baru']) : null,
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

            DB::commit();

            $responseData = $booking;
            if (Schema::hasTable('rapat_booking_pesertas')) {
                $responseData = $booking->loadMissing(['peserta', 'rapatRoom', 'rapatRooms']);
            } else {
                $responseData->setRelation('peserta', $booking->peserta ?? collect());
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Booking updated successfully',
                'data' => $responseData,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Gagal memperbarui booking rapat: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $booking = $this->findBookingByIdOrSlug($id);

        if (! $booking) {
            return response()->json([
                'status' => 'error',
                'message' => 'Booking not found',
            ], 404);
        }

        if (! $this->canDeleteBooking(request()->user(), $booking)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akses ditolak',
            ], 403);
        }

        $booking->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Booking deleted successfully',
        ]);
    }

    /**
     * Verify booking by operator TI or operator umum.
     */
    public function verify(Request $request, string $id)
    {
        $booking = $this->findBookingByIdOrSlug($id);

        if (! $booking) {
            return response()->json([
                'status' => 'error',
                'message' => 'Booking not found',
            ], 404);
        }

        $user = $request->user();
        $isOperatorTI = RoleGroups::hasGroup($user, 'rapat_operator_ti');
        $isOperatorUmum = RoleGroups::hasGroup($user, 'rapat_operator_umum');

        if (! $isOperatorTI && ! $isOperatorUmum) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akses ditolak. Hanya operator TI atau operator umum yang dapat memverifikasi.',
            ], 403);
        }

        $existingApprovals = RapatApproval::where('rapat_booking_id', $booking->id)->get();
        $tiAlreadyApproved = $existingApprovals->contains(
            fn ($a) => strtolower((string) $a->jenis_approval) === 'ti' && strtolower((string) $a->status) === 'approve'
        );
        $umumAlreadyApproved = $existingApprovals->contains(
            fn ($a) => strtolower((string) $a->jenis_approval) === 'umum' && strtolower((string) $a->status) === 'approve'
        );

        $jenisLower = strtolower((string) $booking->jenis_rapat);
        $hasPendingTi = $isOperatorTI && in_array($jenisLower, ['online', 'hybrid'], true) && ! $tiAlreadyApproved;
        $hasPendingUmum = $isOperatorUmum && in_array($jenisLower, ['offline', 'hybrid'], true) && ! $umumAlreadyApproved;

        $isStandardVerifiableStatus = in_array($booking->status, [
            RapatBooking::STATUS_DRAF,
            RapatBooking::STATUS_DITOLAK,
            RapatBooking::STATUS_MENUNGGU_APPROVAL,
        ], true);

        if (! $isStandardVerifiableStatus && ! ($booking->status !== RapatBooking::STATUS_SELESAI && ($hasPendingTi || $hasPendingUmum))) {
            return response()->json([
                'status' => 'error',
                'message' => 'Booking tidak dapat diverifikasi pada status saat ini ('.$booking->status.')',
            ], 422);
        }

        $validator = Validator::make($request->all(), [
            'action' => 'required|in:approve,reject',
            'catatan' => 'nullable|string',
            'zoom_link' => 'nullable|url',
            'zoom_account_id' => 'nullable|exists:zoom_accounts,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $action = $request->action;
        $catatan = $request->catatan;

        DB::beginTransaction();
        try {
            $needsTi = in_array($jenisLower, ['online', 'hybrid'], true);
            $needsUmum = in_array($jenisLower, ['offline', 'hybrid'], true);

            if ($isOperatorTI && $needsTi) {
                // Operator TI / Admin / Superadmin: cek ketersediaan Zoom untuk rapat online & hybrid
                if ($request->zoom_account_id) {
                    $booking->zoom_account_id = $request->zoom_account_id;
                    $booking->save();
                }

                if ($action === 'approve') {
                    if (! $booking->zoom_account_id) {
                        DB::rollBack();

                        return response()->json([
                            'status' => 'error',
                            'message' => 'Akun Zoom belum dipilih. Tidak dapat approve.',
                        ], 422);
                    }

                    // Cek apakah akun Zoom tersedia pada tanggal dan rentang waktu tersebut
                    $bookingStartDate = $booking->tanggal;
                    $bookingEndDate = $booking->tanggal_selesai ?? $bookingStartDate;

                    $zoomConflict = RapatBooking::where('zoom_account_id', $booking->zoom_account_id)
                        ->where('id', '!=', $booking->id)
                        ->where('status', '!=', RapatBooking::STATUS_DITOLAK)
                        ->where('tanggal', '<=', $bookingEndDate)
                        ->whereRaw('COALESCE(tanggal_selesai, tanggal) >= ?', [$bookingStartDate])
                        ->where(function ($q) use ($booking) {
                            $q->where(function ($q2) use ($booking) {
                                $q2->where('waktu_mulai', '<', $booking->waktu_selesai)
                                    ->where('waktu_selesai', '>', $booking->waktu_mulai);
                            });
                        })
                        ->whereDoesntHave('approvals', function ($q) {
                            $q->where('jenis_approval', 'ti')->where('status', 'reject');
                        })
                        ->exists();

                    if ($zoomConflict) {
                        DB::rollBack();

                        return response()->json([
                            'status' => 'error',
                            'message' => 'Akun Zoom tidak tersedia pada waktu tersebut karena bertabrakan dengan jadwal rapat lain.',
                        ], 422);
                    }

                    // Simpan link Zoom jika diisi
                    if ($request->zoom_link) {
                        $booking->zoom_link = $request->zoom_link;
                        $booking->save();
                    }
                }

                // Buat atau perbarui approval TI
                RapatApproval::updateOrCreate(
                    ['rapat_booking_id' => $booking->id, 'jenis_approval' => 'ti'],
                    [
                        'approved_by' => $user->id,
                        'status' => $action === 'approve' ? 'approve' : 'reject',
                        'approved_at' => now(),
                        'catatan' => $catatan,
                    ]
                );
            }

            if ($isOperatorUmum && $needsUmum) {
                // Operator Umum / Admin / Superadmin: cek ketersediaan seluruh ruangan (1 kali approve untuk semua ruangan)
                if ($action === 'approve') {
                    $bookingRoomIds = $booking->getResolvedRoomIds();
                    if (empty($bookingRoomIds)) {
                        DB::rollBack();

                        return response()->json([
                            'status' => 'error',
                            'message' => 'Ruangan belum dipilih. Tidak dapat approve.',
                        ], 422);
                    }

                    $bookingStartDate = $booking->tanggal;
                    $bookingEndDate = $booking->tanggal_selesai ?? $bookingStartDate;

                    $conflictingRoom = $this->findConflictingRoomName(
                        $bookingRoomIds,
                        $bookingStartDate,
                        $bookingEndDate,
                        (string) $booking->waktu_mulai,
                        (string) $booking->waktu_selesai,
                        $booking->id
                    );

                    if ($conflictingRoom) {
                        DB::rollBack();

                        return response()->json([
                            'status' => 'error',
                            'message' => "Ruangan {$conflictingRoom} tidak tersedia pada waktu tersebut karena bertabrakan dengan jadwal rapat lain.",
                        ], 422);
                    }
                }

                // Buat atau perbarui approval Umum
                RapatApproval::updateOrCreate(
                    ['rapat_booking_id' => $booking->id, 'jenis_approval' => 'umum'],
                    [
                        'approved_by' => $user->id,
                        'status' => $action === 'approve' ? 'approve' : 'reject',
                        'approved_at' => now(),
                        'catatan' => $catatan,
                    ]
                );
            }

            // Check approval status based on jenis_rapat
            $tiApproval = RapatApproval::where('rapat_booking_id', $booking->id)->where('jenis_approval', 'ti')->first();
            $umumApproval = RapatApproval::where('rapat_booking_id', $booking->id)->where('jenis_approval', 'umum')->first();

            $tiApproved = $tiApproval && $tiApproval->status === 'approve';
            $umumApproved = $umumApproval && $umumApproval->status === 'approve';
            $anyRejected = ($tiApproval && $tiApproval->status === 'reject') || ($umumApproval && $umumApproval->status === 'reject');

            if ($anyRejected) {
                $booking->status = RapatBooking::STATUS_DITOLAK;
                $booking->save();
            } else {
                $needsTi = in_array($booking->jenis_rapat, ['online', 'hybrid'], true);
                $needsUmum = in_array($booking->jenis_rapat, ['offline', 'hybrid'], true);

                $tiDone = ! $needsTi || $tiApproved;
                $umumDone = ! $needsUmum || $umumApproved;

                if ($tiDone && $umumDone) {
                    $booking->status = RapatBooking::STATUS_DISETUJUI;
                    $booking->save();
                } elseif ($tiApproved || $umumApproved) {
                    $booking->status = RapatBooking::STATUS_MENUNGGU_APPROVAL;
                    $booking->save();
                }
            }

            DB::commit();

            $message = $action === 'approve' ? 'Booking berhasil diverifikasi' : 'Booking ditolak';
            if ($booking->status === RapatBooking::STATUS_DISETUJUI) {
                $message = 'Booking berhasil diverifikasi. Status: disetujui.';
            } elseif ($booking->status === RapatBooking::STATUS_DITOLAK) {
                $message = 'Booking ditolak. Dapat diajukan kembali dengan perubahan.';
            }

            return response()->json([
                'status' => 'success',
                'message' => $message,
                'data' => $booking->load(['approvals', 'zoomAccount', 'rapatRoom']),
            ]);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Gagal memverifikasi: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Submit documents for a verified booking.
     */
    public function submit(Request $request, string $id)
    {
        $booking = $this->findBookingByIdOrSlug($id, ['documents']);

        if (! $booking) {
            return response()->json([
                'status' => 'error',
                'message' => 'Booking not found',
            ], 404);
        }

        $user = $request->user();
        if (! $this->canSubmitDokumen($user, $booking)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya pembuat booking, notulis, atau penanggung jawab rapat yang dapat submit dokumen.',
            ], 403);
        }

        if ($booking->status !== RapatBooking::STATUS_DISETUJUI
            && $booking->status !== RapatBooking::STATUS_DOKUMENTASI
            && $booking->status !== RapatBooking::STATUS_TINDAK_LANJUT) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya booking dengan status disetujui, dokumentasi, atau tindak lanjut yang dapat disubmit.',
            ], 422);
        }

        $uploaderEmail = (string) ($user->email ?? '');
        if ($uploaderEmail === '') {
            return response()->json([
                'status' => 'error',
                'message' => 'User tidak valid.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'notulensi' => 'nullable|string',
            'status_tindak_lanjut' => 'nullable|in:selesai,proses',
            'tindak_lanjut' => 'nullable|array',
            'tindak_lanjut.*.uraian' => 'required_with:tindak_lanjut|string',
            'tindak_lanjut.*.penanggung_jawab_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'tindak_lanjut.*.penanggung_jawab_nama' => 'nullable|string',
            'tindak_lanjut.*.penanggung_jawab' => 'nullable|string',
            'tindak_lanjut.*.status' => 'nullable|in:draft,proses,selesai',
            'undangan' => 'nullable|file|mimes:pdf|max:3072',
            'daftar_hadir' => 'nullable|file|mimes:pdf|max:3072',
            'notulensi_file' => 'nullable|file|mimes:pdf|max:3072',
            'dokumentasi' => 'nullable|array',
            'dokumentasi.*' => 'file|mimes:pdf|max:3072',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $tanggalRapat = $booking->tanggal
            ? (is_string($booking->tanggal) ? Carbon::parse($booking->tanggal) : $booking->tanggal)
            : now();
        $tahun = $tanggalRapat->format('Y');
        $bulan = $tanggalRapat->format('m');
        $folderBase = "rapat/{$tahun}/{$bulan}/{$booking->id}";

        DB::beginTransaction();
        try {
            // Update notulen in booking if provided
            if ($request->filled('notulensi')) {
                $booking->notulen_content = $request->notulensi;
                $booking->save();
            }

            // Handle file uploads via UploaderStorageService
            $uploader = app(\App\Services\UploaderStorageService::class);
            $satkerKode = $booking->satuan_kerja_kode ?: '0000';
            $prefix = "rapat-{$booking->id}";

            if ($request->hasFile('undangan')) {
                $file = $request->file('undangan');
                $stored = $uploader->upload($file, 'rapat/undangan', $satkerKode, $tahun, "{$prefix}-1-undangan.pdf");
                RapatDocument::create([
                    'rapat_booking_id' => $booking->id,
                    'jenis_dokumen' => 'undangan',
                    'file_path' => $stored,
                    'uploaded_by' => $uploaderEmail,
                    'nama_file' => '1-undangan.pdf',
                ]);
            }

            if ($request->hasFile('daftar_hadir')) {
                $file = $request->file('daftar_hadir');
                $stored = $uploader->upload($file, 'rapat/daftar-hadir', $satkerKode, $tahun, "{$prefix}-2-daftar-hadir.pdf");
                RapatDocument::create([
                    'rapat_booking_id' => $booking->id,
                    'jenis_dokumen' => 'daftar_hadir',
                    'file_path' => $stored,
                    'uploaded_by' => $uploaderEmail,
                    'nama_file' => '2-daftar-hadir.pdf',
                ]);
            }

            if ($request->hasFile('notulensi_file')) {
                $file = $request->file('notulensi_file');
                $stored = $uploader->upload($file, 'rapat/notulen', $satkerKode, $tahun, "{$prefix}-3-notulen.pdf");
                RapatDocument::create([
                    'rapat_booking_id' => $booking->id,
                    'jenis_dokumen' => 'notulensi',
                    'file_path' => $stored,
                    'uploaded_by' => $uploaderEmail,
                    'nama_file' => '3-notulen.pdf',
                ]);
            }

            if ($request->hasFile('dokumentasi')) {
                $counter = 1;
                $files = $request->file('dokumentasi');
                foreach ($files as $file) {
                    $nama = '4-dokumentasi'.(count($files) > 1 ? '-'.$counter : '').'.pdf';
                    $stored = $uploader->upload($file, 'rapat/dokumentasi', $satkerKode, $tahun, "{$prefix}-{$nama}");
                    RapatDocument::create([
                        'rapat_booking_id' => $booking->id,
                        'jenis_dokumen' => 'dokumentasi',
                        'file_path' => $stored,
                        'uploaded_by' => $uploaderEmail,
                        'nama_file' => $nama,
                    ]);
                    $counter++;
                }
            }

            // Handle tindak lanjut
            if ($request->has('tindak_lanjut') && is_array($request->tindak_lanjut)) {
                foreach ($request->tindak_lanjut as $tl) {
                    if (! empty($tl['uraian'])) {
                        $nipBaru = $tl['pic_nip_baru'] ?? $tl['penanggung_jawab_nip_baru'] ?? null;
                        $namaPj = $tl['penanggung_jawab_nama'] ?? $tl['penanggung_jawab'] ?? null;

                        if (empty($namaPj) && ! empty($nipBaru)) {
                            $pegawai = \App\Models\Pegawai::where('nip_baru', $nipBaru)->first();
                            if ($pegawai) {
                                $namaPj = $pegawai->nama_gelar ?? $pegawai->nama;
                            }
                        }

                        $statusIn = $tl['status'] ?? 'proses';
                        if ($statusIn === 'selesai') {
                            $tlStatus = 'selesai';
                        } elseif ($statusIn === 'proses') {
                            $tlStatus = 'sedang';
                        } else {
                            $tlStatus = 'sedang';
                        }
                        $progress = $tlStatus === 'selesai' ? 100 : 0;

                        RapatTindakLanjut::create([
                            'rapat_booking_id' => $booking->id,
                            'uraian' => $tl['uraian'],
                            'pic_nip_baru' => $nipBaru,
                            'status' => $tlStatus,
                            'progress' => $progress,
                            'catatan' => null,
                        ]);
                    }
                }
            }

            // Update status
            $booking->status = $request->status_tindak_lanjut === 'selesai' ? RapatBooking::STATUS_SELESAI : RapatBooking::STATUS_DOKUMENTASI;
            $booking->save();

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Dokumen berhasil disubmit',
                'data' => $booking->load(['documents', 'tindakLanjut']),
            ]);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Gagal submit: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Save submission as draft (files + notulensi + tindak lanjut), but keep booking status unchanged.
     */
    public function saveDraft(Request $request, string $id)
    {
        $booking = $this->findBookingByIdOrSlug($id, ['documents']);

        if (! $booking) {
            return response()->json([
                'status' => 'error',
                'message' => 'Booking not found',
            ], 404);
        }

        $user = $request->user();
        if (! $this->canSubmitDokumen($user, $booking)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya pembuat booking, notulis, atau penanggung jawab rapat yang dapat menyimpan draft.',
            ], 403);
        }

        if (! in_array($booking->status, [
            RapatBooking::STATUS_DISETUJUI,
            RapatBooking::STATUS_DOKUMENTASI,
            RapatBooking::STATUS_TINDAK_LANJUT,
        ], true)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya booking yang sudah disetujui / dokumentasi yang dapat disimpan draft.',
            ], 422);
        }

        $validator = Validator::make($request->all(), [
            'notulensi' => 'nullable|string',
            'tindak_lanjut' => 'nullable|array',
            'tindak_lanjut.*.uraian' => 'required_with:tindak_lanjut|string',
            'tindak_lanjut.*.penanggung_jawab_nip_baru' => 'nullable|exists:pegawais,nip_baru',
            'tindak_lanjut.*.penanggung_jawab_nama' => 'nullable|string',
            'tindak_lanjut.*.penanggung_jawab' => 'nullable|string',
            'tindak_lanjut.*.status' => 'nullable|in:draft,proses,selesai',
            'undangan' => 'nullable|file|mimes:pdf|max:3072',
            'daftar_hadir' => 'nullable|file|mimes:pdf|max:3072',
            'notulensi_file' => 'nullable|file|mimes:pdf|max:3072',
            'dokumentasi' => 'nullable|array',
            'dokumentasi.*' => 'file|mimes:pdf|max:3072',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $uploaderEmail = (string) ($user->email ?? '');
        if ($uploaderEmail === '') {
            return response()->json([
                'status' => 'error',
                'message' => 'User tidak valid.',
            ], 403);
        }

        $tanggalRapat = $booking->tanggal
            ? (is_string($booking->tanggal) ? Carbon::parse($booking->tanggal) : $booking->tanggal)
            : now();
        $tahun = $tanggalRapat->format('Y');
        $bulan = $tanggalRapat->format('m');
        $folderBase = "rapat/{$tahun}/{$bulan}/{$booking->id}";

        DB::beginTransaction();
        try {
            if ($request->filled('notulensi')) {
                $booking->notulen_content = $request->notulensi;
                $booking->save();
            }

            $uploader = app(\App\Services\UploaderStorageService::class);
            $satkerKode = $booking->satuan_kerja_kode ?: '0000';
            $prefix = "rapat-{$booking->id}";

            if ($request->hasFile('undangan')) {
                $file = $request->file('undangan');
                $stored = $uploader->upload($file, 'rapat/undangan', $satkerKode, $tahun, "{$prefix}-1-undangan.pdf");
                RapatDocument::create([
                    'rapat_booking_id' => $booking->id,
                    'jenis_dokumen' => 'undangan',
                    'file_path' => $stored,
                    'uploaded_by' => $uploaderEmail,
                    'nama_file' => '1-undangan.pdf',
                ]);
            }

            if ($request->hasFile('daftar_hadir')) {
                $file = $request->file('daftar_hadir');
                $stored = $uploader->upload($file, 'rapat/daftar-hadir', $satkerKode, $tahun, "{$prefix}-2-daftar-hadir.pdf");
                RapatDocument::create([
                    'rapat_booking_id' => $booking->id,
                    'jenis_dokumen' => 'daftar_hadir',
                    'file_path' => $stored,
                    'uploaded_by' => $uploaderEmail,
                    'nama_file' => '2-daftar-hadir.pdf',
                ]);
            }

            if ($request->hasFile('notulensi_file')) {
                $file = $request->file('notulensi_file');
                $stored = $uploader->upload($file, 'rapat/notulen', $satkerKode, $tahun, "{$prefix}-3-notulen.pdf");
                RapatDocument::create([
                    'rapat_booking_id' => $booking->id,
                    'jenis_dokumen' => 'notulensi',
                    'file_path' => $stored,
                    'uploaded_by' => $uploaderEmail,
                    'nama_file' => '3-notulen.pdf',
                ]);
            }

            if ($request->hasFile('dokumentasi')) {
                $existingCount = RapatDocument::where('rapat_booking_id', $booking->id)
                    ->where('jenis_dokumen', 'dokumentasi')
                    ->count();
                $counter = $existingCount + 1;
                $files = $request->file('dokumentasi');
                foreach ($files as $file) {
                    $nama = '4-dokumentasi'.(count($files) > 1 ? '-'.$counter : '').'.pdf';
                    $stored = $uploader->upload($file, 'rapat/dokumentasi', $satkerKode, $tahun, "{$prefix}-{$nama}");
                    RapatDocument::create([
                        'rapat_booking_id' => $booking->id,
                        'jenis_dokumen' => 'dokumentasi',
                        'file_path' => $stored,
                        'uploaded_by' => $uploaderEmail,
                        'nama_file' => $nama,
                    ]);
                    $counter++;
                }
            }

            if ($request->has('tindak_lanjut') && is_array($request->tindak_lanjut)) {
                foreach ($request->tindak_lanjut as $tl) {
                    if (! empty($tl['uraian'])) {
                        $nipBaru = $tl['penanggung_jawab_nip_baru'] ?? null;
                        $namaPj = $tl['penanggung_jawab_nama'] ?? $tl['penanggung_jawab'] ?? null;

                        if (empty($namaPj) && ! empty($nipBaru)) {
                            $pegawai = \App\Models\Pegawai::where('nip_baru', $nipBaru)->first();
                            if ($pegawai) {
                                $namaPj = $pegawai->nama_gelar ?? $pegawai->nama;
                            }
                        }

                        $statusIn = $tl['status'] ?? 'proses';
                        if ($statusIn === 'selesai') {
                            $tlStatus = 'selesai';
                        } elseif ($statusIn === 'proses') {
                            $tlStatus = 'sedang';
                        } else {
                            $tlStatus = 'sedang';
                        }
                        $progress = $tlStatus === 'selesai' ? 100 : 0;

                        RapatTindakLanjut::create([
                            'rapat_booking_id' => $booking->id,
                            'uraian' => $tl['uraian'],
                            'pic_nip_baru' => $nipBaru,
                            'status' => $tlStatus,
                            'progress' => $progress,
                            'catatan' => null,
                        ]);
                    }
                }
            }

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Draft dokumen tersimpan',
                'data' => $booking->load(['documents', 'tindakLanjut']),
            ]);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menyimpan draft: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Download all documents as ZIP.
     */
    public function downloadAll(string $id)
    {
        $booking = $this->findBookingByIdOrSlug($id, ['documents']);

        if (! $booking) {
            return response()->json([
                'status' => 'error',
                'message' => 'Booking not found',
            ], 404);
        }

        if ($booking->status !== RapatBooking::STATUS_DOKUMENTASI && $booking->status !== RapatBooking::STATUS_SELESAI) {
            return response()->json([
                'status' => 'error',
                'message' => 'Dokumen belum tersedia untuk diunduh.',
            ], 422);
        }

        if ($booking->documents->isEmpty()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tidak ada dokumen untuk diunduh.',
            ], 404);
        }

        $zipFilename = 'Rapat_'.Str::slug($booking->nama_kegiatan).'_'.$booking->id.'.zip';
        $zipPath = storage_path('app/temp/'.$zipFilename);

        if (! is_dir(storage_path('app/temp'))) {
            mkdir(storage_path('app/temp'), 0755, true);
        }

        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal membuat file ZIP.',
            ], 500);
        }

        $uploader = app(\App\Services\UploaderStorageService::class);
        $addedFiles = 0;
        foreach ($booking->documents as $doc) {
            $cleanPath = ltrim((string) $doc->file_path, '/\\');
            $fullPath = $uploader->ensureLocalPath($cleanPath);
            if (! $fullPath || ! file_exists($fullPath)) {
                $altPublic = public_path('storage/'.$cleanPath);
                if (file_exists($altPublic)) {
                    $fullPath = $altPublic;
                }
            }

            if ($fullPath && file_exists($fullPath) && is_file($fullPath)) {
                $subFolder = $doc->jenis_dokumen ?: 'dokumen';
                $fileName = $doc->nama_file ?: basename($fullPath);
                $zip->addFile($fullPath, $subFolder.'/'.$fileName);
                $addedFiles++;
            }
        }

        $zip->close();

        if ($addedFiles === 0) {
            if (file_exists($zipPath)) {
                @unlink($zipPath);
            }
            return response()->json([
                'status' => 'error',
                'message' => 'Berkas fisik dokumen tidak ditemukan di penyimpanan server.',
            ], 404);
        }

        return response()->download($zipPath, $zipFilename, [
            'Content-Type' => 'application/zip',
        ])->deleteFileAfterSend(true);
    }
}
