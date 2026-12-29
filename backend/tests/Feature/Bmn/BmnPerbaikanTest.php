<?php

namespace Tests\Feature\Bmn;

use App\Models\BmnPengajuan;
use App\Support\Bmn\BmnReferensi;
use Illuminate\Support\Carbon;

/** Seluruh transisi tiket perbaikan. */
class BmnPerbaikanTest extends BmnTestCase
{
    public function test_alur_lengkap_barang_tik_lewat_dua_rekanan(): void
    {
        $pemohon = $this->pengguna();
        [$ti, $admin] = [$this->adminTi(), $this->admin()];
        [$satu, $dua] = [$this->rekanan('CV Satu'), $this->rekanan('CV Dua')];
        $barang = $this->barang(['nama_pengguna' => 'Sari', 'status_penggunaan' => BmnReferensi::DIGUNAKAN]);

        $id = $this->ajukanPerbaikan($pemohon, $barang);
        $this->assertSame('Baik - Ada Kendala', $barang->fresh()->kondisi);
        $this->aksi($admin, $id, 'teruskan-rekanan', ['rekanan_id' => $satu->id])->assertUnprocessable();

        $this->sebagai($ti)->getJson('/api/bmn/tindak-lanjut')->assertJsonPath('data.total', 1)->assertJsonPath('summary.admin_ti', 1);
        $this->aksi($ti, $id, 'rekomendasi-ti')->assertUnprocessable()->assertJsonPath('message', 'Rekomendasi Tim TI wajib diisi.');
        $this->aksi($ti, $id, 'rekomendasi-ti', ['rekomendasi' => 'Ganti kabel layar.'])->assertOk()->assertJsonPath('data.posisi', 'admin_bmn');

        $this->aksi($admin, $id, 'setujui')->assertUnprocessable()->assertJsonPath('message', 'Perbaikan diproses lewat langkah perbaikan.');
        $this->aksi($admin, $id, 'teruskan-rekanan', ['rekanan_id' => 999])->assertUnprocessable()->assertJsonValidationErrorFor('rekanan_id');
        $this->aksi($admin, $id, 'teruskan-rekanan', ['rekanan_id' => $satu->id])->assertOk()->assertJsonPath('data.posisi', 'rekanan');
        $this->assertSame(BmnReferensi::PEMELIHARAAN_BERJALAN, $barang->fresh()->status_penggunaan);
        $this->aksi($admin, $id, 'ganti-rekanan', ['rekanan_id' => $satu->id, 'alasan' => 'x'])->assertUnprocessable();
        $this->aksi($admin, $id, 'ganti-rekanan', ['rekanan_id' => $dua->id, 'alasan' => 'Tidak ada suku cadang'])->assertOk();

        $nota = $this->unggah($admin, 'pdf');
        $this->aksi($admin, $id, 'selesaikan-perbaikan', ['nota_id' => $nota])->assertOk()->assertJsonPath('data.posisi', 'serah_kembali');
        $this->aksi($admin, $id, 'nota', ['nota_id' => $this->unggah($admin)])->assertOk();
        $this->aksi($admin, $id, 'serah-kembali')->assertOk()->assertJsonPath('data.posisi', 'selesai');

        $barang->refresh();
        $this->assertSame(['Baik', BmnReferensi::DIGUNAKAN, 'Sari'], [$barang->kondisi, $barang->status_penggunaan, $barang->nama_pengguna]);
        $this->sebagai($pemohon)->getJson("/api/bmn/pengajuans/{$id}")->assertOk()
            ->assertJsonPath('data.hasil', 'selesai')
            ->assertJsonPath('data.riwayat_rekanan.0.hasil', 'Tidak sanggup')
            ->assertJsonPath('data.riwayat_rekanan.1.nama', 'CV Dua')
            ->assertJsonCount(6, 'data.riwayat_posisi');
        // Rekanan yang pernah bertugas tidak dapat dihapus
        $this->sebagai($admin)->deleteJson("/api/bmn/rekanans/{$satu->id}")->assertUnprocessable();

        $this->getJson('/api/bmn/tindak-lanjut/rekap-pemeliharaan?dari='.today()->toDateString().'&sampai='.today()->toDateString())
            ->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.rekomendasi_tim_ti', 'Ganti kabel layar.')->assertJsonPath('data.0.ada_foto_nup', true)->assertJsonPath('data.0.nama_nota', 'foto.jpg');
        $this->getJson('/api/bmn/tindak-lanjut/rekap-pemeliharaan?sampai='.today()->subDay()->toDateString())->assertJsonCount(0, 'data');
        $this->getJson('/api/bmn/tindak-lanjut/rekap-pemeliharaan?dari=2026-02-01&sampai=2026-01-01')->assertUnprocessable();
    }

    public function test_barang_non_tik_langsung_ke_admin_bmn_dan_tidak_masuk_antrean_ti(): void
    {
        $id = $this->ajukanPerbaikan($this->pengguna(), $this->barang(['kategori' => 'non_tik', 'jenis_bmn' => 'AC']));
        $this->assertSame('admin_bmn', BmnPengajuan::find($id)->posisi);
        $this->sebagai($this->adminTi())->getJson('/api/bmn/tindak-lanjut')->assertJsonPath('data.total', 0);
    }

    public function test_selesai_langsung_mengikuti_pilihan_kondisi(): void
    {
        $admin = $this->admin();
        $kasus = [
            ['Baik', 'selesai_langsung', 'Baik'],
            ['Baik', 'ditutup_kendala', 'Baik - Ada Kendala'],
            ['Baik', 'ditutup_belum_bisa', 'Baik - Tidak Bisa Digunakan'],
            ['Rusak Ringan', 'ditutup_kendala', 'Rusak Ringan'],
            ['Rusak Berat', 'ditutup_belum_bisa', 'Rusak Berat'],
        ];
        foreach ($kasus as [$awal, $hasil, $akhir]) {
            $barang = $this->barang(['kategori' => 'non_tik', 'kondisi' => $awal]);
            $id = $this->ajukanPerbaikan($this->pengguna(), $barang);
            $this->aksi($admin, $id, 'selesaikan-langsung', ['catatan' => 'ok'])->assertUnprocessable()->assertJsonPath('message', 'Kondisi akhir barang wajib dipilih.');
            $this->aksi($admin, $id, 'selesaikan-langsung', ['hasil' => $hasil, 'catatan' => 'Sudah dicek'])->assertOk()->assertJsonPath('data.status', 'selesai');
            $this->assertSame($akhir, $barang->fresh()->kondisi, "{$awal} / {$hasil}");
        }
    }

    public function test_tunda_lanjut_dan_tutup(): void
    {
        $admin = $this->admin();
        $rekanan = $this->rekanan();
        $barang = $this->barang(['kategori' => 'non_tik']);
        $id = $this->ajukanPerbaikan($this->pengguna(), $barang);
        $this->aksi($admin, $id, 'tunda')->assertUnprocessable()->assertJsonPath('message', 'Alasan penundaan wajib diisi.');
        $this->aksi($admin, $id, 'tunda', ['alasan' => 'Menunggu dana'])->assertOk()->assertJsonPath('data.posisi', 'ditunda');
        $this->assertSame('Baik - Tidak Bisa Digunakan', $barang->fresh()->kondisi);
        $this->aksi($admin, $id, 'teruskan-rekanan', ['rekanan_id' => $rekanan->id])->assertOk();
        $this->aksi($admin, $id, 'tunda', ['alasan' => 'Suku cadang habis', 'tutup' => true])->assertOk()->assertJsonPath('data.posisi', 'selesai');
        $this->assertSame(BmnReferensi::TERSEDIA, $barang->fresh()->status_penggunaan);
    }

    public function test_tidak_bisa_diperbaiki_masuk_gudang_yang_dibuat_otomatis(): void
    {
        $admin = $this->admin();
        $barang = $this->barang(['kategori' => 'non_tik', 'nama_pengguna' => 'Sari']);
        $id = $this->ajukanPerbaikan($this->pengguna(), $barang);
        $this->aksi($admin, $id, 'tidak-bisa-diperbaiki', ['alasan' => 'Mesin hangus'])->assertOk();
        $barang->refresh();
        $this->assertSame(['Rusak Berat', 'Gudang BMN', $admin->nip_baru], [$barang->kondisi, $barang->lokasi_ruangan, $barang->pegawai_nip_baru]);
        $this->sebagai($admin)->getJson('/api/bmn/penghapusan/penampungan')->assertJsonPath('data.total', 1)->assertJsonPath('data.data.0.aksi_usulan', 'tandai');
    }

    public function test_penolakan_mengembalikan_kondisi_semula(): void
    {
        $barang = $this->barang(['kategori' => 'non_tik']);
        $id = $this->ajukanPerbaikan($pemohon = $this->pengguna(), $barang);
        $this->aksi($admin = $this->admin(), $id, 'tolak')->assertJsonPath('message', 'Alasan penolakan wajib diisi.');
        $this->aksi($admin, $id, 'tolak', ['alasan' => 'Masih garansi'])->assertOk()->assertJsonPath('data.status', 'ditolak');
        $this->assertSame('Baik', $barang->fresh()->kondisi);
        $this->sebagai($pemohon)->getJson('/api/bmn/pengajuans?kelompok=ditolak')->assertJsonPath('data.total', 1);
    }

    public function test_aksi_perbaikan_tidak_berlaku_untuk_peminjaman(): void
    {
        $id = $this->ajukan($this->pengguna(), ['jenis_pengajuan' => 'peminjaman', 'daftar_barang_ids' => [$this->barang()->id]]);
        $this->aksi($this->admin(), $id, 'tidak-bisa-diperbaiki', ['alasan' => 'x'])->assertUnprocessable()->assertJsonPath('message', 'Aksi ini hanya untuk perbaikan.');
        $this->aksi($this->admin(self::SATKER_LAIN), $id, 'setujui')->assertNotFound();
    }

    public function test_sla_berhenti_saat_ditunda_dan_akhir_pekan_tidak_dihitung(): void
    {
        // Senin 7 Desember 2026
        Carbon::setTestNow('2026-12-07 09:00:00');
        $id = $this->ajukanPerbaikan($this->pengguna(), $this->barang(['kategori' => 'non_tik']));
        $admin = $this->admin();
        $lewat = fn () => $this->sebagai($admin)->getJson('/api/bmn/tindak-lanjut?hanya_lewat=true')->json('data.total');

        Carbon::setTestNow('2026-12-14 09:00:00');
        $this->assertSame(0, $lewat());
        Carbon::setTestNow('2026-12-15 09:00:00');
        $this->assertSame(1, $lewat());
        $this->getJson('/api/bmn/tindak-lanjut')->assertJsonPath('data.data.0.sla.hari', 6)->assertJsonPath('data.data.0.sla.lewat', true);
        $this->getJson('/api/bmn/barangs/summary')->assertJsonPath('data.lewat_sla', 1);
        $this->getJson('/api/bmn/barangs/kelompok/orang')->assertJsonPath('data.data.0.lewat_sla', true);

        $this->aksi($admin, $id, 'tunda', ['alasan' => 'Dana'])->assertOk();
        Carbon::setTestNow('2026-12-30 09:00:00');
        $this->assertSame(0, $lewat());
    }
}
