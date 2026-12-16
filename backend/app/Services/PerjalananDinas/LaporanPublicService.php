<?php

namespace App\Services\PerjalananDinas;

use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinSuratTugas;
use App\Models\TimKerja;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Service Layer: LaporanPublicService
 *
 * Mengelola akses publik terhadap pengisian laporan perjalanan dinas via public_token:
 * verifikasi nomor surat, verifikasi NIP/NIK, pengambilan data, dan penyimpanan laporan publik.
 * Sinkronisasi rincian biaya, foto, dan logging status memanfaatkan LaporanSyncService & LaporanWorkflowService.
 */
class LaporanPublicService
{
    protected LaporanSyncService $syncService;

    protected LaporanWorkflowService $workflowService;

    public function __construct(
        ?LaporanSyncService $syncService = null,
        ?LaporanWorkflowService $workflowService = null
    ) {
        $this->syncService = $syncService ?? new LaporanSyncService;
        $this->workflowService = $workflowService ?? new LaporanWorkflowService;
    }

    /**
     * Ambil daftar Ketua Tim Kerja aktif untuk satuan kerja surat tugas.
     */
    public function getKetuaTimList(?PerjadinSuratTugas $suratTugas): array
    {
        if (! $suratTugas || ! $suratTugas->satuan_kerja_kode) {
            return [];
        }

        return TimKerja::with('ketuaPegawai:id,nip_baru,nama')
            ->where('satuan_kerja_kode', $suratTugas->satuan_kerja_kode)
            ->whereNotNull('ketua_nip_baru')
            ->where('status', true)
            ->orderBy('nama')
            ->get()
            ->map(fn ($tim) => [
                'tim_id' => $tim->id,
                'tim_nama' => $tim->nama,
                'ketua_id' => $tim->ketuaPegawai ? $tim->ketuaPegawai->nip_baru : null,
                'ketua_nama' => $tim->ketuaPegawai ? $tim->ketuaPegawai->nama : null,
            ])
            ->values()
            ->all();
    }

    /**
     * Tampilkan ringkasan surat tugas publik berdasarkan token.
     */
    public function show(string $token): ?array
    {
        $suratTugas = PerjadinSuratTugas::with([
            'satuanKerja', 'pelaksanas.pegawai', 'pelaksanas.mitra', 'pelaksanas.stakeholder', 'laporan',
        ])->withCount(['pelaksanas as jumlah_pelaksana'])->where('public_token', $token)->first();

        if (! $suratTugas) {
            return null;
        }

        return [
            'suratTugas' => $suratTugas,
            'pelaksanas' => $this->formatPublicPelaksanas($suratTugas->pelaksanas),
            'laporan' => $this->formatPublicLaporanSummary($suratTugas->laporan),
            'ketuaTim' => $this->getKetuaTimList($suratTugas),
        ];
    }

    /**
     * Verifikasi kesesuaian nomor surat tugas terhadap token publik.
     */
    public function verifyNoSurat(string $token, string $noSurat): array
    {
        $suratTugas = PerjadinSuratTugas::with([
            'satuanKerja', 'pelaksanas.pegawai', 'pelaksanas.mitra', 'pelaksanas.stakeholder', 'laporan',
        ])->where('public_token', $token)->first();

        if (! $suratTugas) {
            return ['success' => false, 'code' => 404, 'message' => 'Link tidak valid atau surat tugas tidak ditemukan.'];
        }
        if (trim($suratTugas->no_surat) !== trim($noSurat)) {
            return ['success' => false, 'code' => 422, 'message' => 'Nomor surat tugas tidak sesuai.'];
        }

        return [
            'success' => true,
            'data' => [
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
                'ketua_tim' => $this->getKetuaTimList($suratTugas),
                'pelaksanas' => $this->formatPublicPelaksanas($suratTugas->pelaksanas),
                'laporan' => $this->formatPublicLaporanSummary($suratTugas->laporan),
            ],
        ];
    }

    /**
     * Verifikasi NIP/NIK pelaksana pada surat tugas publik.
     */
    public function verifyNipNik(string $token, string $nipNik): array
    {
        $suratTugas = PerjadinSuratTugas::with(['pelaksanas.pegawai', 'pelaksanas.mitra', 'pelaksanas.stakeholder'])
            ->where('public_token', $token)->first();

        if (! $suratTugas) {
            return ['success' => false, 'code' => 404, 'message' => 'Link tidak valid.'];
        }

        $pelaksana = $suratTugas->pelaksanas->first(fn ($p) => trim((string) $p->nip_nik) === trim($nipNik));
        if (! $pelaksana) {
            return ['success' => false, 'code' => 403, 'message' => 'NIP/NIK tidak sesuai dengan daftar pelaksana surat tugas ini.'];
        }

        return [
            'success' => true,
            'data' => [
                'pelaksana_id' => $pelaksana->id,
                'nama' => $this->resolvePelaksanaNama($pelaksana),
                'nip_nik' => $pelaksana->nip_nik,
                'tipe_pelaksana' => $pelaksana->tipe_pelaksana,
                'is_ketua_tim' => (bool) $pelaksana->is_ketua_tim,
            ],
        ];
    }

    /**
     * Simpan atau perbarui laporan perjalanan dinas melalui formulir publik.
     */
    public function submit(Request $request, string $token): array
    {
        $suratTugas = PerjadinSuratTugas::with(['pelaksanas.pegawai', 'pelaksanas.mitra', 'pelaksanas.stakeholder'])
            ->where('public_token', $token)->first();

        if (! $suratTugas) {
            return ['success' => false, 'code' => 404, 'message' => 'Link tidak valid.'];
        }

        $nipInput = trim((string) $request->input('nip_nik', ''));
        $pelaksana = ($nipInput !== '' ? $suratTugas->pelaksanas->first(fn ($p) => trim((string) $p->nip_nik) === $nipInput) : null)
            ?: $suratTugas->pelaksanas->first();

        if (! $pelaksana) {
            return ['success' => false, 'code' => 404, 'message' => 'Tidak ada pelaksana pada surat tugas ini.'];
        }

        $candidates = [];
        $nipPelaksana = trim((string) ($pelaksana->nip_nik ?? ''));
        if ($nipPelaksana !== '' && strtolower(trim((string) $pelaksana->tipe_pelaksana)) === 'organik') {
            $candidates[] = $nipPelaksana;
        }
        foreach ($suratTugas->pelaksanas ?? [] as $p) {
            if (strtolower(trim((string) $p->tipe_pelaksana)) === 'organik' && ! empty($p->nip_nik)) {
                $candidates[] = trim((string) $p->nip_nik);
            }
        }
        if (! empty($suratTugas->pembuat_nip_baru)) {
            $candidates[] = trim((string) $suratTugas->pembuat_nip_baru);
        }
        $uniqueCandidates = array_values(array_unique(array_filter($candidates)));
        $validNips = ! empty($uniqueCandidates)
            ? Pegawai::whereIn('nip_baru', $uniqueCandidates)->pluck('nip_baru')->all()
            : [];
        $pembuatNipBaru = null;
        foreach ($uniqueCandidates as $candidate) {
            if (in_array($candidate, $validNips, true)) {
                $pembuatNipBaru = $candidate;
                break;
            }
        }

        $daftarPejabat = $request->input('daftar_pejabat');
        if (is_array($daftarPejabat)) {
            $daftarPejabat = json_encode($daftarPejabat);
        }

        $rincianBiayaInput = $request->input('rincian_biaya');
        if (is_string($rincianBiayaInput)) {
            $decoded = json_decode($rincianBiayaInput, true);
            $rincianBiayaInput = json_last_error() === JSON_ERROR_NONE ? $decoded : null;
        }

        $biayaFiles = $request->file('bukti_files', []);
        $laporan = null;

        DB::transaction(function () use ($request, $suratTugas, $pembuatNipBaru, $daftarPejabat, $rincianBiayaInput, $biayaFiles, &$laporan) {
            $laporan = PerjadinLaporan::where('surat_tugas_id', $suratTugas->id)->first();
            $data = [
                'agenda' => $request->input('agenda'),
                'daftar_pejabat' => $daftarPejabat,
                'status_laporan' => $request->input('status_laporan', $laporan ? $laporan->status_laporan : 'draft'),
                'pembuat_laporan_nip_baru' => $pembuatNipBaru,
            ];

            if ($request->filled('ketua_tim_nip_baru')) {
                $data['ketua_tim_nip_baru'] = $request->ketua_tim_nip_baru;
            }

            if ($laporan) {
                $laporan->update($data);
            } else {
                $data['surat_tugas_id'] = $suratTugas->id;
                $data['slug'] = (string) Str::uuid();
                $laporan = PerjadinLaporan::create($data);
            }

            if (is_array($rincianBiayaInput)) {
                $this->syncService->syncRincianBiayas($laporan, $rincianBiayaInput, $biayaFiles);
            }

            $this->syncService->syncFotos($laporan, $request);
        });

        $this->workflowService->logStatus($laporan->id, 'create', $pembuatNipBaru);
        $this->workflowService->logStatus($laporan->id, $laporan->status_laporan === 'draft' ? 'create' : $laporan->status_laporan, $pembuatNipBaru);

        $laporan->load(['rincianBiayas', 'fotos']);

        return ['success' => true, 'message' => 'Laporan berhasil disimpan.', 'data' => $laporan];
    }

    /**
     * Ambil detail laporan yang sudah pernah disimpan untuk form publik.
     */
    public function getLaporanDetail(string $token, string $nipNik): array
    {
        $suratTugas = PerjadinSuratTugas::with(['pelaksanas.pegawai', 'pelaksanas.mitra', 'pelaksanas.stakeholder'])
            ->where('public_token', $token)->first();

        if (! $suratTugas) {
            return ['success' => false, 'code' => 404, 'message' => 'Link tidak valid.'];
        }
        if (! $suratTugas->pelaksanas->first(fn ($p) => trim((string) $p->nip_nik) === trim($nipNik))) {
            return ['success' => false, 'code' => 403, 'message' => 'NIP/NIK tidak terdaftar.'];
        }

        $laporan = PerjadinLaporan::with([
            'suratTugas.pelaksanas.pegawai:id,nip_baru,nama,nama_gelar',
            'suratTugas.pelaksanas.mitra:id,nik_nip,nama',
            'suratTugas.pelaksanas.stakeholder:id,nip,nama,nama_gelar',
            'rincianBiayas.pelaksana.pegawai:id,nip_baru,nama,nama_gelar',
            'rincianBiayas.pelaksana.mitra:id,nik_nip,nama',
            'rincianBiayas.pelaksana.stakeholder:id,nip,nama,nama_gelar',
            'fotos',
        ])->where('surat_tugas_id', $suratTugas->id)->first();

        if (! $laporan) {
            return ['success' => true, 'data' => null];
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

        $rincianBiayas = $laporan->rincianBiayas->values()->map(fn ($item) => [
            'id' => $item->id,
            'pelaksana_id' => $item->pelaksana_id,
            'nama_pelaksana' => $item->pelaksana ? $item->pelaksana->resolveNama() : '-',
            'jenis_biaya' => $item->jenis_biaya,
            'jumlah' => $item->jumlah,
            'satuan' => $item->satuan,
            'biaya' => $item->biaya,
            'total' => $item->biaya,
            'keterangan' => $item->keterangan,
            'status' => (bool) $item->status,
            'bukti_file' => $item->bukti_file,
        ])->all();

        return ['success' => true, 'data' => ['laporan' => $laporan, 'pelaksanas' => $pelaksanas, 'rincian_biayas' => $rincianBiayas, 'fotos' => $laporan->fotos]];
    }

    private function formatPublicPelaksanas($pelaksanas)
    {
        return $pelaksanas->map(fn ($p) => [
            'id' => $p->id, 'nama' => $this->resolvePelaksanaNama($p),
            'nip_nik' => $p->nip_nik ?? '-', 'tipe_pelaksana' => $p->tipe_pelaksana ?? 'Organik', 'is_ketua_tim' => (bool) $p->is_ketua_tim,
        ])->values();
    }

    private function formatPublicLaporanSummary(?PerjadinLaporan $laporan): ?array
    {
        return $laporan ? $laporan->only(['id', 'slug', 'status_laporan', 'agenda', 'daftar_pejabat']) : null;
    }

    private function resolvePelaksanaNama($pelaksana): string
    {
        return $pelaksana->resolveNama();
    }
}
