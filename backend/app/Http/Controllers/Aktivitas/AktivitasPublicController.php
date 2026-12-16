<?php

namespace App\Http\Controllers\Aktivitas;

use App\Http\Controllers\Controller;
use App\Models\Pegawai;
use App\Services\AktivitasService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * Controller publik (tanpa login) untuk menampilkan jadwal aktivitas pegawai
 * melalui pemindaian QR Code.
 */
class AktivitasPublicController extends Controller
{
    /** Jumlah hari ke depan (setelah tanggal terpilih) yang ikut ditampilkan. */
    private const AHEAD_DAYS = 30;

    private function findByToken(string $token): ?Pegawai
    {
        return Pegawai::query()
            ->select(['id', 'nama', 'nip_baru', 'jabatan', 'satuan_kerja_kode', 'aktivitas_token', 'foto_url'])
            ->with('satuanKerja:kode,nama')
            ->where('aktivitas_token', $token)
            ->where('status', true)
            ->first();
    }

    private function invalidTokenResponse(): JsonResponse
    {
        return response()->json([
            'status' => 'error',
            'message' => 'QR Code tidak valid atau sudah tidak berlaku.',
        ], 404);
    }

    /**
     * Aktivitas satu pegawai pada tanggal tertentu (default hari ini)
     * beserta jadwal mendatang hingga 30 hari.
     */
    public function show(Request $request, string $token): JsonResponse
    {
        $pegawai = $this->findByToken($token);
        if (! $pegawai) {
            return $this->invalidTokenResponse();
        }

        try {
            $tanggal = $request->filled('tanggal') ? Carbon::parse($request->tanggal)->startOfDay() : Carbon::today();
        } catch (\Throwable $e) {
            $tanggal = Carbon::today();
        }

        // Batasi rentang tahun yang valid agar query tetap aman.
        if ($tanggal->year < 2000 || $tanggal->year > 2100) {
            $tanggal = Carbon::today();
        }

        $nip = $pegawai->nip_baru;
        $dateStr = $tanggal->toDateString();
        $monthStart = $tanggal->copy()->startOfMonth();
        $monthEnd = $tanggal->copy()->endOfMonth();
        $aheadEnd = $tanggal->copy()->addDays(self::AHEAD_DAYS);

        $queryStart = $monthStart->lt($tanggal) ? $monthStart : $tanggal;
        $queryEnd = $monthEnd->gt($aheadEnd) ? $monthEnd : $aheadEnd;

        $items = AktivitasService::forPegawai([$nip], $queryStart, $queryEnd)[$nip] ?? [];

        $padaTanggal = array_values(array_filter(
            $items,
            fn ($item) => $item['tanggal_mulai'] <= $dateStr && $item['tanggal_selesai'] >= $dateStr
        ));
        $setelahnya = array_values(array_filter(
            $items,
            fn ($item) => $item['tanggal_mulai'] > $dateStr && $item['tanggal_mulai'] <= $aheadEnd->toDateString()
        ));
        $monthStartStr = $monthStart->toDateString();
        $monthEndStr = $monthEnd->toDateString();
        $bulanIni = array_values(array_filter(
            $items,
            fn ($item) => $item['tanggal_mulai'] <= $monthEndStr && $item['tanggal_selesai'] >= $monthStartStr
        ));

        return response()->json([
            'status' => 'success',
            'message' => 'Data aktivitas publik berhasil dimuat.',
            'data' => [
                'pegawai' => [
                    'nama' => $pegawai->nama,
                    'nip_baru' => $pegawai->nip_baru,
                    'jabatan' => $pegawai->jabatan,
                    'foto_url' => $pegawai->foto_url ? preg_replace('/^http:\/\//i', 'https://', $pegawai->foto_url) : null,
                    'punya_foto' => ! empty($pegawai->foto_url) || isset(AktivitasService::getFotoMap()[$pegawai->nip_baru]),
                    'satuan_kerja' => $pegawai->satuanKerja?->nama,
                ],
                'tanggal' => $dateStr,
                'bulan_label' => $tanggal->copy()->locale('id')->translatedFormat('F Y'),
                'pada_tanggal' => $padaTanggal,
                'setelahnya' => $setelahnya,
                'bulan_ini' => $bulanIni,
            ],
        ]);
    }

    /**
     * Meneruskan foto pegawai dari API Wawai untuk menghindari blokir CORP lintas domain.
     */
    public function foto(string $token): Response
    {
        $pegawai = $this->findByToken($token);
        $url = $pegawai ? (AktivitasService::getFotoMap()[$pegawai->nip_baru] ?? null) : null;

        if (! $url) {
            abort(404);
        }

        $binary = AktivitasService::fetchFotoBinary($url);
        if (! $binary) {
            abort(404);
        }

        return response($binary['body'], 200, [
            'Content-Type' => $binary['content_type'],
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    /**
     * Direktori pegawai aktif per satuan kerja untuk navigasi cepat di halaman publik.
     */
    public function direktori(string $token): JsonResponse
    {
        if (! $this->findByToken($token)) {
            return $this->invalidTokenResponse();
        }

        $pegawais = Pegawai::query()
            ->select(['id', 'nama', 'nip_baru', 'jabatan', 'satuan_kerja_kode', 'aktivitas_token'])
            ->with('satuanKerja:kode,nama')
            ->where('status', true)
            ->whereNotNull('nip_baru')
            ->orderBy('nama')
            ->get();

        AktivitasService::ensureTokensBulk($pegawais);
        $fotoMap = AktivitasService::getFotoMap();

        $data = $pegawais->map(fn (Pegawai $pegawai) => [
            'token' => $pegawai->aktivitas_token,
            'nama' => $pegawai->nama,
            'nip_baru' => $pegawai->nip_baru,
            'jabatan' => $pegawai->jabatan,
            'punya_foto' => isset($fotoMap[$pegawai->nip_baru]),
            'satker_kode' => $pegawai->satuan_kerja_kode,
            'satker' => $pegawai->satuanKerja?->nama ?? 'Tanpa Satuan Kerja',
        ])->values();

        return response()->json([
            'status' => 'success',
            'message' => 'Direktori pegawai berhasil dimuat.',
            'data' => $data,
        ]);
    }
}
