<?php

namespace Tests\Feature\Bmn;

use App\Models\BmnBarang;
use App\Models\BmnRuangan;
use Illuminate\Support\Carbon;

/** Daftar Barang Ruangan, snapshot, dan halaman publik tanpa login. */
class BmnDbrTest extends BmnTestCase
{
    private BmnRuangan $ruang;

    private BmnBarang $isiRuangan;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-12-29 10:00:00');
        $this->ruang = $this->ruangan('Ruang Server', ['penanggung_jawab_nama' => 'Kepala TU', 'penanggung_jawab_nip' => '1990']);
        $this->isiRuangan = $this->barang([
            'ruangan_id' => $this->ruang->id, 'lokasi_ruangan' => $this->ruang->label, 'nama_pengguna' => 'Nama Rahasia',
            'pegawai_nip_baru' => null, 'nilai_perolehan' => 98765432,
        ]);
    }

    private function snapshot(string $periode = '2026-T4'): int
    {
        return $this->sebagai($this->admin())->postJson("/api/bmn/ruangans/{$this->ruang->id}/snapshots", ['periode' => $periode])
            ->assertCreated()->json('data.id');
    }

    public function test_snapshot_terkunci_walau_barang_berubah(): void
    {
        $id = $this->snapshot();
        $this->isiRuangan->update(['ruangan_id' => $this->ruangan('Lain')->id, 'lokasi_ruangan' => 'Lantai 1 - Lain', 'kondisi' => 'Rusak Berat']);

        $this->getJson("/api/bmn/ruangans/{$this->ruang->id}/dbr")->assertOk()->assertJsonPath('data.barangs', [])
            ->assertJsonPath('data.snapshots.0.total', 1)->assertJsonPath('data.pdf_terbaru', null);
        $this->getJson("/api/bmn/snapshots/{$id}")->assertOk()
            ->assertJsonPath('data.barangs.0.kondisi', 'Baik')
            ->assertJsonPath('data.barangs.0.nama_pengguna', 'Nama Rahasia')
            ->assertJsonPath('data.barangs.0.terkini.kondisi', 'Rusak Berat')
            ->assertJsonPath('data.barangs.0.terkini.keberadaan.teks', 'Berpindah ke Lantai 1 - Lain')
            ->assertJsonPath('data.rekap.0', ['tipe' => 'Laptop', 'total' => 1]);
    }

    public function test_aturan_periode(): void
    {
        $this->snapshot();
        $url = "/api/bmn/ruangans/{$this->ruang->id}/snapshots";
        $this->postJson($url, ['periode' => '2026-T4'])->assertJsonPath('message', 'Snapshot untuk periode ini sudah ada.');
        $this->postJson($url, ['periode' => '2027-T1'])->assertJsonPath('message', 'Triwulan I 2027 belum dimulai.');
        foreach (['', '2026-13', '2026-T5', 'x'] as $salah) {
            $this->postJson($url, ['periode' => $salah])->assertUnprocessable()->assertJsonValidationErrorFor('periode');
        }
        $this->snapshot('2026-12');
        $kosong = $this->ruangan('Kosong');
        $this->postJson("/api/bmn/ruangans/{$kosong->id}/snapshots", ['periode' => '2026-12'])->assertJsonPath('message', 'Ruangan ini belum memiliki barang.');
        $this->getJson("/api/bmn/ruangans/{$kosong->id}/dbr")->assertOk()->assertJsonPath('data.barangs', [])->assertJsonPath('data.rekap', []);
    }

    public function test_halaman_publik_tanpa_login_dan_tanpa_data_pribadi(): void
    {
        $id = $this->snapshot();
        $admin = $this->admin();
        $pdf = $this->unggah($admin, 'pdf');
        $this->putJson("/api/bmn/snapshots/{$id}/pdf", ['pdf_id' => $pdf])->assertOk()->assertJsonPath('message', 'PDF bertanda tangan tersimpan.');
        $this->app['auth']->forgetGuards();

        $alamat = "/api/publik/dbr/{$this->ruang->token_publik}";
        $dbr = $this->getJson($alamat)->assertOk()->assertJsonPath('data.barangs.0.id', 1)->assertJsonPath('data.pdf_terbaru.id', $id);
        $snapshot = $this->getJson("{$alamat}/snapshots/{$id}")->assertOk()->assertJsonPath('data.info_terkini', true);
        foreach ([$dbr, $snapshot] as $respons) {
            foreach (['Nama Rahasia', '98765432', 'nama_pengguna', 'dibuat_oleh', 'token_publik', 'penanggung_jawab_nip', $pdf, $admin->pegawai->nama] as $rahasia) {
                $this->assertStringNotContainsString((string) $rahasia, $respons->getContent());
            }
        }
        $this->get("{$alamat}/snapshots/{$id}/pdf")->assertOk()->assertHeader('Content-Type', 'application/pdf');
        // Berkasnya sendiri tetap tertutup tanpa login
        $this->getJson("/api/bmn/berkas/{$pdf}")->assertUnauthorized();

        config(['bmn.dbr_publik_info_terkini' => false]);
        $this->getJson("{$alamat}/snapshots/{$id}")->assertJsonPath('data.info_terkini', false)->assertJsonMissingPath('data.barangs.0.terkini');
    }

    public function test_token_salah_atau_ruangan_lain_ditolak(): void
    {
        $id = $this->snapshot();
        $lain = $this->ruangan('Lain');
        $this->app['auth']->forgetGuards();
        $this->getJson("/api/publik/dbr/{$this->ruang->id}")->assertNotFound()->assertJsonPath('message', 'Ruangan tidak ditemukan.');
        $this->getJson("/api/publik/dbr/{$lain->token_publik}/snapshots/{$id}")->assertNotFound();
        $this->getJson("/api/publik/dbr/{$lain->token_publik}/snapshots/{$id}/pdf")->assertNotFound();
        $this->getJson("/api/publik/dbr/{$this->ruang->token_publik}/snapshots/{$id}/pdf")->assertNotFound();
        $this->ruang->update(['aktif' => false]);
        $this->getJson("/api/publik/dbr/{$this->ruang->token_publik}")->assertNotFound();
    }

    public function test_token_hanya_untuk_admin_dan_satker_lain_tidak_dapat_membuka(): void
    {
        $url = "/api/bmn/ruangans/{$this->ruang->id}/dbr";
        $this->sebagai($this->admin())->getJson($url)->assertJsonPath('data.ruangan.token_publik', $this->ruang->token_publik);
        $this->sebagai($this->pengguna())->getJson($url)->assertOk()->assertJsonMissingPath('data.ruangan.token_publik');
        $this->sebagai($this->pengguna(null, self::SATKER_LAIN))->getJson($url)->assertNotFound();
        $id = $this->snapshot();
        $this->sebagai($this->admin(self::SATKER_LAIN))->getJson("/api/bmn/snapshots/{$id}")->assertNotFound();
    }

    public function test_pdf_dbr_hanya_menerima_pdf_dan_dapat_dilepas(): void
    {
        $id = $this->snapshot();
        $admin = $this->admin();
        $foto = $this->unggah($admin);
        $this->putJson("/api/bmn/snapshots/{$id}/pdf", ['pdf_id' => $foto])->assertUnprocessable()->assertJsonPath('message', 'Dokumen DBR harus berformat PDF.');
        $this->putJson("/api/bmn/snapshots/{$id}/pdf", ['pdf_id' => $this->unggah($admin, 'pdf')])->assertOk();
        $this->putJson("/api/bmn/snapshots/{$id}/pdf", ['pdf_id' => null])->assertOk()->assertJsonPath('data.pdf', null);
        $this->assertDatabaseMissing('bmn_berkas', ['konteks' => 'dbr']);
    }
}
