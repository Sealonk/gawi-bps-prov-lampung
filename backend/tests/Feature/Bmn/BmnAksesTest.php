<?php

namespace Tests\Feature\Bmn;

/** Halaman dengan tabel kosong dan pembatasan akses. */
class BmnAksesTest extends BmnTestCase
{
    private const DAFTAR = [
        'barangs', 'barangs/kelompok/orang', 'barangs/kelompok/ruangan', 'ruangans', 'rekanans', 'pengajuans',
        'tindak-lanjut', 'penghapusan/penampungan', 'penghapusan/sk',
    ];

    private const KHUSUS_ADMIN = [
        ['get', 'ruangans'], ['post', 'ruangans'], ['put', 'ruangans/1'], ['delete', 'ruangans/1'], ['post', 'ruangans/1/ganti-token'],
        ['get', 'rekanans'], ['post', 'rekanans'], ['put', 'rekanans/1'], ['delete', 'rekanans/1'],
        ['post', 'barangs/bulk'], ['put', 'barangs/1'], ['delete', 'barangs/1'], ['get', 'barangs/kondisi'], ['post', 'barangs/kondisi'],
        ['get', 'barangs/export'], ['get', 'barangs/nup-berikutnya'], ['post', 'barangs/cek-nup'],
        ['get', 'perpindahans'], ['post', 'perpindahans/1/setujui'], ['post', 'perpindahans/1/tolak'],
        ['get', 'penghapusan/penampungan'], ['post', 'penghapusan/usulkan'], ['post', 'penghapusan/batalkan'],
        ['get', 'penghapusan/sk'], ['get', 'penghapusan/sk/kandidat'], ['post', 'penghapusan/sk'], ['put', 'penghapusan/sk/1'],
        ['delete', 'penghapusan/sk/1'], ['post', 'penghapusan/sk/1/selesaikan'],
        ['post', 'ruangans/1/snapshots'], ['put', 'snapshots/1/pdf'],
        ['post', 'tindak-lanjut/1/setujui'], ['post', 'tindak-lanjut/1/tolak'], ['post', 'tindak-lanjut/1/teruskan-rekanan'],
        ['post', 'tindak-lanjut/1/ganti-rekanan'], ['post', 'tindak-lanjut/1/tunda'], ['post', 'tindak-lanjut/1/selesaikan-langsung'],
        ['post', 'tindak-lanjut/1/selesaikan-perbaikan'], ['post', 'tindak-lanjut/1/nota'], ['post', 'tindak-lanjut/1/serah-kembali'],
        ['post', 'tindak-lanjut/1/tidak-bisa-diperbaiki'],
    ];

    public function test_semua_daftar_tetap_rapi_saat_tabel_kosong(): void
    {
        $this->sebagai($this->admin());

        foreach (self::DAFTAR as $url) {
            $this->getJson("/api/bmn/{$url}")->assertOk()
                ->assertJsonPath('status', 'success')
                ->assertJsonPath('data.data', [])
                ->assertJsonPath('data.total', 0)
                ->assertJsonStructure(['message', 'summary']);
        }
        foreach (['ruangans/pilihan', 'perpindahans', 'penghapusan/sk/kandidat', 'barangs/kondisi', 'pengajuans/pinjaman-aktif', 'tindak-lanjut/rekap-pemeliharaan'] as $url) {
            $this->getJson("/api/bmn/{$url}")->assertOk()->assertJsonPath('data', []);
        }
        $this->getJson('/api/bmn/barangs/summary')->assertOk()
            ->assertJsonPath('data.total_barang', 0)
            ->assertJsonPath('data.per_kondisi.Rusak Berat', 0)
            ->assertJsonPath('data.lewat_sla', 0);
        $this->getJson('/api/bmn/barangs/tipe')->assertOk()->assertJsonFragment(['Laptop']);
        $this->get('/api/bmn/barangs/export')->assertOk();
        $this->getJson('/api/bmn/scan?kode=3100102002.1')->assertNotFound();
        $this->getJson('/api/bmn/penghapusan/penampungan')->assertJsonPath('bisa_dipilih', []);
    }

    public function test_tanpa_login_ditolak(): void
    {
        foreach (self::DAFTAR as $url) {
            $this->getJson("/api/bmn/{$url}")->assertUnauthorized();
        }
        $this->postJson('/api/bmn/pengajuans/kirim')->assertUnauthorized();
        $this->postJson('/api/bmn/berkas')->assertUnauthorized();
    }

    public function test_pegawai_dan_admin_modul_lain_tidak_dapat_mengelola(): void
    {
        foreach ([$this->pengguna(), $this->pengguna('rapat-admin'), $this->adminTi()] as $user) {
            $this->sebagai($user);
            foreach (self::KHUSUS_ADMIN as [$metode, $url]) {
                $respons = $this->json($metode, "/api/bmn/{$url}");
                $this->assertSame(403, $respons->status(), "{$metode} {$url}: {$respons->getContent()}");
            }
        }
    }

    public function test_rekomendasi_hanya_untuk_admin_ti_dan_antrean_hanya_untuk_petugas(): void
    {
        foreach ([$this->pengguna(), $this->admin()] as $user) {
            $this->aksi($user, 1, 'rekomendasi-ti')->assertForbidden();
        }
        $this->sebagai($this->pengguna())->getJson('/api/bmn/tindak-lanjut')->assertForbidden();
        $this->getJson('/api/bmn/tindak-lanjut/rekap-pemeliharaan')->assertForbidden();
        $this->sebagai($this->adminTi())->getJson('/api/bmn/tindak-lanjut')->assertOk();
        $this->sebagai($this->pengguna('bmn-superadmin'))->getJson('/api/bmn/tindak-lanjut')->assertOk();
    }

    public function test_akun_tanpa_satker_ditolak_kecuali_superadmin(): void
    {
        $this->sebagai($this->pengguna(null, null))->getJson('/api/bmn/barangs')
            ->assertForbidden()->assertJsonPath('status', 'error');
        $this->sebagai($this->pengguna('bmn-superadmin', null))->getJson('/api/bmn/barangs')->assertOk();
    }

    public function test_data_satker_lain_tidak_terlihat(): void
    {
        $barang = $this->barang();
        $lain = $this->barang(['satuan_kerja_kode' => self::SATKER_LAIN]);
        $admin = $this->admin();

        $this->sebagai($admin)->getJson('/api/bmn/barangs?satuan_kerja_kode='.self::SATKER_LAIN)
            ->assertJsonPath('data.total', 1)->assertJsonPath('data.data.0.id', $barang->id);
        $this->getJson("/api/bmn/barangs/{$lain->id}")->assertNotFound();
        $this->getJson("/api/bmn/scan?kode={$lain->qr_token}")->assertNotFound();
        $this->deleteJson("/api/bmn/barangs/{$lain->id}")->assertNotFound();
        $this->getJson("/api/bmn/barangs/terpilih?ids[]={$lain->id}&ids[]={$barang->id}")->assertJsonCount(1, 'data');

        // Pengguna provinsi melihat semua satker dan dapat memilih salah satu
        $this->sebagai($this->pengguna(null, '1800'))->getJson('/api/bmn/barangs')->assertJsonPath('data.total', 2);
        $this->getJson('/api/bmn/barangs?satuan_kerja_kode='.self::SATKER_LAIN)->assertJsonPath('data.total', 1);
    }

    public function test_filter_tidak_valid_mendapat_pesan_indonesia(): void
    {
        $this->sebagai($this->admin())->getJson('/api/bmn/barangs?kondisi=Hancur&per_page=9999')
            ->assertUnprocessable()
            ->assertJsonPath('errors.kondisi.0', 'Kondisi tidak valid.')
            ->assertJsonPath('errors.per_page.0', 'Jumlah baris maksimal 500.');
    }
}
