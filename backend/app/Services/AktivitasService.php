<?php

namespace App\Services;

use App\Models\AktivitasKegiatan;
use App\Models\Pegawai;
use App\Models\PerjadinPelaksana;
use App\Models\RapatBooking;
use App\Models\RapatBookingPeserta;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Service penggabungan aktivitas pegawai dari perjalanan dinas, rapat,
 * dan kegiatan lain serta pengelolaan token QR & proxy foto Wawai.
 */
class AktivitasService
{
    /** Status rapat yang dianggap benar-benar akan/sudah berlangsung. */
    private const RAPAT_STATUS = ['disetujui', 'dokumentasi', 'tindak_lanjut', 'selesai'];

    /** Kunci cache untuk peta URL foto pegawai dari API Wawai. */
    public const FOTO_CACHE_KEY = 'aktivitas.foto_map';

    /**
     * Memastikan pegawai memiliki token QR unik untuk akses halaman publik.
     */
    public static function ensureToken(Pegawai $pegawai): string
    {
        if (! $pegawai->aktivitas_token) {
            $pegawai->aktivitas_token = Str::random(32);
            $pegawai->saveQuietly();
        }

        return $pegawai->aktivitas_token;
    }

    /**
     * Memastikan sekumpulan pegawai memiliki token QR dalam satu transaksi database.
     */
    public static function ensureTokensBulk(Collection $pegawais): void
    {
        $missing = $pegawais->filter(fn (Pegawai $p) => empty($p->aktivitas_token));
        if ($missing->isEmpty()) {
            return;
        }

        DB::transaction(function () use ($missing) {
            foreach ($missing as $pegawai) {
                $pegawai->aktivitas_token = Str::random(32);
                $pegawai->saveQuietly();
            }
        });
    }

    /**
     * Mengambil peta nip_baru => foto_url dari API Wawai (di-cache 30 menit).
     */
    public static function getFotoMap(): array
    {
        return Cache::remember(self::FOTO_CACHE_KEY, now()->addMinutes(30), function () {
            $apiKey = config('services.wawai.api_key');
            if (! $apiKey) {
                return [];
            }

            try {
                $url = config('services.wawai.url') ?: 'https://wawai.statapps.dev/api/public/pegawai';
                $response = Http::timeout(15)->acceptJson()->get($url, ['api_key' => $apiKey]);
                $rows = $response->successful() ? ($response->json('raw_data') ?? []) : [];
            } catch (\Throwable $e) {
                Log::warning('Gagal mengambil peta foto pegawai dari API Wawai.', [
                    'error' => $e->getMessage(),
                ]);

                return [];
            }

            $map = [];
            foreach ($rows as $row) {
                if (! empty($row['nip_baru']) && ! empty($row['foto_url'])) {
                    $map[$row['nip_baru']] = preg_replace('/^http:\/\//i', 'https://', $row['foto_url']);
                }
            }

            return $map;
        });
    }

    /**
     * Mengambil konten gambar biner dari URL foto Wawai untuk diteruskan ke browser.
     *
     * @return array{body: string, content_type: string}|null
     */
    public static function fetchFotoBinary(string $url): ?array
    {
        try {
            $response = Http::timeout(15)->get($url);
        } catch (\Throwable $e) {
            Log::warning('Gagal mengunduh berkas foto pegawai dari Wawai.', [
                'url' => $url,
                'error' => $e->getMessage(),
            ]);

            return null;
        }

        if (! $response->successful()) {
            // URL bertanda tangan mungkin kedaluwarsa; hapus cache agar diperbarui di request berikutnya.
            Cache::forget(self::FOTO_CACHE_KEY);

            return null;
        }

        return [
            'body' => $response->body(),
            'content_type' => $response->header('Content-Type') ?: 'image/jpeg',
        ];
    }

    /**
     * Menggabungkan seluruh aktivitas pegawai pada rentang tanggal yang diminta.
     *
     * @param  array<int, string>  $nips
     * @return array<string, array<int, array<string, mixed>>>
     */
    public static function forPegawai(array $nips, Carbon $from, Carbon $to): array
    {
        $result = array_fill_keys($nips, []);
        if (empty($nips)) {
            return $result;
        }

        $startDate = $from->toDateString();
        $endDate = $to->toDateString();

        self::appendPerjalananDinas($result, $nips, $startDate, $endDate);
        self::appendRapat($result, $nips, $startDate, $endDate);
        self::appendKegiatanLain($result, $nips, $startDate, $endDate);

        foreach ($result as $nip => $items) {
            usort(
                $items,
                fn ($a, $b) => [$a['tanggal_mulai'], $a['waktu_mulai'] ?? ''] <=> [$b['tanggal_mulai'], $b['waktu_mulai'] ?? '']
            );
            $result[$nip] = $items;
        }

        return $result;
    }

    /**
     * Memuat aktivitas perjalanan dinas (pelaksana organik pada surat tugas aktif).
     */
    private static function appendPerjalananDinas(array &$result, array $nips, string $startDate, string $endDate): void
    {
        $pelaksanas = PerjadinPelaksana::query()
            ->from('perjadin_surat_tugas_pelaksanas as pl')
            ->join('perjadin_surat_tugas as st', 'st.id', '=', 'pl.surat_tugas_id')
            ->whereIn('pl.nip_nik', $nips)
            ->where('pl.tipe_pelaksana', 'Organik')
            ->where('st.status', true)
            ->whereDate('st.tgl_berangkat', '<=', $endDate)
            ->whereDate('st.tgl_pulang', '>=', $startDate)
            ->get([
                'pl.nip_nik',
                'pl.is_ketua_tim',
                'st.judul',
                'st.sumber_anggaran',
                'st.tgl_berangkat',
                'st.tgl_pulang',
                'st.lokasi_tujuan',
                'st.tujuan_kegiatan',
                'st.no_surat',
            ]);

        foreach ($pelaksanas as $item) {
            $result[$item->nip_nik][] = [
                'tipe' => 'perjalanan_dinas',
                'pembebanan' => trim((string) $item->sumber_anggaran) !== '',
                'judul' => $item->judul,
                'tanggal_mulai' => Carbon::parse($item->tgl_berangkat)->toDateString(),
                'tanggal_selesai' => Carbon::parse($item->tgl_pulang)->toDateString(),
                'waktu_mulai' => null,
                'waktu_selesai' => null,
                'lokasi' => $item->lokasi_tujuan,
                'keterangan' => $item->tujuan_kegiatan,
                'referensi' => $item->no_surat,
                'peran' => $item->is_ketua_tim ? 'Ketua Tim' : null,
            ];
        }
    }

    /**
     * Memuat aktivitas rapat (peserta, penanggung jawab, pemimpin rapat, dan notulis).
     */
    private static function appendRapat(array &$result, array $nips, string $startDate, string $endDate): void
    {
        $peranMap = [];

        $pesertas = RapatBookingPeserta::query()
            ->join('rapat_bookings as rb', 'rb.id', '=', 'rapat_booking_pesertas.rapat_booking_id')
            ->whereIn('rapat_booking_pesertas.nip_baru', $nips)
            ->whereIn('rb.status', self::RAPAT_STATUS)
            ->whereDate('rb.tanggal', '<=', $endDate)
            ->whereRaw('COALESCE(rb.tanggal_selesai, rb.tanggal) >= ?', [$startDate])
            ->get(['rapat_booking_pesertas.rapat_booking_id', 'rapat_booking_pesertas.nip_baru']);

        foreach ($pesertas as $peserta) {
            $peranMap[$peserta->rapat_booking_id][$peserta->nip_baru] = 'Peserta';
        }

        $roleColumns = [
            'penanggung_jawab_nip_baru' => 'Penanggung Jawab',
            'pemimpin_rapat_nip_baru' => 'Pemimpin Rapat',
            'notulis_nip_baru' => 'Notulis',
        ];

        $bookingByRole = RapatBooking::query()
            ->where(function ($query) use ($roleColumns, $nips) {
                foreach (array_keys($roleColumns) as $col) {
                    $query->orWhereIn($col, $nips);
                }
            })
            ->whereIn('status', self::RAPAT_STATUS)
            ->whereDate('tanggal', '<=', $endDate)
            ->whereRaw('COALESCE(tanggal_selesai, tanggal) >= ?', [$startDate])
            ->get(['id', ...array_keys($roleColumns)]);

        foreach ($bookingByRole as $booking) {
            foreach ($roleColumns as $col => $label) {
                if ($booking->$col && in_array($booking->$col, $nips, true)) {
                    $peranMap[$booking->id][$booking->$col] = $label;
                }
            }
        }

        $rapatIds = array_keys($peranMap);
        if (empty($rapatIds)) {
            return;
        }

        $bookings = RapatBooking::query()
            ->select([
                'id',
                'rapat_room_id',
                'nama_kegiatan',
                'tanggal',
                'tanggal_selesai',
                'waktu_mulai',
                'waktu_selesai',
                'jenis_rapat',
                'zoom_link',
                'catatan',
            ])
            ->with(['rapatRoom:id,nama_room', 'rapatRooms:id,nama_room'])
            ->whereIn('id', $rapatIds)
            ->get();

        foreach ($bookings as $booking) {
            $tglMulai = $booking->tanggal->toDateString();
            $tglSelesai = ($booking->tanggal_selesai ?? $booking->tanggal)->toDateString();
            $namaRuangan = $booking->nama_ruangan_lengkap;
            $lokasi = $booking->jenis_rapat === 'online'
                ? 'Online'.($booking->zoom_link ? ' (Zoom)' : '')
                : ($namaRuangan !== '' ? $namaRuangan : null);

            foreach ($peranMap[$booking->id] as $nip => $peran) {
                $result[$nip][] = [
                    'tipe' => 'rapat',
                    'judul' => $booking->nama_kegiatan,
                    'tanggal_mulai' => $tglMulai,
                    'tanggal_selesai' => $tglSelesai,
                    'waktu_mulai' => $booking->waktu_mulai ? substr($booking->waktu_mulai, 0, 5) : null,
                    'waktu_selesai' => $booking->waktu_selesai ? substr($booking->waktu_selesai, 0, 5) : null,
                    'lokasi' => $lokasi,
                    'keterangan' => $booking->catatan,
                    'referensi' => ucfirst((string) $booking->jenis_rapat),
                    'peran' => $peran,
                ];
            }
        }
    }

    /**
     * Memuat kegiatan manual (cuti, WFH, lapangan, pelatihan, lainnya).
     */
    private static function appendKegiatanLain(array &$result, array $nips, string $startDate, string $endDate): void
    {
        $kegiatans = AktivitasKegiatan::query()
            ->select([
                'id',
                'slug',
                'nip_baru',
                'jenis',
                'judul',
                'tanggal_mulai',
                'tanggal_selesai',
                'waktu_mulai',
                'waktu_selesai',
                'lokasi',
                'keterangan',
            ])
            ->whereIn('nip_baru', $nips)
            ->whereDate('tanggal_mulai', '<=', $endDate)
            ->whereDate('tanggal_selesai', '>=', $startDate)
            ->get();

        foreach ($kegiatans as $kegiatan) {
            $result[$kegiatan->nip_baru][] = [
                'tipe' => 'kegiatan',
                'jenis' => $kegiatan->jenis,
                'judul' => $kegiatan->judul,
                'tanggal_mulai' => $kegiatan->tanggal_mulai->toDateString(),
                'tanggal_selesai' => $kegiatan->tanggal_selesai->toDateString(),
                'waktu_mulai' => $kegiatan->waktu_mulai ? substr($kegiatan->waktu_mulai, 0, 5) : null,
                'waktu_selesai' => $kegiatan->waktu_selesai ? substr($kegiatan->waktu_selesai, 0, 5) : null,
                'lokasi' => $kegiatan->lokasi,
                'keterangan' => $kegiatan->keterangan,
                'referensi' => null,
                'peran' => null,
                'id' => $kegiatan->id,
                'slug' => $kegiatan->slug,
            ];
        }
    }
}
