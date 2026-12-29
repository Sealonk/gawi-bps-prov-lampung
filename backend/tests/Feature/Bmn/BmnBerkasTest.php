<?php

namespace Tests\Feature\Bmn;

use App\Models\BmnBerkas;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

class BmnBerkasTest extends BmnTestCase
{
    private function kirim(UploadedFile $file)
    {
        return $this->post('/api/bmn/berkas', ['file' => $file], ['Accept' => 'application/json']);
    }

    /** File sungguhan: `UploadedFile::fake()` menebak tipe dari nama, bukan dari isinya. */
    private function fileAsli(string $nama, string $isi): UploadedFile
    {
        $path = tempnam(sys_get_temp_dir(), 'bmn');
        file_put_contents($path, $isi);

        return new UploadedFile($path, $nama, null, null, true);
    }

    public function test_unggah_dan_baca_berkas_sendiri(): void
    {
        $this->sebagai($this->pengguna());
        $data = $this->kirim(UploadedFile::fake()->image('Foto Depan.png'))->assertCreated()->assertJsonMissingPath('data.path')->json('data');
        $this->assertSame(['Foto Depan.png', 'image/png'], [$data['nama'], $data['tipe']]);
        $path = BmnBerkas::first()->path;
        $this->assertStringNotContainsString('Foto Depan', $path);
        Storage::disk('public')->assertExists($path);
        $this->get("/api/bmn/berkas/{$data['id']}")->assertOk()->assertHeader('Content-Type', 'image/png');
    }

    public function test_batas_ukuran_dan_format_dengan_pesan_jelas(): void
    {
        $this->sebagai($this->pengguna());
        $pdf = fn (int $byte) => UploadedFile::fake()->createWithContent('a.pdf', str_pad("%PDF-1.4\n", $byte, 'x'));
        $this->kirim($pdf(1024 * 1024))->assertCreated();
        $this->kirim($pdf(1024 * 1024 + 1))->assertUnprocessable()->assertJsonPath('message', 'Ukuran PDF maksimal 1 MB. Kompres file lalu unggah lagi.');

        // Disimpan di variabel karena file sementaranya terhapus begitu objeknya dilepas
        $gambar = UploadedFile::fake()->image('a.jpg');
        $jpg = file_get_contents($gambar->getPathname());
        $this->kirim(UploadedFile::fake()->createWithContent('a.jpg', str_pad($jpg, 500 * 1024 + 1, 'x')))
            ->assertUnprocessable()->assertJsonPath('message', 'Ukuran foto maksimal 500 KB. Perkecil foto lalu unggah lagi.');
        // Isi file diperiksa, bukan hanya namanya
        $this->kirim($this->fileAsli('foto.jpg', '<?php echo 1;'))->assertUnprocessable()->assertJsonPath('message', 'File harus berformat PDF, JPG, atau PNG.');
        $this->kirim($this->fileAsli('foto.php', $jpg))->assertUnprocessable();
        $this->postJson('/api/bmn/berkas')->assertJsonPath('message', 'Pilih file yang akan diunggah.');
        $this->assertSame(1, BmnBerkas::count());
    }

    public function test_gangguan_layanan_penyimpanan_diberi_pesan_jelas(): void
    {
        config(['services.uploader.enabled' => true, 'services.uploader.base_url' => 'http://uploader.test', 'services.uploader.api_token' => 'uji']);
        $pesan = 'Berkas gagal disimpan karena layanan penyimpanan sedang bermasalah. Coba lagi beberapa saat.';
        $this->sebagai($this->pengguna());

        Http::fakeSequence('uploader.test/*')->pushFailedConnection()->push(['message' => 'disk penuh'], 507);
        $this->kirim(UploadedFile::fake()->image('a.png'))->assertStatus(502)->assertJsonPath('message', $pesan);
        $this->kirim(UploadedFile::fake()->image('a.png'))->assertStatus(502)->assertJsonPath('message', $pesan);
        $this->assertSame(0, BmnBerkas::count());
    }

    public function test_hak_baca_dan_pemakaian_berkas_orang_lain(): void
    {
        $pemilik = $this->pengguna();
        $foto = $this->unggah($pemilik);
        $url = "/api/bmn/berkas/{$foto}";
        $this->sebagai($this->admin())->getJson($url)->assertNotFound();
        $this->postJson('/api/bmn/barangs/bulk', ['barangs' => [[
            'kategori' => 'tik', 'jenis_bmn' => 'Laptop', 'kode_barang' => '3100102002', 'nup' => 1, 'nama_barang' => 'A', 'foto_id' => $foto,
        ]]])->assertUnprocessable()->assertJsonPath('message', 'Berkas tidak ditemukan atau sudah dipakai. Unggah ulang berkasnya.');

        // Lampiran pengajuan: pemohon dan Admin BMN satkernya saja
        $lampiran = $this->unggah($pemilik, 'pdf');
        $this->ajukan($pemilik, ['jenis_pengajuan' => 'pengadaan_baru', 'nama_barang' => 'Kursi', 'jumlah' => 1, 'file_lampiran_id' => $lampiran]);
        $url = "/api/bmn/berkas/{$lampiran}";
        $this->get($url)->assertOk();
        $this->sebagai($this->admin())->get($url)->assertOk();
        $this->sebagai($this->pengguna())->getJson($url)->assertNotFound();
        $this->sebagai($this->admin(self::SATKER_LAIN))->getJson($url)->assertNotFound();
    }

    public function test_foto_barang_terbuka_untuk_pegawai_satker_yang_sama(): void
    {
        $this->ajukanPerbaikan($this->pengguna(), $this->barang());
        $foto = BmnBerkas::where('konteks', 'foto_nup')->value('id');
        $this->sebagai($this->pengguna())->get("/api/bmn/berkas/{$foto}")->assertOk();
        $this->sebagai($this->pengguna(null, self::SATKER_LAIN))->getJson("/api/bmn/berkas/{$foto}")->assertNotFound();
    }
}
