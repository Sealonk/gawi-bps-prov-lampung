<?php

namespace App\Support\Bmn;

use App\Models\BmnBarang;
use App\Models\BmnBarangRiwayat;
use App\Models\BmnBerkas;
use App\Models\BmnPengajuan;
use App\Models\BmnPerpindahan;
use App\Models\BmnRuangan;

/**
 * Bentuk data BMN yang dikirim ke frontend. Kolom internal seperti path berkas,
 * email pembuat, dan token publik tidak ikut dikirim kecuali disebutkan di sini.
 */
final class BmnPresenter
{
    private const KOLOM_BARANG = [
        'id', 'kategori', 'jenis_bmn', 'satuan_kerja_kode', 'kode_barang', 'qr_token', 'nama_barang', 'merk', 'tipe',
        'spesifikasi', 'nama_lain', 'kondisi', 'nilai_perolehan', 'status_penggunaan', 'nama_pengguna', 'pegawai_nip_baru',
        'ruangan_id', 'lokasi_ruangan', 'nomor_sk_penghapusan', 'terkunci', 'catatan',
    ];

    /** Kolom barang tanpa relasi, untuk daftar di dalam pengajuan atau SK. */
    public static function barangRingkas(BmnBarang $b): array
    {
        return [
            ...$b->only(self::KOLOM_BARANG),
            'nup' => self::nup($b->nup),
            'software' => $b->software ?? [],
            'tanggal_perolehan' => $b->tanggal_perolehan?->toDateString(),
            'tanggal_penghapusan' => $b->tanggal_penghapusan?->toDateString(),
            'usulan_penghapusan' => $b->usulan_penghapusan_pada ? [
                'oleh' => $b->usulan_penghapusan_oleh,
                'pada' => $b->usulan_penghapusan_pada->toIso8601String(),
            ] : null,
        ];
    }

    /** Barang beserta tiket aktif dan larangan aksinya. Muat dengan `denganKonteks()`. */
    public static function barang(BmnBarang $b): array
    {
        $tiket = $b->tiketAktif->first();
        $pindah = $b->perpindahanMenunggu;

        return [
            ...self::barangRingkas($b),
            'foto' => self::berkas($b->foto),
            'nota_pembelian' => self::berkas($b->nota),
            'tiket_aktif' => $tiket ? [
                'id' => $tiket->id,
                'nomor_pengajuan' => $tiket->nomor_pengajuan,
                'posisi' => $tiket->posisi,
                'sla' => BmnSla::hitung($tiket),
            ] : null,
            'perpindahan_menunggu' => $pindah ? self::perpindahan($pindah) : null,
            'sk_draft' => $b->skDraft->first()?->nomor_sk,
            'larangan' => BmnLarangan::semua($b),
        ];
    }

    public static function riwayat(BmnBarangRiwayat $r): array
    {
        return [
            ...$r->only([
                'id', 'jenis_aktivitas', 'kondisi_sebelum', 'kondisi_sesudah', 'pemegang_sebelum_nama', 'pemegang_sesudah_nama',
                'lokasi_ruangan', 'metode_pencatatan', 'catatan', 'dicatat_oleh',
            ]),
            'tanggal_pencatatan' => $r->tanggal_pencatatan->toDateString(),
            'pada' => $r->tanggal_pencatatan->toIso8601String(),
            'lampiran' => $r->lampiran ?? [],
        ];
    }

    /** Muat dengan `BmnPengajuan::denganRelasi()`. */
    public static function pengajuan(BmnPengajuan $p): array
    {
        $barangs = $p->barangs;

        return [
            ...$p->only([
                'id', 'nomor_pengajuan', 'kategori', 'jenis_pengajuan', 'satuan_kerja_kode', 'merk_tipe', 'jumlah',
                'pemohon_nama', 'pemohon_nip_baru', 'keperluan', 'status', 'posisi', 'hasil', 'kondisi_awal', 'eksekutor', 'rekanan_id',
                'rekomendasi_tim_ti', 'rekomendasi_ti_oleh', 'rekomendasi_ti_nip', 'target_pemegang_nama', 'target_pemegang_nip',
                'target_ruangan_id', 'catatan_admin', 'bast_nomor', 'disetujui_oleh', 'disetujui_nip',
            ]),
            'nama_barang' => $p->nama_barang ?: null,
            'target_lokasi' => $p->targetRuangan?->label,
            'daftar_barang_ids' => $barangs->pluck('id'),
            'kondisi_kembali' => (object) $barangs->pluck('pivot.kondisi_kembali', 'id')->filter()->all(),
            'kondisi_serah' => (object) $barangs->pluck('pivot.kondisi_serah', 'id')->filter()->all(),
            'dikembalikan_ids' => $barangs->filter(fn ($b) => $b->pivot->dikembalikan_pada)->pluck('id')->values(),
            'barang_didaftarkan_ids' => $p->barangDidaftarkan->pluck('id'),
            'barangs' => $barangs->map(fn ($b) => self::barangRingkas($b)),
            'barang' => $barangs->isEmpty() ? null : self::barangRingkas($barangs->first()),
            'rekanan' => $p->rekanan?->only(['id', 'nama', 'bidang', 'kontak', 'telepon']),
            'riwayat_rekanan' => $p->riwayatRekanan->map(fn ($r) => [
                ...$r->only(['rekanan_id', 'nama', 'hasil', 'alasan']),
                'mulai' => $r->mulai->toIso8601String(),
                'selesai' => $r->selesai?->toIso8601String(),
            ]),
            'riwayat_posisi' => $p->logs->map(fn ($l) => [
                ...$l->only(['id', 'posisi', 'oleh', 'catatan']),
                'pada' => $l->pada->toIso8601String(),
            ]),
            'foto_barang' => self::berkas($p->fotoBarang),
            'foto_nup' => self::berkas($p->fotoNup),
            'nota_perbaikan' => self::berkas($p->nota),
            'file_lampiran' => self::berkas($p->lampiran),
            'tanggal_mulai' => $p->tanggal_mulai?->toDateString(),
            'bast_tanggal' => $p->bast_tanggal?->toDateString(),
            'rekomendasi_ti_pada' => $p->rekomendasi_ti_pada?->toIso8601String(),
            'disetujui_pada' => $p->disetujui_pada?->toIso8601String(),
            'diajukan_pada' => $p->diajukan_pada?->toIso8601String(),
            'selesai_pada' => $p->selesai_pada?->toIso8601String(),
            'sla' => BmnSla::hitung($p),
        ];
    }

    public static function perpindahan(BmnPerpindahan $p): array
    {
        return [
            ...$p->only(['id', 'asal', 'tujuan', 'catatan', 'metode', 'status', 'pelapor_nama', 'pelapor_nip', 'diputuskan_oleh', 'alasan_tolak']),
            'barang_id' => $p->bmn_barang_id,
            'dilaporkan_pada' => $p->dilaporkan_pada->toIso8601String(),
            'diputuskan_pada' => $p->diputuskan_pada?->toIso8601String(),
        ];
    }

    /** `token_publik` hanya disertakan bagi Admin BMN, yang mencetak QR pintu. */
    public static function ruangan(BmnRuangan $r, bool $denganToken = false): array
    {
        return [
            ...$r->only([
                'id', 'satuan_kerja_kode', 'kode', 'nama', 'lantai', 'label', 'penanggung_jawab_nama', 'penanggung_jawab_nip', 'is_gudang', 'aktif',
            ]),
            ...($denganToken ? ['token_publik' => $r->token_publik] : []),
        ];
    }

    public static function berkas(?BmnBerkas $berkas): ?array
    {
        return $berkas?->ringkas();
    }

    /** NUP berupa angka dikirim sebagai angka, sehingga `0001` dan `1` sama. */
    public static function nup(?string $nup): int|string|null
    {
        return ctype_digit((string) $nup) ? (int) $nup : $nup;
    }
}
