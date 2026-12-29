<?php

namespace Tests\Feature\Bmn;

use App\Models\BmnBerkas;
use App\Models\BmnPengajuan;
use App\Services\BMN\BmnBastDocumentService;
use App\Support\Bmn\BmnReferensi;

/** Draft, pengiriman, peminjaman, pengembalian, penyerahan, dan usulan pengadaan. */
class BmnPengajuanTest extends BmnTestCase
{
    public function test_draft_pertama_kosong_dapat_disimpan_diubah_dan_dihapus(): void
    {
        $pegawai = $this->pengguna();
        $this->sebagai($pegawai);
        $draft = $this->postJson('/api/bmn/pengajuans', ['jenis_pengajuan' => 'peminjaman'])->assertCreated();
        $id = $draft->json('data.id');
        $this->assertSame('BMN/'.now()->format('Y/m').'/0001', $draft->json('data.nomor_pengajuan'));

        $barang = $this->barang();
        $lampiran = $this->unggah($pegawai, 'pdf');
        $this->putJson("/api/bmn/pengajuans/{$id}", [
            'jenis_pengajuan' => 'peminjaman', 'daftar_barang_ids' => [$barang->id], 'keperluan' => 'Rapat', 'file_lampiran_id' => $lampiran,
        ])->assertOk();
        $this->getJson("/api/bmn/pengajuans/{$id}/draft")->assertOk()
            ->assertJsonPath('data.daftar_barang_ids', [$barang->id])
            ->assertJsonPath('data.file_lampiran.id', $lampiran)
            ->assertJsonPath('data.pemohon_nip_baru', $pegawai->nip_baru);
        // Draft belum membuat barang dianggap punya tiket aktif
        $this->getJson("/api/bmn/barangs/{$barang->id}")->assertJsonPath('data.tiket_aktif', null);

        // Draft tidak terlihat pengguna lain, termasuk Admin BMN
        foreach ([$this->pengguna(), $this->admin()] as $lain) {
            $this->sebagai($lain)->getJson("/api/bmn/pengajuans/{$id}")->assertNotFound();
            $this->getJson("/api/bmn/pengajuans/{$id}/draft")->assertNotFound();
            $this->deleteJson("/api/bmn/pengajuans/{$id}")->assertNotFound();
        }

        $this->sebagai($pegawai)->deleteJson("/api/bmn/pengajuans/{$id}")->assertOk();
        $this->assertSame(0, BmnPengajuan::count());
        $this->assertSame(0, BmnBerkas::count());
    }

    public function test_kelengkapan_diperiksa_saat_dikirim(): void
    {
        $this->sebagai($this->pengguna());
        $kirim = fn (array $isi) => $this->postJson('/api/bmn/pengajuans/kirim', $isi)->assertUnprocessable();

        $kirim([])->assertJsonPath('errors.jenis_pengajuan.0', 'Layanan wajib diisi.');
        $kirim(['jenis_pengajuan' => 'peminjaman'])->assertJsonPath('errors.daftar_barang_ids.0', 'Pilih minimal satu barang.')
            ->assertJsonPath('errors.keperluan.0', 'Keperluan wajib diisi.');
        $kirim(['jenis_pengajuan' => 'pemeliharaan', 'keperluan' => 'Rusak', 'daftar_barang_ids' => [$this->barang()->id]])
            ->assertJsonPath('message', 'Foto barang dan foto stiker NUP wajib diunggah untuk perbaikan.');
        $kirim(['jenis_pengajuan' => 'penyerahan', 'keperluan' => 'x', 'daftar_barang_ids' => [$this->barang()->id]])
            ->assertJsonPath('errors.target_pemegang_nip.0', 'Pemegang baru wajib diisi.');
        $kirim(['jenis_pengajuan' => 'pengadaan_baru', 'keperluan' => 'x'])->assertJsonValidationErrors(['nama_barang', 'jumlah']);
        $this->assertSame(0, BmnPengajuan::count());
    }

    public function test_peminjaman_dan_pengembalian_bertahap(): void
    {
        $pegawai = $this->pengguna();
        $admin = $this->admin();
        [$a, $b] = [$this->barang(), $this->barang()];
        $ids = [$b->id, $a->id];

        $id = $this->ajukan($pegawai, ['jenis_pengajuan' => 'peminjaman', 'daftar_barang_ids' => $ids]);
        $this->getJson("/api/bmn/pengajuans/{$id}")->assertJsonPath('data.posisi', 'admin_bmn')->assertJsonPath('data.daftar_barang_ids', $ids);
        // Barang yang sudah diajukan tidak dapat diajukan lagi
        $this->sebagai($this->pengguna())->postJson('/api/bmn/pengajuans/kirim', ['jenis_pengajuan' => 'peminjaman', 'keperluan' => 'x', 'daftar_barang_ids' => [$a->id]])
            ->assertUnprocessable()->assertJsonValidationErrorFor('daftar_barang_ids');

        $this->aksi($admin, $id, 'setujui')->assertOk()->assertJsonPath('data.posisi', 'dipinjam')
            ->assertJsonPath('data.bast_nomor', 'BAST/'.self::SATKER.'/'.now()->year.'/0001');
        $this->assertSame($pegawai->nip_baru, $a->fresh()->pegawai_nip_baru);
        $this->aksi($admin, $id, 'setujui')->assertUnprocessable();

        $this->sebagai($pegawai)->getJson('/api/bmn/pengajuans/pinjaman-aktif')->assertJsonCount(2, 'data');
        $form = fn (array $isi) => ['jenis_pengajuan' => 'pengembalian', 'keperluan' => 'Selesai dipakai', ...$isi];
        $this->postJson('/api/bmn/pengajuans/kirim', $form(['daftar_barang_ids' => [$a->id]]))
            ->assertJsonPath('message', 'Isi kondisi fisik setiap barang yang dikembalikan.');
        $this->postJson('/api/bmn/pengajuans/kirim', $form(['daftar_barang_ids' => [$a->id], 'kondisi_kembali' => [$a->id => 'Rusak Berat']]))->assertUnprocessable();

        $kembaliA = $this->ajukan($pegawai, $form(['daftar_barang_ids' => [$a->id], 'kondisi_kembali' => [$a->id => 'Baik - Ada Kendala']]));
        $this->postJson('/api/bmn/pengajuans/kirim', $form(['daftar_barang_ids' => [$a->id], 'kondisi_kembali' => [$a->id => 'Baik']]))
            ->assertJsonPath('message', 'Pengembalian barang ini sudah diajukan dan menunggu Admin BMN.');
        $this->aksi($admin, $kembaliA, 'setujui')->assertOk()->assertJsonPath('data.posisi', 'selesai');
        $this->assertSame(['Baik - Ada Kendala', null, BmnReferensi::TERSEDIA], [$a->fresh()->kondisi, $a->fresh()->nama_pengguna, $a->fresh()->status_penggunaan]);
        $this->assertSame('dipinjam', BmnPengajuan::find($id)->posisi);
        $this->sebagai($pegawai)->getJson('/api/bmn/pengajuans/pinjaman-aktif')->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $b->id);

        $kembaliB = $this->ajukan($pegawai, $form(['daftar_barang_ids' => [$b->id], 'kondisi_kembali' => [$b->id => 'Baik']]));
        $this->aksi($admin, $kembaliB, 'setujui')->assertOk();
        $this->assertSame('selesai', BmnPengajuan::find($id)->posisi);

        // Setelah kembali, barang dapat dipinjam lagi
        $this->ajukan($this->pengguna(), ['jenis_pengajuan' => 'peminjaman', 'daftar_barang_ids' => [$b->id]]);
    }

    public function test_pengembalian_barang_yang_tidak_dipinjam_ditolak(): void
    {
        $barang = $this->barang();
        $this->sebagai($this->pengguna())->postJson('/api/bmn/pengajuans/kirim', [
            'jenis_pengajuan' => 'pengembalian', 'keperluan' => 'x', 'daftar_barang_ids' => [$barang->id], 'kondisi_kembali' => [$barang->id => 'Baik'],
        ])->assertUnprocessable()->assertJsonPath('message', 'Ada barang yang bukan pinjaman aktif pemohon.');
    }

    public function test_barang_rusak_atau_dipakai_tidak_dapat_dipinjam(): void
    {
        $this->sebagai($this->pengguna());
        foreach ([['kondisi' => 'Rusak Ringan'], ['status_penggunaan' => BmnReferensi::DIGUNAKAN], ['terkunci' => true], ['satuan_kerja_kode' => self::SATKER_LAIN]] as $isi) {
            $respons = $this->postJson('/api/bmn/pengajuans/kirim', ['jenis_pengajuan' => 'peminjaman', 'keperluan' => 'x', 'daftar_barang_ids' => [$this->barang($isi)->id]]);
            $this->assertContains($respons->status(), [422, 404]);
        }
        $this->assertSame(0, BmnPengajuan::count());
    }

    public function test_penyerahan_memindahkan_pemegang_dan_ruangan(): void
    {
        $penerima = $this->pengguna();
        $ruangan = $this->ruangan('Ruang Baru');
        $barang = $this->barang(['nama_pengguna' => 'Pemegang Lama']);
        $id = $this->ajukan($this->pengguna(), [
            'jenis_pengajuan' => 'penyerahan', 'daftar_barang_ids' => [$barang->id],
            'target_pemegang_nip' => $penerima->nip_baru, 'target_ruangan_id' => $ruangan->id,
        ]);
        $this->aksi($this->admin(), $id, 'setujui', ['bast_nomor' => 'B-01/BPS/2026'])->assertOk()->assertJsonPath('data.bast_nomor', 'B-01/BPS/2026');
        $barang->refresh();
        $this->assertSame([$penerima->nip_baru, $ruangan->id, 'Lantai 1 - Ruang Baru'], [$barang->pegawai_nip_baru, $barang->ruangan_id, $barang->lokasi_ruangan]);
        $this->assertDatabaseHas('bmn_barang_riwayats', ['jenis_aktivitas' => 'mutasi_pemegang', 'pemegang_sebelum_nama' => 'Pemegang Lama']);
    }

    public function test_usulan_diterima_lalu_barang_didaftarkan_sekali(): void
    {
        $admin = $this->admin();
        $id = $this->ajukan($this->pengguna(), ['jenis_pengajuan' => 'pengadaan_baru', 'nama_barang' => 'Printer', 'kategori' => 'tik', 'jumlah' => 2]);
        $daftar = fn () => $this->sebagai($admin)->postJson('/api/bmn/barangs/bulk', ['pengajuan_id' => $id, 'barangs' => [
            ['kategori' => 'tik', 'jenis_bmn' => 'Printer', 'kode_barang' => '3100203003', 'nup' => 1, 'nama_barang' => 'Printer'],
        ]]);
        $daftar()->assertUnprocessable();
        $this->aksi($admin, $id, 'setujui')->assertOk()->assertJsonPath('data.bast_nomor', null);
        $daftar()->assertCreated();
        $this->getJson("/api/bmn/pengajuans/{$id}")->assertJsonCount(1, 'data.barang_didaftarkan_ids');
        $daftar()->assertUnprocessable()->assertJsonPath('message', 'Barang dari usulan ini sudah didaftarkan atau usulannya belum diterima.');
    }

    public function test_admin_mengajukan_atas_nama_pegawai_sedangkan_pegawai_tidak_bisa(): void
    {
        $lain = $this->pengguna();
        $form = ['jenis_pengajuan' => 'pengadaan_baru', 'nama_barang' => 'Kursi', 'jumlah' => 1, 'pemohon_nip_baru' => $lain->nip_baru];
        $pegawai = $this->pengguna();
        $id = $this->ajukan($pegawai, $form);
        $this->assertSame($pegawai->nip_baru, BmnPengajuan::find($id)->pemohon_nip_baru);
        $id = $this->ajukan($this->admin(), $form);
        $this->assertSame($lain->nip_baru, BmnPengajuan::find($id)->pemohon_nip_baru);
        $this->sebagai($lain)->getJson('/api/bmn/pengajuans')->assertJsonPath('data.total', 1);
    }

    public function test_daftar_hanya_milik_sendiri_dan_admin_melihat_satkernya(): void
    {
        $pegawai = $this->pengguna();
        $usulan = ['jenis_pengajuan' => 'pengadaan_baru', 'nama_barang' => 'Kursi', 'jumlah' => 1];
        $id = $this->ajukan($pegawai, $usulan);
        $this->ajukan($this->pengguna(null, self::SATKER_LAIN), $usulan);
        $this->postJson('/api/bmn/pengajuans', $usulan);

        $this->sebagai($pegawai)->getJson('/api/bmn/pengajuans')->assertJsonPath('data.total', 1)->assertJsonPath('summary.proses', 1);
        $this->sebagai($this->pengguna())->getJson("/api/bmn/pengajuans/{$id}")->assertNotFound();
        $this->sebagai($this->admin())->getJson('/api/bmn/pengajuans?kelompok=proses&jenis=pengadaan_baru&search=kursi')->assertJsonPath('data.total', 1);
        $this->sebagai($this->pengguna('bmn-superadmin', null))->getJson('/api/bmn/pengajuans')->assertJsonPath('data.total', 2);
    }

    public function test_pdf_bast_dan_nama_file_tanpa_garis_miring(): void
    {
        $pegawai = $this->pengguna();
        $id = $this->ajukan($pegawai, ['jenis_pengajuan' => 'peminjaman', 'daftar_barang_ids' => [$this->barang()->id]]);
        $this->getJson("/api/bmn/pengajuans/{$id}/bast")->assertUnprocessable();
        $this->aksi($this->admin(), $id, 'setujui')->assertOk();

        $respons = $this->sebagai($pegawai)->get("/api/bmn/pengajuans/{$id}/bast")->assertOk()->assertHeader('Content-Type', 'application/pdf');
        $this->assertStringStartsWith('%PDF', $respons->getContent());
        $this->assertStringContainsString('filename="BAST-'.self::SATKER.'-'.now()->year.'-0001.pdf"', $respons->headers->get('Content-Disposition'));
        $this->sebagai($this->pengguna())->getJson("/api/bmn/pengajuans/{$id}/bast")->assertNotFound();
        $this->assertSame('BAST-B-01-BPS-2026.pdf', BmnBastDocumentService::namaFile('B-01/BPS/2026'));
        $this->assertSame('BAST-a-b.pdf', BmnBastDocumentService::namaFile('../a\\"b'));
    }
}
