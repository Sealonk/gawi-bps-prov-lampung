<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\PerjadinPermohonan;
use App\Services\BMN\BmnNotifikasiService;
use App\Services\Dashboard\DashboardService;
use App\Support\RoleGroups;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Controller: HomeController (Dashboard Controller)
 * 
 * Thin Controller untuk penyajian data statistik, tren, rapat, dan pelaksana hari ini.
 * Standar baris kode: < 150 baris.
 */
class HomeController extends Controller
{
    protected DashboardService $service;

    public function __construct(DashboardService $service)
    {
        $this->service = $service;
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $isSuperadmin = $this->service->isSuperadmin($user);
        $satkerKode = $isSuperadmin ? null : (optional($user->pegawai)->satuan_kerja_kode ?? null);

        $stats = $this->service->getStatsData($satkerKode);
        $chart = $this->service->getChartData(null, $satkerKode);
        $rapatToday = $this->service->getRapatTodayData($satkerKode);
        $travelersToday = $this->service->getTravelersTodayData($satkerKode);

        return response()->json([
            'status' => 'success',
            'data' => [
                'stats' => $stats['data'],
                'chart' => $chart['data'],
                'rapat_today' => $rapatToday['data'],
                'travelers_today' => $travelersToday['data'],
            ],
            'meta' => [
                'stats' => $stats['meta'],
                'chart' => $chart['meta'],
                'rapat_today' => $rapatToday['meta'],
                'travelers_today' => $travelersToday['meta'],
            ],
        ]);
    }

    public function stats(Request $request): JsonResponse
    {
        $user = $request->user();
        $satkerKode = $this->service->isSuperadmin($user) ? null : (optional($user->pegawai)->satuan_kerja_kode ?? null);
        $result = $this->service->getStatsData($satkerKode);

        return response()->json(['status' => 'success', 'data' => $result['data'], 'meta' => $result['meta']]);
    }

    public function chart(Request $request): JsonResponse
    {
        $year = $request->input('year', date('Y'));
        $user = $request->user();
        $satkerKode = $this->service->isSuperadmin($user) ? null : (optional($user->pegawai)->satuan_kerja_kode ?? null);
        $result = $this->service->getChartData($year, $satkerKode);

        return response()->json(['status' => 'success', 'data' => $result['data'], 'meta' => $result['meta']]);
    }

    public function rapatToday(Request $request): JsonResponse
    {
        $user = $request->user();
        $satkerKode = $this->service->isSuperadmin($user) ? null : (optional($user->pegawai)->satuan_kerja_kode ?? null);
        $result = $this->service->getRapatTodayData($satkerKode);

        return response()->json(['status' => 'success', 'data' => $result['data'], 'meta' => $result['meta']]);
    }

    public function travelToday(Request $request): JsonResponse
    {
        $user = $request->user();
        $satkerKode = $this->service->isSuperadmin($user) ? null : (optional($user->pegawai)->satuan_kerja_kode ?? null);
        $result = $this->service->getTravelersTodayData($satkerKode);

        return response()->json(['status' => 'success', 'data' => $result['data'], 'meta' => $result['meta']]);
    }

    public function notifications(Request $request, BmnNotifikasiService $bmnNotifikasi): JsonResponse
    {
        $user = $request->user();
        if (!$user) return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 401);

        $userId = (string) $user->id;
        $userNipBaru = (string) ($user->nip_baru ?? (optional($user->pegawai)->nip_baru ?? ''));
        $roles = $user->roles ? $user->roles->pluck('name')->all() : [];
        $satkerKode = $this->service->isSuperadmin($user) ? null : (optional($user->pegawai)->satuan_kerja_kode ?? ($user->satuan_kerja_kode ?? null));

        $cacheKey = 'dashboard:notifications:v3:user=' . $userId . ':satker=' . (string) ($satkerKode ?? 'all') . ':roles=' . md5(implode('|', array_unique($roles)));
        $result = $this->service->rememberDashboard($cacheKey, 30, function () use ($user, $satkerKode, $userNipBaru) {
            $notifList = [];
            $now = now();
            $isPPK = RoleGroups::hasGroup($user, 'perjadin_ppk');
            $isSDM = RoleGroups::hasGroup($user, 'perjadin_sdm');

            if ($isPPK || $isSDM) {
                $permQuery = PerjadinPermohonan::with(['pembuat', 'suratTugas'])->where('status', 'submit')->whereDoesntHave('suratTugas');
                if ($satkerKode) $permQuery->where('satuan_kerja_kode', $satkerKode);

                foreach ($permQuery->orderByDesc('submitted_at')->limit(100)->get() as $item) {
                    $hasPembebanan = trim((string) ($item->sumber_anggaran ?? '')) !== '' || trim((string) ($item->kode_anggaran ?? '')) !== '';
                    if (($isPPK && !$hasPembebanan) || ($isSDM && $hasPembebanan)) continue;

                    $notifList[] = [
                        'id' => 'permohonan_submit_' . $item->id,
                        'type' => 'permohonan_submit',
                        'title' => 'Permohonan telah diajukan',
                        'message' => 'Permohonan "' . $item->judul . '" diajukan oleh ' . ($item->pembuat?->nama ?? '-') . '.',
                        'targetPath' => '/perjalanan-dinas/permohonan/verify/' . $item->slug,
                        'createdAt' => $item->submitted_at ? Carbon::parse($item->submitted_at)->toIso8601String() : $now->toIso8601String(),
                    ];
                }
            }

            usort($notifList, fn($a, $b) => strcmp((string) ($b['createdAt'] ?? ''), (string) ($a['createdAt'] ?? '')));
            return array_slice($notifList, 0, 100);
        });

        $readSet = array_flip(Cache::get('notifications:read:v1:user:' . $userId, []));
        // Notifikasi BMN di luar cache supaya antrean yang baru diproses langsung hilang
        $semua = [...$result['data'], ...$bmnNotifikasi->untuk($request)];
        usort($semua, fn($a, $b) => strcmp((string) ($b['createdAt'] ?? ''), (string) ($a['createdAt'] ?? '')));
        $notifications = array_values(array_filter($semua, fn($n) => !isset($readSet[(string) ($n['id'] ?? '')])));

        return response()->json([
            'status' => 'success',
            'data' => ['notifications' => $notifications, 'unread_count' => count($notifications)],
            'meta' => $result['meta'],
        ]);
    }

    public function markNotificationRead(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user) return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 401);

        $id = trim((string) $request->input('id', ''));
        if ($id === '') return response()->json(['status' => 'error', 'message' => 'id is required'], 422);

        $readKey = 'notifications:read:v1:user:' . $user->id;
        $ids = Cache::get($readKey, []);
        $ids[] = $id;
        Cache::put($readKey, array_unique($ids), 60 * 60 * 24 * 30);

        return response()->json(['status' => 'success']);
    }

    public function markAllNotificationsRead(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user) return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 401);

        $ids = array_values(array_filter(array_map('trim', (array) $request->input('ids', []))));
        if (!empty($ids)) {
            $readKey = 'notifications:read:v1:user:' . $user->id;
            Cache::put($readKey, array_unique(array_merge(Cache::get($readKey, []), $ids)), 60 * 60 * 24 * 30);
        }

        return response()->json(['status' => 'success']);
    }
}
