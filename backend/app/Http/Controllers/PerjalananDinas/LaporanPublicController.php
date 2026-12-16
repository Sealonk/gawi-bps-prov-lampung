<?php

namespace App\Http\Controllers\PerjalananDinas;

use App\Http\Controllers\Controller;
use App\Http\Controllers\PerjalananDinas\LaporanController;
use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinLaporanFoto;
use App\Models\PerjadinLaporanPublicLink;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinSuratTugas;
use App\Models\TimKerja;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class LaporanPublicController extends Controller
{
    /**
     * Resolve list of Tim Kerja leaders (ketua tim) for the surat tugas' satuan kerja.
     */
    private function getKetuaTimList(?PerjadinSuratTugas $suratTugas): array
    {
        if (! $suratTugas || ! $suratTugas->satuan_kerja_kode) {
            return [];
        }

        return TimKerja::with('ketuaPegawai')
            ->where('satuan_kerja_kode', $suratTugas->satuan_kerja_kode)
            ->whereNotNull('ketua_nip_baru')
            ->where('status', true)
            ->orderBy('nama')
            ->get()
            ->map(function ($tim) {
                return [
                    'tim_id' => $tim->id,
                    'tim_nama' => $tim->nama,
                    'ketua_id' => $tim->ketuaPegawai ? $tim->ketuaPegawai->nip_baru : null,
                    'ketua_nama' => $tim->ketuaPegawai ? $tim->ketuaPegawai->nama : null,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * Cek apakah status laporan sudah terkunci (tidak bisa diedit lewat link publik).
     * Status 'draft' dan 'reject' tetap terbuka untuk pengisian/perbaikan.
     */
    private function isLaporanLocked(?PerjadinLaporan $laporan): bool
    {
        if (! $laporan) {
            return false;
        }

        $status = strtolower((string) $laporan->status_laporan);

        return in_array($status, ['submit', 'submitted', 'approve', 'approved', 'finish', 'selesai'], true);
    }

    /**
     * Ambil catatan perbaikan terbaru dari Operator Keuangan / PPK jika status laporan adalah 'reject'.
     */
    private function getLatestRejectInfo(?PerjadinLaporan $laporan): ?array
    {
        if (! $laporan || strtolower((string) $laporan->status_laporan) !== 'reject') {
            return null;
        }

        $log = DB::table('perjadin_laporan_status_logs')
            ->where('laporan_id', $laporan->id)
            ->where('status', 'reject')
            ->orderByDesc('id')
            ->first();

        if (! $log) {
            return [
                'catatan' => 'Laporan dikembalikan untuk diperbaiki. Silakan periksa kembali kelengkapan laporan dan rincian biaya Anda.',
                'rejected_at' => $laporan->updated_at?->toIso8601String(),
                'rejected_by' => null,
            ];
        }

        $rejectedByName = null;
        if (! empty($log->eksekutor_nip_baru)) {
            $peg = Pegawai::where('nip_baru', $log->eksekutor_nip_baru)->first(['nama', 'nama_gelar']);
            $rejectedByName = $peg?->nama_gelar ?: $peg?->nama;
        }

        return [
            'catatan' => $log->catatan ?: 'Laporan dikembalikan untuk diperbaiki.',
            'rejected_at' => $log->created_at ? Carbon::parse($log->created_at)->toIso8601String() : null,
            'rejected_by' => $rejectedByName,
        ];
    }

    /**
     * Catat perubahan status laporan ke tabel perjadin_laporan_status_logs.
     */
    private function logLaporanStatus(string $laporanId, string $status, ?string $executorNipBaru = null, ?string $catatan = null): void
    {
        $normalized = strtolower(trim($status));
        if (! in_array($normalized, ['create', 'submit', 'approve', 'reject', 'finish'], true)) {
            return;
        }

        $lastStatus = DB::table('perjadin_laporan_status_logs')
            ->where('laporan_id', $laporanId)
            ->orderByDesc('id')
            ->value('status');

        if ($lastStatus === $normalized) {
            return;
        }

        // Pastikan eksekutor_nip_baru valid di tabel pegawais sebelum insert (FK constraint)
        $validNip = null;
        if (! empty($executorNipBaru) && Pegawai::where('nip_baru', $executorNipBaru)->exists()) {
            $validNip = $executorNipBaru;
        }

        DB::table('perjadin_laporan_status_logs')->insert([
            'laporan_id' => $laporanId,
            'status' => $normalized,
            'eksekutor_nip_baru' => $validNip,
            'catatan' => $catatan,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Validasi token dari tabel perjadin_laporan_public_links dan masa berlakunya.
     * Mengembalikan array [$publicLink, $suratTugas, $errorResponse].
     */
    private function resolveActivePublicLink(string $token, array $suratTugasWith = []): array
    {
        $query = PerjadinLaporanPublicLink::query();
        $relations = ['suratTugas'];
        foreach ($suratTugasWith as $rel) {
            $relations[] = 'suratTugas.'.$rel;
        }
        $query->with($relations);

        $publicLink = $query->where('token', $token)->first();

        if (! $publicLink || ! $publicLink->is_active || ! $publicLink->suratTugas) {
            return [null, null, response()->json([
                'status' => 'error',
                'code' => 'invalid',
                'message' => 'Link laporan publik tidak valid atau sudah dinonaktifkan.',
            ], 404)];
        }

        if (! $publicLink->expires_at || $publicLink->expires_at->isPast()) {
            return [null, null, response()->json([
                'status' => 'error',
                'code' => 'expired',
                'message' => 'Masa berlaku link laporan publik ini telah berakhir. Silakan hubungi Admin untuk membuat link baru.',
                'expires_at' => $publicLink->expires_at?->toIso8601String(),
            ], 410)];
        }

        return [$publicLink, $publicLink->suratTugas, null];
    }

    /**
     * Resolusi NIP pembuat laporan yang valid terhadap foreign key pegawais(nip_baru).
     * Mengembalikan null jika seluruh pelaksana adalah Stakeholder/Mitra dan pembuat ST tidak ditemukan di pegawais.
     */
    private function resolveValidPembuatNip(string $nipNik, PerjadinPelaksana $pelaksana, PerjadinSuratTugas $suratTugas): ?string
    {
        $candidates = [];

        if ($nipNik !== '' && strtolower(trim((string) $pelaksana->tipe_pelaksana)) === 'organik') {
            $candidates[] = $nipNik;
        }

        // Fallback ke pelaksana Organik lain pada surat tugas yang sama
        foreach ($suratTugas->pelaksanas ?? [] as $p) {
            if (strtolower(trim((string) $p->tipe_pelaksana)) === 'organik' && ! empty($p->nip_nik)) {
                $candidates[] = trim((string) $p->nip_nik);
            }
        }

        // Fallback ke pembuat surat tugas atau pembuat laporan sebelumnya
        if (! empty($suratTugas->pembuat_nip_baru)) {
            $candidates[] = trim((string) $suratTugas->pembuat_nip_baru);
        }
        if ($suratTugas->laporan && ! empty($suratTugas->laporan->pembuat_laporan_nip_baru)) {
            $candidates[] = trim((string) $suratTugas->laporan->pembuat_laporan_nip_baru);
        }

        $uniqueCandidates = array_values(array_unique(array_filter($candidates)));
        if (empty($uniqueCandidates)) {
            return null;
        }

        $validNips = Pegawai::whereIn('nip_baru', $uniqueCandidates)
            ->pluck('nip_baru')
            ->all();

        foreach ($uniqueCandidates as $candidate) {
            if (in_array($candidate, $validNips, true)) {
                return $candidate;
            }
        }

        return null;
    }

    /**
     * Susun payload lengkap Surat Tugas + Pelaksana + Laporan + Catatan Reject (dipanggil setelah PIN diverifikasi).
     */
    private function buildFullPayload(PerjadinLaporanPublicLink $publicLink, PerjadinSuratTugas $suratTugas): array
    {
        $pelaksanas = $suratTugas->pelaksanas->map(function ($p) {
            $nama = $p->resolveNama();
            $nipNik = $p->nip_nik ?? '-';

            return [
                'id' => $p->id,
                'nama' => $nama,
                'nip_nik' => $nipNik,
                'tipe_pelaksana' => $p->tipe_pelaksana ?? 'Organik',
                'is_ketua_tim' => (bool) $p->is_ketua_tim,
                'status_kehadiran' => (int) ($p->status_kehadiran ?? 0),
                'alasan' => $p->getAlasanTidakBerangkat() ?? '',
            ];
        })->values();

        $laporan = null;
        if ($suratTugas->laporan) {
            $l = $suratTugas->laporan;

            $fotos = $l->fotos->map(function ($f) {
                return [
                    'id' => $f->id,
                    'caption' => $f->caption,
                    'file_path' => $f->file_path,
                ];
            })->values();

            $rincianBiayas = $l->rincianBiayas->map(function ($rb) {
                $existingFiles = [];
                if (! empty($rb->bukti_file)) {
                    $decoded = json_decode($rb->bukti_file, true);
                    if (is_array($decoded)) {
                        $existingFiles = $decoded;
                    } elseif (is_string($rb->bukti_file)) {
                        $existingFiles = [$rb->bukti_file];
                    }
                }

                return [
                    'id' => $rb->id,
                    'pelaksana_id' => $rb->pelaksana_id,
                    'jenis_biaya' => $rb->jenis_biaya,
                    'jumlah' => $rb->jumlah !== null ? (int) $rb->jumlah : null,
                    'satuan' => $rb->satuan !== null ? (float) $rb->satuan : null,
                    'biaya' => (float) $rb->biaya,
                    'keterangan' => $rb->keterangan,
                    'bukti_file' => $rb->bukti_file,
                    'existing_files' => $existingFiles,
                    'status' => (bool) $rb->status,
                ];
            })->values();

            $laporan = [
                'id' => $l->id,
                'slug' => $l->slug,
                'status_laporan' => $l->status_laporan,
                'ketua_tim_nip_baru' => $l->ketua_tim_nip_baru,
                'agenda' => $l->agenda,
                'daftar_pejabat' => $l->daftar_pejabat,
                'file_path' => $l->file_path,
                'file_url' => $l->file_path ? app(\App\Services\UploaderStorageService::class)->fileUrl($l->file_path) : null,
                'file_name' => $l->file_path ? basename($l->file_path) : null,
                'fotos' => $fotos,
                'rincian_biayas' => $rincianBiayas,
            ];
        }

        return [
            'id' => $suratTugas->id,
            'no_surat' => $suratTugas->no_surat,
            'judul' => $suratTugas->judul,
            'tujuan_kegiatan' => $suratTugas->tujuan_kegiatan,
            'lokasi_tujuan' => $suratTugas->lokasi_tujuan,
            'tgl_berangkat' => $suratTugas->tgl_berangkat,
            'tgl_pulang' => $suratTugas->tgl_pulang,
            'sumber_anggaran' => $suratTugas->sumber_anggaran,
            'kode_anggaran' => $suratTugas->kode_anggaran,
            'satuan_kerja_nama' => $suratTugas->satuanKerja?->nama,
            'expires_at' => $publicLink->expires_at?->toIso8601String(),
            'has_pin' => $publicLink->has_pin,
            'is_locked' => $this->isLaporanLocked($suratTugas->laporan),
            'status_laporan' => $suratTugas->laporan?->status_laporan,
            'reject_info' => $this->getLatestRejectInfo($suratTugas->laporan),
            'ketua_tim' => $this->getKetuaTimList($suratTugas),
            'pelaksanas' => $pelaksanas,
            'laporan' => $laporan,
        ];
    }

    /**
     * Get public token status & safe metadata (tidak membocorkan isi laporan sebelum PIN diverifikasi).
     */
    public function show(string $token)
    {
        [$publicLink, $suratTugas, $errorResponse] = $this->resolveActivePublicLink($token, [
            'satuanKerja',
            'laporan',
        ]);

        if ($errorResponse) {
            return $errorResponse;
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'id' => $suratTugas->id,
                'no_surat' => $suratTugas->no_surat,
                'judul' => $suratTugas->judul,
                'tujuan_kegiatan' => $suratTugas->tujuan_kegiatan,
                'lokasi_tujuan' => $suratTugas->lokasi_tujuan,
                'tgl_berangkat' => $suratTugas->tgl_berangkat,
                'tgl_pulang' => $suratTugas->tgl_pulang,
                'satuan_kerja_nama' => $suratTugas->satuanKerja?->nama,
                'expires_at' => $publicLink->expires_at?->toIso8601String(),
                'has_pin' => $publicLink->has_pin,
                'is_locked' => $this->isLaporanLocked($suratTugas->laporan),
                'status_laporan' => $suratTugas->laporan?->status_laporan,
                'reject_info' => $this->getLatestRejectInfo($suratTugas->laporan),
            ],
        ]);
    }

    /**
     * Buat PIN 6 digit pertama kali oleh pelaksana pada link publik.
     */
    public function setupPin(Request $request, string $token)
    {
        $request->validate([
            'pin' => 'required|digits:6',
            'pin_confirmation' => 'required|same:pin',
        ], [
            'pin.required' => 'PIN 6 digit wajib diisi.',
            'pin.digits' => 'PIN harus berupa tepat 6 digit angka.',
            'pin_confirmation.required' => 'Konfirmasi PIN 6 digit wajib diisi.',
            'pin_confirmation.same' => 'Konfirmasi PIN tidak sama dengan PIN yang dimasukkan.',
        ]);

        [$publicLink, $suratTugas, $errorResponse] = $this->resolveActivePublicLink($token, ['laporan']);
        if ($errorResponse) {
            return $errorResponse;
        }

        if ($this->isLaporanLocked($suratTugas->laporan)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan sudah disubmit/disetujui sehingga tidak dapat diubah lagi.',
            ], 422);
        }

        if ($publicLink->has_pin) {
            return response()->json([
                'status' => 'error',
                'code' => 'pin_already_set',
                'message' => 'PIN sudah dibuat sebelumnya. Silakan masukkan PIN 6 digit Anda untuk masuk.',
            ], 409);
        }

        $publicLink->update([
            'pin_hash' => Hash::make($request->input('pin')),
            'pin_set_at' => now(),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'PIN 6 digit berhasil dibuat. Silakan masukkan PIN Anda untuk membuka formulir laporan.',
            'data' => [
                'has_pin' => true,
            ],
        ]);
    }

    /**
     * Verifikasi PIN 6 digit, lalu kembalikan data lengkap Surat Tugas & Laporan (termasuk draft & catatan reject).
     */
    public function verifyPin(Request $request, string $token)
    {
        $request->validate([
            'pin' => 'required|digits:6',
        ], [
            'pin.required' => 'Masukkan PIN 6 digit.',
            'pin.digits' => 'PIN harus berupa tepat 6 digit angka.',
        ]);

        [$publicLink, $suratTugas, $errorResponse] = $this->resolveActivePublicLink($token, [
            'satuanKerja',
            'pelaksanas.pegawai',
            'pelaksanas.mitra',
            'pelaksanas.stakeholder',
            'laporan.fotos',
            'laporan.rincianBiayas',
        ]);

        if ($errorResponse) {
            return $errorResponse;
        }

        if (! $publicLink->has_pin) {
            return response()->json([
                'status' => 'error',
                'code' => 'pin_not_set',
                'message' => 'PIN belum dibuat. Silakan buat PIN 6 digit terlebih dahulu.',
            ], 422);
        }

        $rateKey = 'public_laporan_pin:'.$token.':'.$request->ip();
        if (RateLimiter::tooManyAttempts($rateKey, 10)) {
            $seconds = RateLimiter::availableIn($rateKey);

            return response()->json([
                'status' => 'error',
                'message' => "Terlalu banyak percobaan PIN salah. Silakan coba lagi dalam {$seconds} detik.",
            ], 429);
        }

        if (! Hash::check((string) $request->input('pin'), (string) $publicLink->pin_hash)) {
            RateLimiter::hit($rateKey, 120);

            return response()->json([
                'status' => 'error',
                'message' => 'PIN 6 digit tidak sesuai. Silakan periksa kembali PIN Anda.',
            ], 422);
        }

        RateLimiter::clear($rateKey);

        return response()->json([
            'status' => 'success',
            'message' => 'PIN berhasil diverifikasi.',
            'data' => $this->buildFullPayload($publicLink, $suratTugas),
        ]);
    }

    /**
     * Verify no_surat matches the public token (kompatibilitas mundur).
     */
    public function verifyNoSurat(Request $request, string $token)
    {
        $request->validate([
            'no_surat' => 'required|string|max:100',
        ]);

        [$publicLink, $suratTugas, $errorResponse] = $this->resolveActivePublicLink($token, [
            'satuanKerja',
            'pelaksanas.pegawai',
            'pelaksanas.mitra',
            'pelaksanas.stakeholder',
            'laporan.fotos',
            'laporan.rincianBiayas',
        ]);

        if ($errorResponse) {
            return $errorResponse;
        }

        if (trim($suratTugas->no_surat) !== trim($request->no_surat)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Nomor surat tugas tidak sesuai.',
            ], 422);
        }

        return response()->json([
            'status' => 'success',
            'data' => $this->buildFullPayload($publicLink, $suratTugas),
        ]);
    }

    /**
     * Verify NIP/NIK against pelaksana list.
     */
    public function verify(Request $request, string $token)
    {
        $request->validate([
            'nip_nik' => 'required|string|max:50',
        ]);

        [$publicLink, $suratTugas, $errorResponse] = $this->resolveActivePublicLink($token, [
            'pelaksanas.pegawai',
            'pelaksanas.mitra',
            'pelaksanas.stakeholder',
        ]);

        if ($errorResponse) {
            return $errorResponse;
        }

        $nipNik = trim($request->input('nip_nik'));

        $pelaksana = $suratTugas->pelaksanas->first(function ($p) use ($nipNik) {
            return trim((string) $p->nip_nik) === $nipNik;
        });

        if (! $pelaksana) {
            return response()->json([
                'status' => 'error',
                'message' => 'NIP/NIK tidak terdaftar sebagai pelaksana pada surat tugas ini.',
            ], 403);
        }

        $nama = $pelaksana->resolveNama();

        return response()->json([
            'status' => 'success',
            'message' => 'Verifikasi berhasil.',
            'data' => [
                'pelaksana_id' => $pelaksana->id,
                'nama' => $nama,
                'nip_nik' => $nipNik,
                'tipe_pelaksana' => $pelaksana->tipe_pelaksana,
            ],
        ]);
    }

    /**
     * Submit or update laporan via public link.
     */
    public function submit(Request $request, string $token)
    {
        $request->validate([
            'pin' => 'required|digits:6',
            'nip_nik' => 'nullable|string|max:50',
            'agenda' => 'nullable',
            'daftar_pejabat' => 'nullable',
            'status_laporan' => 'in:draft,submit',
            'ketua_tim_nip_baru' => 'nullable|string|max:50',
            'rincian_biaya' => 'nullable',
            'pelaksana_checklist' => 'nullable',
            'foto_1' => 'nullable|image|max:2048',
            'foto_2' => 'nullable|image|max:2048',
            'foto_3' => 'nullable|image|max:2048',
            'foto_4' => 'nullable|image|max:2048',
            'foto_1_caption' => 'nullable|string|max:255',
            'foto_2_caption' => 'nullable|string|max:255',
            'foto_3_caption' => 'nullable|string|max:255',
            'foto_4_caption' => 'nullable|string|max:255',
            'deleted_foto_ids' => 'nullable',
            'kept_foto_ids' => 'nullable',
            'fotos_meta' => 'nullable',
            'file_laporan' => 'nullable|file|mimes:pdf|max:5120',
        ], [
            'pin.required' => 'PIN 6 digit wajib disertakan untuk menyimpan laporan.',
            'pin.digits' => 'PIN harus berupa tepat 6 digit angka.',
        ]);

        [$publicLink, $suratTugas, $errorResponse] = $this->resolveActivePublicLink($token, [
            'pelaksanas.pegawai',
            'pelaksanas.mitra',
            'pelaksanas.stakeholder',
            'laporan',
        ]);

        if ($errorResponse) {
            return $errorResponse;
        }

        if (! $publicLink->has_pin || ! Hash::check((string) $request->input('pin'), (string) $publicLink->pin_hash)) {
            return response()->json([
                'status' => 'error',
                'message' => 'PIN tidak valid atau sesi verifikasi PIN tidak cocok. Silakan verifikasi ulang PIN Anda.',
            ], 403);
        }

        if ($this->isLaporanLocked($suratTugas->laporan)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan untuk surat tugas ini sedang dalam proses verifikasi / sudah disetujui dan tidak dapat diubah lagi.',
            ], 422);
        }

        $nipNik = trim((string) $request->input('nip_nik', ''));

        $pelaksana = null;
        if ($nipNik !== '') {
            $pelaksana = $suratTugas->pelaksanas->first(function ($p) use ($nipNik) {
                return trim((string) $p->nip_nik) === $nipNik;
            });
        }
        if (! $pelaksana) {
            $pelaksana = $suratTugas->pelaksanas->first();
        }

        if (! $pelaksana) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tidak ada pelaksana pada surat tugas ini.',
            ], 404);
        }

        $nipNik = trim((string) ($pelaksana->nip_nik ?? ''));

        // Resolusi pembuat_laporan_nip_baru yang valid terhadap FK pegawais(nip_baru)
        // (Stakeholder & Mitra tidak terdaftar di tabel pegawais, sehingga fallback ke pelaksana Organik / pembuat ST / null)
        $pembuatNipBaru = $this->resolveValidPembuatNip($nipNik, $pelaksana, $suratTugas);

        // Handle foto files
        for ($i = 1; $i <= 4; $i++) {
            if (! $request->hasFile("foto_{$i}")) {
                $request->request->remove("foto_{$i}");
            }
        }

        $agenda = $request->input('agenda');
        $daftarPejabatInput = $request->input('daftar_pejabat');
        $daftarPejabat = null;
        if ($daftarPejabatInput !== null) {
            $daftarPejabat = json_encode($this->parseDaftarPejabat($daftarPejabatInput));
        }

        $rincianBiayaInput = $request->input('rincian_biaya');
        if (is_string($rincianBiayaInput)) {
            $decoded = json_decode($rincianBiayaInput, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $rincianBiayaInput = $decoded;
            } else {
                $rincianBiayaInput = null;
            }
        }

        $biayaFiles = $request->file('bukti_files', []);

        $laporan = null;

        DB::transaction(function () use ($request, $suratTugas, $pembuatNipBaru, $agenda, $daftarPejabat, $rincianBiayaInput, $biayaFiles, &$laporan) {
            $laporan = PerjadinLaporan::where('surat_tugas_id', $suratTugas->id)->first();

            $data = [
                'agenda' => $agenda,
                'daftar_pejabat' => $daftarPejabat,
                'status_laporan' => $request->input('status_laporan', $laporan ? $laporan->status_laporan : 'draft'),
                'pembuat_laporan_nip_baru' => $pembuatNipBaru,
            ];

            if (! $laporan) {
                $data['surat_tugas_id'] = $suratTugas->id;
            }

            if ($request->filled('ketua_tim_nip_baru')) {
                $data['ketua_tim_nip_baru'] = $request->ketua_tim_nip_baru;
            } elseif (! $laporan && $suratTugas->satuanKerja && $suratTugas->satuanKerja->kepala_nip_baru) {
                $data['ketua_tim_nip_baru'] = $suratTugas->satuanKerja->kepala_nip_baru;
            }

            $isNewlyCreated = false;
            if ($laporan) {
                $laporan->update($data);
            } else {
                $data['slug'] = (string) Str::uuid();
                $laporan = PerjadinLaporan::create($data);
                $isNewlyCreated = true;
            }

            if ($isNewlyCreated) {
                $this->logLaporanStatus($laporan->id, 'create', $pembuatNipBaru);
            }
            if (strtolower((string) ($data['status_laporan'] ?? '')) === 'submit') {
                $this->logLaporanStatus($laporan->id, 'submit', $pembuatNipBaru);
            }

            // Update status kehadiran pelaksana jika dikirim
            if ($request->has('pelaksana_checklist')) {
                $rawChecklist = $request->input('pelaksana_checklist');
                $checklistItems = is_array($rawChecklist)
                    ? $rawChecklist
                    : (json_decode((string) $rawChecklist, true) ?: []);

                foreach ($checklistItems as $chk) {
                    if (is_array($chk) && ! empty($chk['id'])) {
                        $pel = PerjadinPelaksana::where('id', $chk['id'])
                            ->where('surat_tugas_id', $suratTugas->id)
                            ->first();
                        if ($pel) {
                            $pel->status_kehadiran = ! empty($chk['status_kehadiran']) ? 1 : 0;
                            if (isset($chk['alasan'])) {
                                $pel->fillAlasanTidakBerangkat($chk['alasan']);
                            }
                            $pel->save();
                        }
                    }
                }
            }

            // Handle rincian biaya
            if (is_array($rincianBiayaInput)) {
                $hasAnyId = false;
                foreach ($rincianBiayaInput as $checkItem) {
                    if (is_array($checkItem) && ! empty($checkItem['id'])) {
                        $hasAnyId = true;
                        break;
                    }
                }

                if ($hasAnyId) {
                    $existingRincian = $laporan->rincianBiayas()->get()->keyBy('id');
                } else {
                    $existingRincianList = $laporan->rincianBiayas()->orderBy('id')->get()->values();
                }

                $processedIds = [];

                foreach ($rincianBiayaInput as $loopIndex => $item) {
                    if (! is_array($item)) {
                        continue;
                    }

                    $pelaksanaId = $item['pelaksana_id'] ?? null;
                    $rincianId = $item['id'] ?? null;

                    $jumlah = isset($item['jumlah']) ? (int) $item['jumlah'] : 0;
                    $satuan = 0;
                    if (isset($item['satuan'])) {
                        $satuan = (float) $item['satuan'];
                    }

                    $total = 0;
                    if ($jumlah > 0 && $satuan > 0) {
                        $total = $jumlah * $satuan;
                    } elseif (isset($item['total'])) {
                        $total = (float) $item['total'];
                    } elseif (isset($item['biaya'])) {
                        $total = (float) $item['biaya'];
                    }

                    $jenis = $item['jenis'] ?? ($item['jenis_biaya'] ?? null);

                    if (! $pelaksanaId || $total <= 0) {
                        continue;
                    }

                    if ($hasAnyId) {
                        $existing = $rincianId && isset($existingRincian[$rincianId])
                            ? $existingRincian[$rincianId]
                            : null;
                    } else {
                        $existing = $existingRincianList->get($loopIndex);
                    }

                    $index = $item['index'] ?? null;
                    $newPaths = [];

                    if ($index !== null && isset($biayaFiles[$index]) && is_array($biayaFiles[$index])) {
                        $uploader = app(\App\Services\UploaderStorageService::class);
                        $satkerKode = $suratTugas->satuan_kerja_kode ?: '0000';
                        $tahun = $suratTugas->tgl_surat ? \Carbon\Carbon::parse($suratTugas->tgl_surat)->format('Y') : date('Y');
                        foreach ($biayaFiles[$index] as $file) {
                            if ($file) {
                                $extension = $file->getClientOriginalExtension();
                                $filename = 'laporan-'.$laporan->id.
                                    '-pelaksana-'.$pelaksanaId.
                                    '-index-'.$index.
                                    '-'.time().
                                    '-'.Str::random(6).
                                    ($extension ? '.'.$extension : '');
                                $newPaths[] = $uploader->upload($file, 'perjadin/laporan/bukti', $satkerKode, $tahun, $filename);
                            }
                        }
                    }

                    $existingPaths = [];
                    if ($existing && $existing->bukti_file) {
                        $decodedPaths = json_decode($existing->bukti_file, true);
                        if (is_array($decodedPaths)) {
                            $existingPaths = $decodedPaths;
                        }
                    }

                    $buktiFileValue = null;
                    $shouldUpdateBuktiFile = false;

                    if ($existing) {
                        if (! empty($newPaths)) {
                            if (! empty($existingPaths)) {
                                $uploader = app(\App\Services\UploaderStorageService::class);
                                foreach ($existingPaths as $oldPath) {
                                    $uploader->delete($oldPath);
                                }
                            }
                            $buktiFileValue = json_encode($newPaths);
                            $shouldUpdateBuktiFile = true;
                        }
                    } else {
                        if (! empty($newPaths)) {
                            $buktiFileValue = json_encode($newPaths);
                            $shouldUpdateBuktiFile = true;
                        }
                    }

                    if (array_key_exists('keterangan', $item)) {
                        $keterangan = $item['keterangan'];
                    } elseif ($existing) {
                        $keterangan = $existing->keterangan;
                    } else {
                        $keterangan = null;
                    }

                    $payload = [
                        'pelaksana_id' => $pelaksanaId,
                        'jenis_biaya' => $jenis,
                        'jumlah' => $jumlah,
                        'satuan' => $satuan,
                        'biaya' => $total,
                        'keterangan' => $keterangan,
                        'status' => $existing ? (bool) $existing->status : false,
                    ];

                    if ($shouldUpdateBuktiFile) {
                        $payload['bukti_file'] = $buktiFileValue;
                    }

                    if ($existing) {
                        $existing->update($payload);
                        $processedIds[] = $existing->id;
                    } else {
                        $payload['created_category'] = 'reguler';
                        $new = $laporan->rincianBiayas()->create($payload);
                        $processedIds[] = $new->id;
                    }
                }

                if ($hasAnyId) {
                    $idsToDelete = $existingRincian->keys()->diff($processedIds);
                } else {
                    $existingIds = isset($existingRincianList)
                        ? $existingRincianList->pluck('id')
                        : collect();
                    $idsToDelete = $existingIds->diff($processedIds);
                }

                if ($idsToDelete->isNotEmpty()) {
                    $laporan->rincianBiayas()->whereIn('id', $idsToDelete->all())->delete();
                }
            }

            // Handle photos
            // 1. Process deletions
            $uploader = app(\App\Services\UploaderStorageService::class);
            $satkerKode = $suratTugas->satuan_kerja_kode ?: '0000';
            $tahun = $suratTugas->tgl_surat ? \Carbon\Carbon::parse($suratTugas->tgl_surat)->format('Y') : date('Y');
            $deletedFotoIds = [];
            if ($request->has('deleted_foto_ids')) {
                $raw = $request->input('deleted_foto_ids');
                $deletedFotoIds = is_array($raw) ? $raw : (json_decode($raw, true) ?: []);
            }
            if (! empty($deletedFotoIds)) {
                $fotosToDelete = $laporan->fotos()->whereIn('id', $deletedFotoIds)->get();
                foreach ($fotosToDelete as $delFoto) {
                    if ($delFoto->file_path) {
                        $uploader->delete($delFoto->file_path);
                    }
                    $delFoto->delete();
                }
            }

            // 1b. If kept_foto_ids is explicitly provided, clean up any photos not in kept list
            if ($request->has('kept_foto_ids')) {
                $rawKept = $request->input('kept_foto_ids');
                $keptFotoIds = is_array($rawKept) ? $rawKept : (json_decode($rawKept, true) ?: []);
                $orphanFotos = $laporan->fotos()->whereNotIn('id', $keptFotoIds)->get();
                foreach ($orphanFotos as $orphFoto) {
                    if ($orphFoto->file_path) {
                        $uploader->delete($orphFoto->file_path);
                    }
                    $orphFoto->delete();
                }
            }

            // 2. Fetch current photos and self-heal if historical DB count > 4
            $currentFotos = $laporan->fotos()->orderBy('id')->get();
            while ($currentFotos->count() > 4) {
                $excess = $currentFotos->pop();
                if ($excess->file_path) {
                    $uploader->delete($excess->file_path);
                }
                $excess->delete();
            }

            // 3. Process new files
            $isManagedMode = $request->has('kept_foto_ids') || $request->has('deleted_foto_ids');

            if ($isManagedMode) {
                // Collect incoming uploaded files
                $incomingFiles = [];
                for ($i = 1; $i <= 4; $i++) {
                    if ($request->hasFile("foto_{$i}")) {
                        $incomingFiles[] = [
                            'file' => $request->file("foto_{$i}"),
                            'caption' => $request->input("foto_{$i}_caption", ''),
                        ];
                    }
                }

                if ($currentFotos->count() + count($incomingFiles) > 4) {
                    abort(response()->json([
                        'status' => 'error',
                        'message' => 'Maksimal 4 foto dokumentasi per laporan.',
                    ], 422));
                }

                // Update captions for kept photos if fotos_meta provided
                if ($request->has('fotos_meta')) {
                    $rawMeta = $request->input('fotos_meta');
                    $metaList = is_array($rawMeta) ? $rawMeta : (json_decode($rawMeta, true) ?: []);
                    foreach ($metaList as $meta) {
                        if (! empty($meta['id']) && isset($meta['caption'])) {
                            $laporan->fotos()->where('id', $meta['id'])->update([
                                'caption' => $meta['caption'],
                            ]);
                        }
                    }
                }

                // Create new photos for incoming files
                foreach ($incomingFiles as $idx => $item) {
                    $file = $item['file'];
                    $ext = $file->getClientOriginalExtension();
                    $name = 'laporan-'.$laporan->id.
                        '-foto-'.($currentFotos->count() + $idx + 1).'-'.time().
                        '-'.Str::random(6).
                        ($ext ? '.'.$ext : '');
                    $path = $uploader->upload($file, 'perjadin/laporan/foto', $satkerKode, $tahun, $name);

                    PerjadinLaporanFoto::create([
                        'laporan_id' => $laporan->id,
                        'file_path' => $path,
                        'caption' => $item['caption'],
                    ]);
                }
            } else {
                // Legacy slot-based mapping fallback for backward compatibility
                $slot1 = $currentFotos->get(0);
                $slot2 = $currentFotos->get(1);
                $slot3 = $currentFotos->get(2);
                $slot4 = $currentFotos->get(3);

                $legacyNewCount = 0;
                if ($request->hasFile('foto_1') && ! $slot1) $legacyNewCount++;
                if ($request->hasFile('foto_2') && ! $slot2) $legacyNewCount++;
                if ($request->hasFile('foto_3') && ! $slot3) $legacyNewCount++;
                if ($request->hasFile('foto_4') && ! $slot4) $legacyNewCount++;

                if ($currentFotos->count() + $legacyNewCount > 4) {
                    abort(response()->json([
                        'status' => 'error',
                        'message' => 'Maksimal 4 foto dokumentasi per laporan.',
                    ], 422));
                }

                $photoSlots = [1 => $slot1, 2 => $slot2, 3 => $slot3, 4 => $slot4];
                for ($i = 1; $i <= 4; $i++) {
                    if ($request->hasFile("foto_{$i}")) {
                        $slot = $photoSlots[$i];
                        if ($slot && $slot->file_path) {
                            $uploader->delete($slot->file_path);
                        }

                        $file = $request->file("foto_{$i}");
                        $ext = $file->getClientOriginalExtension();
                        $name = 'laporan-'.$laporan->id.
                            "-foto-{$i}-".time().
                            '-'.Str::random(6).
                            ($ext ? '.'.$ext : '');
                        $path = $uploader->upload($file, 'perjadin/laporan/foto', $satkerKode, $tahun, $name);

                        if ($slot) {
                            $slot->update([
                                'file_path' => $path,
                                'caption' => $request->input("foto_{$i}_caption"),
                            ]);
                        } else {
                            PerjadinLaporanFoto::create([
                                'laporan_id' => $laporan->id,
                                'file_path' => $path,
                                'caption' => $request->input("foto_{$i}_caption"),
                            ]);
                        }
                    } elseif ($photoSlots[$i] && $request->has("foto_{$i}_caption")) {
                        $photoSlots[$i]->update([
                            'caption' => $request->input("foto_{$i}_caption"),
                        ]);
                    }
                }
            }

            // Handle file_laporan (PDF Laporan bertanda tangan / scan e-TTD)
            if ($request->hasFile('file_laporan')) {
                if ($laporan->file_path) {
                    $uploader->delete($laporan->file_path);
                }
                $pdfFile = $request->file('file_laporan');
                $ext = $pdfFile->getClientOriginalExtension() ?: 'pdf';
                $noSurat = $suratTugas->no_surat ?: ('laporan-'.$laporan->id);
                $safeNoSurat = str_replace(['/', '\\'], '-', $noSurat);
                $filename = 'Laporan_'.$safeNoSurat.'_'.time().'.'.$ext;
                $path = $uploader->upload($pdfFile, 'perjadin/laporan', $satkerKode, $tahun, $filename);
                $laporan->file_path = $path;
                $laporan->save();
            }
        });

        $laporan->load(['rincianBiayas', 'fotos']);
        $uploader = app(\App\Services\UploaderStorageService::class);

        return response()->json([
            'status' => 'success',
            'message' => 'Laporan berhasil disimpan.',
            'data' => [
                'id' => $laporan->id,
                'slug' => $laporan->slug,
                'status_laporan' => $laporan->status_laporan,
                'file_path' => $laporan->file_path,
                'file_url' => $laporan->file_path ? $uploader->fileUrl($laporan->file_path) : null,
                'file_name' => $laporan->file_path ? basename($laporan->file_path) : null,
                'fotos' => $laporan->fotos,
                'rincian_biayas' => $laporan->rincianBiayas,
            ],
        ]);
    }

    /**
     * Preview Laporan PDF dari link publik.
     */
    public function previewPdf(Request $request, string $token)
    {
        [$publicLink, $suratTugas, $errorResponse] = $this->resolveActivePublicLink($token, [
            'laporan',
        ]);

        if ($errorResponse) {
            return $errorResponse;
        }

        if (! $suratTugas->laporan) {
            return response()->json([
                'status' => 'error',
                'message' => 'Laporan belum dibuat atau draft belum tersimpan.',
            ], 404);
        }

        $laporanController = app(LaporanController::class);

        return $laporanController->generatePdf($request, $suratTugas->laporan->slug ?: (string) $suratTugas->laporan->id);
    }

    /**
     * Tampilkan/unduh berkas PDF laporan bertanda tangan yang telah diunggah dari link publik.
     */
    public function viewFileLaporan(Request $request, string $token)
    {
        [$publicLink, $suratTugas, $errorResponse] = $this->resolveActivePublicLink($token, [
            'laporan',
        ]);

        if ($errorResponse) {
            return $errorResponse;
        }

        $laporan = $suratTugas->laporan;
        $uploader = app(\App\Services\UploaderStorageService::class);
        if (! $laporan || ! $laporan->file_path || ! $uploader->exists($laporan->file_path)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Berkas laporan bertanda tangan belum diunggah atau tidak ditemukan.',
            ], 404);
        }

        $safeNoSurat = str_replace(['/', '\\'], '-', $suratTugas->no_surat ?: 'Laporan');
        $downloadName = 'Laporan_'.$safeNoSurat.'.pdf';

        return $uploader->readResponse($laporan->file_path, $downloadName);
    }

    /**
     * Get laporan detail by token (for viewing after verify).
     */
    public function laporan(string $token, string $nipNik)
    {
        [$publicLink, $suratTugas, $errorResponse] = $this->resolveActivePublicLink($token, [
            'pelaksanas.pegawai',
            'pelaksanas.mitra',
            'pelaksanas.stakeholder',
        ]);

        if ($errorResponse) {
            return $errorResponse;
        }

        $nipNik = trim($nipNik);

        // Verify NIP/NIK
        $pelaksana = $suratTugas->pelaksanas->first(function ($p) use ($nipNik) {
            return trim((string) $p->nip_nik) === $nipNik;
        });

        if (! $pelaksana) {
            return response()->json([
                'status' => 'error',
                'message' => 'NIP/NIK tidak terdaftar.',
            ], 403);
        }

        $laporan = PerjadinLaporan::with([
            'suratTugas.pelaksanas.pegawai',
            'suratTugas.pelaksanas.mitra',
            'suratTugas.pelaksanas.stakeholder',
            'rincianBiayas.pelaksana.pegawai',
            'rincianBiayas.pelaksana.mitra',
            'rincianBiayas.pelaksana.stakeholder',
            'fotos',
        ])->where('surat_tugas_id', $suratTugas->id)->first();

        if (! $laporan) {
            return response()->json([
                'status' => 'success',
                'data' => null,
            ]);
        }

        $pelaksanas = $suratTugas->pelaksanas->map(function ($p) {
            $tipeLower = strtolower(trim((string) ($p->tipe_pelaksana ?? '')));
            $tipe = $tipeLower === 'stakeholder'
                ? 'Stakeholder'
                : ($tipeLower === 'mitra' ? 'Mitra' : ($p->pegawai ? 'Pegawai' : ($p->mitra ? 'Mitra' : null)));

            return [
                'id' => $p->id,
                'tipe' => $tipe,
                'is_ketua_tim' => $p->is_ketua_tim,
                'status_kehadiran' => $p->status_kehadiran ? 1 : 0,
                'nama' => $p->resolveNama(),
            ];
        })->values()->all();

        $rincianBiayas = $laporan->rincianBiayas
            ->values()
            ->map(function ($item) {
                $pelaksana = $item->pelaksana;
                $namaPelaksana = $pelaksana ? $pelaksana->resolveNama() : '-';

                $buktiPaths = [];
                if ($item->bukti_file) {
                    $decoded = json_decode($item->bukti_file, true);
                    if (is_array($decoded)) {
                        $buktiPaths = array_values(array_filter($decoded, function ($path) {
                            return is_string($path) && $path !== '';
                        }));
                    }
                }

                $uploader = app(\App\Services\UploaderStorageService::class);
                $buktiFiles = [];
                foreach ($buktiPaths as $path) {
                    $buktiFiles[] = [
                        'path' => $path,
                        'url' => $uploader->fileUrl($path),
                        'filename' => basename($path),
                    ];
                }

                return [
                    'id' => $item->id,
                    'pelaksana_id' => $item->pelaksana_id,
                    'pelaksana_nama' => $namaPelaksana,
                    'jenis_biaya' => $item->jenis_biaya,
                    'jumlah' => $item->jumlah,
                    'satuan' => $item->satuan,
                    'biaya' => $item->biaya,
                    'keterangan' => $item->keterangan,
                    'status' => $item->status,
                    'bukti_file' => $buktiFiles,
                    'created_category' => $item->created_category,
                ];
            })->values()->all();

        $uploader = app(\App\Services\UploaderStorageService::class);
        $fotosData = [];
        if ($laporan->fotos && $laporan->fotos->count() > 0) {
            $fotosData = $laporan->fotos->values()->map(function ($foto) use ($uploader) {
                return [
                    'id' => $foto->id,
                    'url' => $foto->file_path ? $uploader->fileUrl($foto->file_path) : null,
                    'caption' => $foto->caption,
                ];
            })->all();
        }

        $suratMeta = [
            'id' => $suratTugas->id,
            'nomor_surat' => $suratTugas->no_surat,
            'tgl_surat' => $suratTugas->tgl_surat?->format('d M Y'),
            'tujuan_kegiatan' => $suratTugas->tujuan_kegiatan,
            'lokasi_tujuan' => $suratTugas->lokasi_tujuan,
            'tgl_berangkat' => $suratTugas->tgl_berangkat?->format('d M Y'),
            'tgl_pulang' => $suratTugas->tgl_pulang?->format('d M Y'),
            'sumber_anggaran' => $suratTugas->sumber_anggaran,
            'kode_anggaran' => $suratTugas->kode_anggaran,
        ];

        return response()->json([
            'status' => 'success',
            'data' => [
                'laporan_id' => $laporan->id,
                'slug' => $laporan->slug,
                'sumber_anggaran' => trim(($suratTugas->sumber_anggaran ?? '').' / '.($suratTugas->kode_anggaran ?? '')) ?: '-',
                'agenda' => $laporan->agenda,
                'daftar_pejabat' => $laporan->daftar_pejabat,
                'status_laporan' => $laporan->status_laporan,
                'ketua_tim_nip_baru' => $laporan->ketua_tim_nip_baru,
                'file_path' => $laporan->file_path,
                'file_url' => $laporan->file_path ? $uploader->fileUrl($laporan->file_path) : null,
                'file_name' => $laporan->file_path ? basename($laporan->file_path) : null,
                'surat_tugas' => $suratMeta,
                'pelaksanas' => $pelaksanas,
                'rincian_biayas' => $rincianBiayas,
                'fotos' => $fotosData,
            ],
        ]);
    }

    /**
     * Parse daftar_pejabat dari format JSON, array, atau newline-separated text.
     * Tidak memisahkan dengan tanda koma (,) agar gelar atau jabatan yang mengandung koma tetap utuh.
     */
    private function parseDaftarPejabat($rawPejabat): array
    {
        if (empty($rawPejabat)) {
            return [];
        }

        if (is_array($rawPejabat)) {
            return array_values(array_filter(array_map('trim', array_map(function ($item) {
                if (is_string($item)) {
                    return $item;
                }
                if (is_array($item)) {
                    return $item['nama'] ?? $item['nama_pejabat'] ?? $item['label'] ?? '';
                }
                return (string) $item;
            }, $rawPejabat)), fn ($v) => $v !== ''));
        }

        if (is_string($rawPejabat)) {
            $trimmed = trim($rawPejabat);
            if ($trimmed === '' || $trimmed === '[]') {
                return [];
            }

            // Jika string berformat JSON
            $decoded = json_decode($trimmed, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                return array_values(array_filter(array_map('trim', array_map(function ($item) {
                    if (is_string($item)) {
                        return $item;
                    }
                    if (is_array($item)) {
                        return $item['nama'] ?? $item['nama_pejabat'] ?? $item['label'] ?? '';
                    }
                    return (string) $item;
                }, $decoded)), fn ($v) => $v !== ''));
            }

            // Jika teks dipisahkan oleh baris baru
            if (str_contains($trimmed, "\n")) {
                $lines = preg_split('/\r\n|\r|\n/', $trimmed);
                return array_values(array_filter(array_map('trim', $lines), fn ($v) => $v !== ''));
            }

            // Teks satu baris utuh
            return [$trimmed];
        }

        return [];
    }
}
