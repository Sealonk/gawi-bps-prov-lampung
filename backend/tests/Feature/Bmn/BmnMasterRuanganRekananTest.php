<?php

namespace Tests\Feature\Bmn;

use App\Models\BmnRekanan;
use App\Models\BmnRuangan;

class BmnMasterRuanganRekananTest extends BmnTestCase
{
    public function test_ruangan_pertama_dan_tautan_barang_import(): void
    {
        $barang = $this->barang(['lokasi_ruangan' => 'Lantai 2 - Ruang Arsip']);
        $this->sebagai($this->admin());

        $id = $this->postJson('/api/bmn/ruangans', ['kode' => 'A1', 'nama' => 'Ruang Arsip', 'lantai' => '2', 'penanggung_jawab_nama' => 'Sari'])
            ->assertCreated()->assertJsonPath('data.label', 'Lantai 2 - Ruang Arsip')->assertJsonPath('data.aktif', true)->json('data.id');
        $this->assertSame($id, $barang->fresh()->ruangan_id);

        $this->putJson("/api/bmn/ruangans/{$id}", ['kode' => 'A1', 'nama' => 'Arsip Aktif', 'lantai' => '2'])->assertOk();
        $this->assertSame('Lantai 2 - Arsip Aktif', $barang->fresh()->lokasi_ruangan);

        $this->postJson('/api/bmn/ruangans', ['kode' => 'A1', 'nama' => 'Lain'])->assertUnprocessable()->assertJsonValidationErrorFor('kode');
        $this->postJson('/api/bmn/ruangans', ['kode' => 'A2', 'nama' => 'Arsip Aktif', 'lantai' => '2'])->assertUnprocessable()->assertJsonValidationErrorFor('nama');
        $this->postJson('/api/bmn/ruangans', [])->assertUnprocessable()->assertJsonPath('errors.nama.0', 'Nama ruangan wajib diisi.');
        $this->getJson('/api/bmn/ruangans')->assertJsonPath('data.data.0.jumlah_barang', 1)->assertJsonStructure(['data' => ['data' => [['token_publik']]]]);
        $this->deleteJson("/api/bmn/ruangans/{$id}")->assertUnprocessable();
    }

    public function test_pilihan_ruangan_tanpa_token_dan_hanya_yang_aktif(): void
    {
        $this->ruangan('Ruang A');
        $this->ruangan('Ruang B', ['aktif' => false]);
        $this->ruangan('Ruang C', ['satuan_kerja_kode' => self::SATKER_LAIN]);
        $this->sebagai($this->pengguna())->getJson('/api/bmn/ruangans/pilihan')->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.nama', 'Ruang A')->assertJsonMissingPath('data.0.token_publik');
    }

    public function test_ganti_token_dan_hapus_ruangan_kosong(): void
    {
        $ruangan = $this->ruangan();
        $this->sebagai($this->admin());
        $baru = $this->postJson("/api/bmn/ruangans/{$ruangan->id}/ganti-token")->assertOk()->json('data.token_publik');
        $this->assertNotSame($ruangan->token_publik, $baru);
        $this->assertSame(40, strlen($baru));
        $this->getJson("/api/publik/dbr/{$ruangan->token_publik}")->assertNotFound();
        $this->deleteJson("/api/bmn/ruangans/{$ruangan->id}")->assertOk();
        $this->assertSame(0, BmnRuangan::count());
    }

    public function test_superadmin_tanpa_satker_menyimpan_ke_satker_bawaan_atau_pilihannya(): void
    {
        $this->sebagai($this->pengguna('bmn-superadmin', null));
        $this->postJson('/api/bmn/ruangans', ['kode' => 'A', 'nama' => 'A'])->assertCreated()->assertJsonPath('data.satuan_kerja_kode', '1800');
        $this->postJson('/api/bmn/ruangans', ['kode' => 'A', 'nama' => 'A', 'satuan_kerja_kode' => self::SATKER])
            ->assertCreated()->assertJsonPath('data.satuan_kerja_kode', self::SATKER);
        $this->postJson('/api/bmn/ruangans', ['kode' => 'B', 'nama' => 'B', 'satuan_kerja_kode' => '0000'])->assertUnprocessable();
        // Admin satker tidak dapat menulis ke satker lain
        $this->sebagai($this->admin())->postJson('/api/bmn/ruangans', ['kode' => 'Z', 'nama' => 'Z', 'satuan_kerja_kode' => self::SATKER_LAIN])
            ->assertJsonPath('data.satuan_kerja_kode', self::SATKER);
    }

    public function test_crud_rekanan(): void
    {
        $this->sebagai($this->admin());
        $id = $this->postJson('/api/bmn/rekanans', ['nama' => 'CV Maju', 'bidang' => 'AC', 'kontak' => 'Budi', 'telepon' => '0721', 'alamat' => 'Jl. A'])
            ->assertCreated()->json('data.id');
        $this->postJson('/api/bmn/rekanans', ['nama' => 'cv maju'])->assertUnprocessable()->assertJsonPath('message', 'Nama rekanan sudah terdaftar.');
        $this->putJson("/api/bmn/rekanans/{$id}", ['nama' => 'CV Maju', 'aktif' => false])->assertOk();
        $this->getJson('/api/bmn/rekanans?status=nonaktif&search=maju')->assertJsonPath('data.total', 1)
            ->assertJsonPath('summary', ['semua' => 1, 'aktif' => 0, 'nonaktif' => 1]);
        $this->deleteJson("/api/bmn/rekanans/{$id}")->assertOk();
        $this->assertSame(0, BmnRekanan::count());
    }
}
