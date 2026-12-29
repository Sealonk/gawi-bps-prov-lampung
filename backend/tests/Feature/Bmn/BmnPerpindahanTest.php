<?php

namespace Tests\Feature\Bmn;

class BmnPerpindahanTest extends BmnTestCase
{
    public function test_laporan_pegawai_menunggu_lalu_disetujui(): void
    {
        [$asal, $tujuan] = [$this->ruangan('Asal'), $this->ruangan('Tujuan')];
        $barang = $this->barang(['ruangan_id' => $asal->id, 'lokasi_ruangan' => $asal->label]);
        $url = "/api/bmn/barangs/{$barang->id}/perpindahan";
        $pegawai = $this->pengguna();

        $this->sebagai($pegawai)->postJson($url)->assertJsonPath('errors.ruangan_id.0', 'Ruangan tujuan wajib diisi.');
        $this->postJson($url, ['ruangan_id' => $asal->id])->assertUnprocessable();
        $id = $this->postJson($url, ['ruangan_id' => $tujuan->id, 'catatan' => 'Pindah tim', 'metode' => 'qr_scan'])
            ->assertCreated()->assertJsonPath('data.status', 'menunggu')->json('data.id');
        $this->assertSame($asal->id, $barang->fresh()->ruangan_id);
        $this->postJson($url, ['ruangan_id' => $tujuan->id])->assertJsonPath('message', 'Perpindahan barang ini menunggu persetujuan Admin BMN.');
        $this->getJson("/api/bmn/barangs/{$barang->id}")->assertJsonPath('data.perpindahan_menunggu.id', $id);

        $this->sebagai($this->admin())->getJson('/api/bmn/perpindahans')->assertJsonCount(1, 'data')->assertJsonPath('data.0.barang.id', $barang->id);
        $this->postJson("/api/bmn/perpindahans/{$id}/setujui")->assertOk();
        $this->assertSame('Lantai 1 - Tujuan', $barang->fresh()->lokasi_ruangan);
        $this->assertDatabaseHas('bmn_barang_riwayats', ['jenis_aktivitas' => 'perpindahan_lokasi', 'metode_pencatatan' => 'qr_scan']);
        $this->postJson("/api/bmn/perpindahans/{$id}/setujui")->assertJsonPath('message', 'Laporan ini sudah diputuskan.');
        $this->getJson('/api/bmn/perpindahans')->assertJsonPath('data', []);
    }

    public function test_admin_langsung_memindahkan_dan_penolakan_wajib_beralasan(): void
    {
        $tujuan = $this->ruangan();
        $barang = $this->barang();
        $this->sebagai($this->admin())->postJson("/api/bmn/barangs/{$barang->id}/perpindahan", ['ruangan_id' => $tujuan->id])
            ->assertJsonPath('message', 'Lokasi barang sudah diperbarui.');
        $this->assertSame($tujuan->id, $barang->fresh()->ruangan_id);

        $lain = $this->barang();
        $id = $this->sebagai($this->pengguna())->postJson("/api/bmn/barangs/{$lain->id}/perpindahan", ['ruangan_id' => $tujuan->id])->json('data.id');
        $this->sebagai($this->admin())->postJson("/api/bmn/perpindahans/{$id}/tolak")->assertUnprocessable();
        $this->postJson("/api/bmn/perpindahans/{$id}/tolak", ['alasan' => 'Salah ruangan'])->assertOk()->assertJsonPath('data.alasan_tolak', 'Salah ruangan');
        $this->assertNull($lain->fresh()->ruangan_id);
    }

    public function test_persetujuan_ditolak_bila_lokasi_sudah_berubah(): void
    {
        [$a, $b] = [$this->ruangan('A'), $this->ruangan('B')];
        $barang = $this->barang();
        $id = $this->sebagai($this->pengguna())->postJson("/api/bmn/barangs/{$barang->id}/perpindahan", ['ruangan_id' => $a->id])->json('data.id');
        $barang->update(['ruangan_id' => $b->id, 'lokasi_ruangan' => $b->label]);
        $this->sebagai($this->admin())->postJson("/api/bmn/perpindahans/{$id}/setujui")->assertUnprocessable();
        $this->assertDatabaseHas('bmn_perpindahans', ['id' => $id, 'status' => 'menunggu']);
        $this->sebagai($this->admin(self::SATKER_LAIN))->postJson("/api/bmn/perpindahans/{$id}/setujui")->assertNotFound();
    }

    public function test_ruangan_satker_lain_dan_barang_dipinjam_ditolak(): void
    {
        $barang = $this->barang();
        $asing = $this->ruangan('Asing', ['satuan_kerja_kode' => self::SATKER_LAIN]);
        $pegawai = $this->pengguna();
        $this->sebagai($pegawai)->postJson("/api/bmn/barangs/{$barang->id}/perpindahan", ['ruangan_id' => $asing->id])->assertJsonValidationErrorFor('ruangan_id');
        $this->aksi($this->admin(), $this->ajukan($pegawai, ['jenis_pengajuan' => 'peminjaman', 'daftar_barang_ids' => [$barang->id]]), 'setujui')->assertOk();
        $this->sebagai($pegawai)->postJson("/api/bmn/barangs/{$barang->id}/perpindahan", ['ruangan_id' => $this->ruangan()->id])
            ->assertJsonPath('message', 'Barang sedang dipinjam, jadi bukan perpindahan permanen.');
    }
}
