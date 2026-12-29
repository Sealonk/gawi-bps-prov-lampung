<?php

namespace App\Services\BMN;

use App\Exceptions\BmnException;
use App\Models\BmnBarang;
use App\Models\BmnBerkas;
use App\Models\BmnPengajuan;
use App\Models\Pegawai;
use App\Support\Bmn\BmnAkses;
use App\Support\Bmn\BmnLarangan;
use App\Support\Bmn\BmnNomor;
use App\Support\Bmn\BmnReferensi;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

/** Formulir Pengajuan BMN: simpan draft, kirim, dan hapus draft. */
class BmnFormulirPengajuanService
{
    /** Kolom berkas pengajuan beserta nama field dari form dan konteksnya. */
    private const BERKAS = [
        'lampiran_berkas_id' => ['file_lampiran_id', BmnBerkas::LAMPIRAN],
        'foto_barang_berkas_id' => ['foto_barang_id', BmnBerkas::FOTO_KERUSAKAN],
        'foto_nup_berkas_id' => ['foto_nup_id', BmnBerkas::FOTO_NUP],
    ];

    public function __construct(
        private readonly BmnBerkasService $berkas,
        private readonly BmnRiwayatService $riwayat,
        private readonly BmnTiketService $tiket,
        private readonly BmnRuanganService $ruangan,
    ) {}

    public function simpanDraft(?int $id, array $form, BmnAkses $akses): BmnPengajuan
    {
        return DB::transaction(fn () => $this->tulis($id, $form, $akses, $this->muatBarang($form, $akses)), 3);
    }

    public function kirim(?int $id, array $form, BmnAkses $akses): BmnPengajuan
    {
        return DB::transaction(function () use ($id, $form, $akses) {
            $barangs = $this->muatBarang($form, $akses, kunci: true);
            $pengajuan = $this->tulis($id, $form, $akses, $barangs);
            $this->periksa($pengajuan, $barangs, $form, $akses);

            // Perbaikan barang TIK diperiksa Admin TI lebih dulu; selain itu langsung ke Admin BMN
            $posisi = $pengajuan->perbaikan() && $pengajuan->kategori === 'tik' ? BmnReferensi::ADMIN_TI : BmnReferensi::ADMIN_BMN;
            $pengajuan->fill([
                'status' => 'menunggu_persetujuan',
                'diajukan_pada' => now(),
                'tanggal_mulai' => today(),
                'kondisi_awal' => $pengajuan->perbaikan() ? $barangs->first()->kondisi : null,
            ]);
            $this->tiket->pindahPosisi($pengajuan, $posisi, 'Pengajuan dikirim.', $akses, $pengajuan->pemohon_nama);
            if ($pengajuan->perbaikan()) {
                $this->catatKeluhan($pengajuan, $barangs->first(), $akses);
            }

            return $pengajuan;
        }, 3);
    }

    public function hapusDraft(int $id, BmnAkses $akses): void
    {
        DB::transaction(function () use ($id, $akses) {
            $draft = $this->kunciDraft($id, $akses, 'Hanya draft yang dapat dihapus.');
            $berkas = array_map(fn ($kolom) => $draft->{$kolom}, array_keys(self::BERKAS));
            $draft->delete();
            $this->berkas->hapus($berkas);
        });
    }

    private function kunciDraft(int $id, BmnAkses $akses, string $pesan): BmnPengajuan
    {
        $draft = BmnPengajuan::milik($akses)->lockForUpdate()->find($id) ?? throw BmnException::tidakDitemukan('Draft');
        if ($draft->status !== 'draf') {
            throw new BmnException($pesan);
        }

        return $draft;
    }

    private function tulis(?int $id, array $form, BmnAkses $akses, Collection $barangs): BmnPengajuan
    {
        $draft = $id
            ? $this->kunciDraft($id, $akses, 'Pengajuan sudah dikirim dan tidak dapat diubah.')
            : new BmnPengajuan([
                'nomor_pengajuan' => BmnNomor::pengajuan(),
                'status' => 'draf',
                'posisi' => BmnReferensi::DRAFT,
                'dibuat_oleh_id' => $akses->user->id,
                'created_by' => $akses->user->email,
            ]);

        $jenis = $form['jenis_pengajuan'];
        $satker = $barangs->first()?->satuan_kerja_kode ?? $draft->satuan_kerja_kode ?? $akses->satkerTulis($form['satuan_kerja_kode'] ?? null);
        $draft->fill([
            'jenis_pengajuan' => $jenis,
            'satuan_kerja_kode' => $satker,
            'keperluan' => $form['keperluan'] ?? '',
            'updated_by' => $akses->user->email,
            ...$this->isiPemohon($form, $akses),
            ...$this->isiBarang($jenis, $form, $barangs),
            ...$this->isiTujuan($jenis, $form, $satker),
            ...$this->isiBerkas($draft, $jenis, $form, $satker, $akses),
        ])->save();

        $draft->barangs()->sync($barangs->values()->mapWithKeys(fn (BmnBarang $b, int $urutan) => [$b->id => [
            'urutan' => $urutan,
            'kondisi_kembali' => $jenis === BmnReferensi::PENGEMBALIAN ? ($form['kondisi_kembali'][$b->id] ?? null) : null,
        ]]));

        return $draft;
    }

    /** Hanya Admin BMN yang dapat mengajukan atas nama pegawai lain. */
    private function isiPemohon(array $form, BmnAkses $akses): array
    {
        $nip = $form['pemohon_nip_baru'] ?? null;
        if (! $akses->adminBmn || ! $nip || $nip === $akses->nip) {
            return ['pemohon_nama' => $akses->nama, 'pemohon_nip_baru' => $akses->nip, 'pemohon_email' => $akses->user->email];
        }
        $pegawai = Pegawai::select(['nama', 'nip_baru', 'email_bps'])->firstWhere('nip_baru', $nip)
            ?? throw BmnException::field('pemohon_nip_baru', 'Pegawai pemohon tidak ditemukan.');

        return ['pemohon_nama' => $pegawai->nama, 'pemohon_nip_baru' => $nip, 'pemohon_email' => $pegawai->email_bps];
    }

    /** Barang diisi manual hanya untuk usulan pengadaan; selain itu mengikuti barang pertama. */
    private function isiBarang(string $jenis, array $form, Collection $barangs): array
    {
        if ($jenis === BmnReferensi::PENGADAAN) {
            return [
                'bmn_barang_id' => null,
                'nama_barang' => $form['nama_barang'] ?? '',
                'kategori' => $form['kategori'] ?? 'tik',
                'jenis_bmn' => null,
                'merk_tipe' => $form['merk_tipe'] ?? null,
                'jumlah' => $form['jumlah'] ?? 1,
            ];
        }
        $utama = $barangs->first();

        return [
            'bmn_barang_id' => $utama?->id,
            'nama_barang' => $utama?->nama_barang ?? '',
            'kategori' => $utama?->kategori ?? 'tik',
            'jenis_bmn' => $utama?->jenis_bmn,
            'merk_tipe' => mb_substr(trim("{$utama?->merk} {$utama?->tipe}"), 0, 150) ?: null,
            'jumlah' => $barangs->count(),
        ];
    }

    private function isiTujuan(string $jenis, array $form, string $satker): array
    {
        $nip = $jenis === BmnReferensi::PENYERAHAN ? ($form['target_pemegang_nip'] ?? null) : null;
        $ruanganId = $jenis === BmnReferensi::PENYERAHAN ? ($form['target_ruangan_id'] ?? null) : null;
        $nama = $nip ? Pegawai::where('nip_baru', $nip)->value('nama') : null;
        if ($nip && ! $nama) {
            throw BmnException::field('target_pemegang_nip', 'Pegawai pemegang baru tidak ditemukan.');
        }

        return [
            'target_pemegang_nip' => $nip,
            'target_pemegang_nama' => $nama,
            'target_ruangan_id' => $ruanganId ? $this->ruangan->cariUntukSatker($ruanganId, $satker, 'target_ruangan_id')->id : null,
        ];
    }

    /** Berkas draft yang diganti atau dilepas ikut dihapus, karena belum dirujuk data lain. */
    private function isiBerkas(BmnPengajuan $draft, string $jenis, array $form, string $satker, BmnAkses $akses): array
    {
        $isi = [];
        foreach (self::BERKAS as $kolom => [$field, $konteks]) {
            $dipakai = $konteks === BmnBerkas::LAMPIRAN || $jenis === BmnReferensi::PEMELIHARAAN;
            $isi[$kolom] = $this->berkas->lekatkan($dipakai ? ($form[$field] ?? null) : null, $konteks, $akses, $satker, $draft->{$kolom})?->id;
        }
        $dilepas = array_filter(array_keys($isi), fn ($kolom) => $draft->{$kolom} && $draft->{$kolom} !== $isi[$kolom]);
        if ($dilepas) {
            $this->berkas->hapus(array_map(fn ($kolom) => $draft->{$kolom}, $dilepas));
        }

        return $isi;
    }

    /** Barang menurut urutan pilihan. Saat dikirim, barisnya dikunci agar tidak diajukan bersamaan. */
    private function muatBarang(array $form, BmnAkses $akses, bool $kunci = false): Collection
    {
        $ids = $form['jenis_pengajuan'] === BmnReferensi::PENGADAAN ? [] : array_values(array_unique($form['daftar_barang_ids'] ?? []));
        if (! $ids) {
            return new Collection;
        }
        if ($kunci) {
            BmnBarang::whereIn('id', $ids)->orderBy('id')->lockForUpdate()->pluck('id');
        }
        $barangs = $akses->batasiSatker(BmnBarang::query())->denganKonteks()->whereIn('id', $ids)->get();
        if ($barangs->count() < count($ids)) {
            throw BmnException::tidakDitemukan('Barang');
        }
        if ($barangs->unique('satuan_kerja_kode')->count() > 1) {
            throw BmnException::field('daftar_barang_ids', 'Barang dalam satu pengajuan harus berasal dari satker yang sama.');
        }

        return $barangs->sortBy(fn ($b) => array_search($b->id, $ids, true))->values();
    }

    private function periksa(BmnPengajuan $p, Collection $barangs, array $form, BmnAkses $akses): void
    {
        if ($p->jenis_pengajuan === BmnReferensi::PENGADAAN) {
            return;
        }
        if ($p->jenis_pengajuan === BmnReferensi::PENGEMBALIAN) {
            $this->periksaPengembalian($p, $barangs, $form, $akses);

            return;
        }
        foreach ($barangs as $barang) {
            if ($alasan = BmnLarangan::alasan($barang, $p->jenis_pengajuan)) {
                throw BmnException::field('daftar_barang_ids', "{$barang->sebutan}: {$alasan}");
            }
        }
    }

    private function periksaPengembalian(BmnPengajuan $p, Collection $barangs, array $form, BmnAkses $akses): void
    {
        $ids = $barangs->pluck('id');
        $dipinjam = DB::table('bmn_pengajuan_barangs')->whereNull('dikembalikan_pada')->whereIn('bmn_barang_id', $ids)
            ->whereIn('bmn_pengajuan_id', BmnPengajuanService::pinjaman(BmnPengajuan::query(), $p->pemohon_nip_baru, $akses->user->id)->select('id'))
            ->distinct()->count('bmn_barang_id');
        if ($dipinjam < $ids->count()) {
            throw BmnException::field('daftar_barang_ids', 'Ada barang yang bukan pinjaman aktif pemohon.');
        }

        $sudahDiajukan = $barangs->contains(fn (BmnBarang $b) => $b->tiketAktif->contains('jenis_pengajuan', BmnReferensi::PENGEMBALIAN));
        if ($sudahDiajukan) {
            throw BmnException::field('daftar_barang_ids', 'Pengembalian barang ini sudah diajukan dan menunggu Admin BMN.');
        }
        if ($ids->contains(fn ($id) => empty($form['kondisi_kembali'][$id]))) {
            throw BmnException::field('kondisi_kembali', 'Isi kondisi fisik setiap barang yang dikembalikan.');
        }
    }

    /**
     * Barang Baik yang dilaporkan rusak langsung ditandai ada kendala; kondisi lain tidak berubah.
     * Laporan dan kedua fotonya selalu masuk histori barang.
     */
    private function catatKeluhan(BmnPengajuan $p, BmnBarang $barang, BmnAkses $akses): void
    {
        $riwayat = [
            'bmn_pengajuan_id' => $p->id,
            'jenis_aktivitas' => 'pemeliharaan',
            'catatan' => "Perbaikan diajukan {$p->pemohon_nama}: {$p->keperluan} ({$p->nomor_pengajuan})",
            'lampiran' => BmnRiwayatService::lampiran(['Foto barang / kerusakan' => $p->fotoBarang, 'Foto stiker NUP' => $p->fotoNup]),
        ];
        if ($barang->kondisi === BmnReferensi::BAIK) {
            $this->riwayat->ubahKondisi($barang, BmnReferensi::KENDALA, $akses, $riwayat);
        } else {
            $this->riwayat->catat($barang, $akses, $riwayat);
        }
    }
}
