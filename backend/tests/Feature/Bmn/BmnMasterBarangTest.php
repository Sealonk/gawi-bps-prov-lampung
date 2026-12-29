<?php

namespace Tests\Feature\Bmn;

use App\Exports\BmnBarangExport;
use App\Models\BmnBarang;
use App\Support\Bmn\BmnReferensi;
use Maatwebsite\Excel\Facades\Excel;

class BmnMasterBarangTest extends BmnTestCase
{
    private function isi(array $ubah = []): array
    {
        return [
            'kategori' => 'tik', 'jenis_bmn' => 'Laptop', 'kode_barang' => '3100102002', 'nup' => 1,
            'nama_barang' => 'Laptop Kantor', 'kondisi' => 'Baik', ...$ubah,
        ];
    }

    private function tambah(array $barangs, array $lain = [])
    {
        return $this->postJson('/api/bmn/barangs/bulk', ['barangs' => $barangs, ...$lain]);
    }

    public function test_barang_pertama_tersimpan_lengkap_dengan_histori(): void
    {
        $admin = $this->admin();
        $pemegang = $this->pengguna();
        $ruangan = $this->ruangan('Ruang TU');
        $foto = $this->unggah($admin);

        $this->sebagai($admin);
        $this->getJson('/api/bmn/barangs/nup-berikutnya?kode_barang=3100102002')->assertJsonPath('data.nup', 1);
        $this->tambah([$this->isi([
            'merk' => 'Merk A', 'tipe' => 'Seri 1', 'spesifikasi' => 'RAM 16 GB', 'nama_lain' => 'Laptop TU',
            'tanggal_perolehan' => '2024-01-15', 'nilai_perolehan' => 12500000, 'ruangan_id' => $ruangan->id,
            'pegawai_nip_baru' => $pemegang->nip_baru, 'foto_id' => $foto,
            'software' => [['nama' => 'Office', 'jenis' => 'subscription', 'keterangan' => 'Tahunan', 'berlaku_sampai' => '2027-01-01']],
        ])])->assertCreated()->assertJsonPath('message', '1 barang berhasil ditambahkan.');

        $id = BmnBarang::value('id');
        $this->getJson("/api/bmn/barangs/{$id}")->assertOk()
            ->assertJsonPath('data.nup', 1)
            ->assertJsonPath('data.lokasi_ruangan', 'Lantai 1 - Ruang TU')
            ->assertJsonPath('data.nama_pengguna', $pemegang->pegawai->nama)
            ->assertJsonPath('data.status_penggunaan', BmnReferensi::DIGUNAKAN)
            ->assertJsonPath('data.software.0.nama', 'Office')
            ->assertJsonPath('data.foto.id', $foto)
            ->assertJsonPath('data.riwayats.0.jenis_aktivitas', 'registrasi_awal')
            ->assertJsonPath('data.riwayats.0.lampiran.0.label', 'Foto barang')
            ->assertJsonMissingPath('data.foto.path');
        $this->getJson('/api/bmn/barangs/nup-berikutnya?kode_barang=3100102002')->assertJsonPath('data.nup', 2);
    }

    public function test_bulk_dan_import_batal_seluruhnya_bila_satu_nup_ganda(): void
    {
        $this->barang(['nup' => '0003']);
        $this->sebagai($this->admin());

        $this->tambah([$this->isi(['nup' => 2]), $this->isi(['nup' => 3])])
            ->assertUnprocessable()->assertJsonPath('message', 'Kode 3100102002 NUP 3 sudah terdaftar.');
        $this->tambah([$this->isi(['nup' => 5]), $this->isi(['nup' => 5])])->assertUnprocessable();
        $this->assertSame(1, BmnBarang::count());

        $this->postJson('/api/bmn/barangs/cek-nup', ['kunci' => ['3100102002.3', '3100102002.4']])->assertJsonPath('data', ['3100102002.3']);
        $this->tambah(array_map(fn ($nup) => $this->isi(['nup' => $nup, 'lokasi_ruangan' => 'Lobi']), range(10, 260)), ['metode' => 'import'])
            ->assertCreated()->assertJsonPath('data.jumlah', 251);
        $this->assertDatabaseHas('bmn_barang_riwayats', ['jenis_aktivitas' => 'registrasi_awal', 'metode_pencatatan' => 'import']);
        $this->assertSame(251, BmnBarang::where('lokasi_ruangan', 'Lobi')->distinct()->count('qr_token'));
    }

    public function test_nup_sama_boleh_di_satker_berbeda(): void
    {
        $this->barang(['nup' => '1', 'satuan_kerja_kode' => self::SATKER_LAIN]);
        $this->sebagai($this->admin());
        $this->tambah([$this->isi()])->assertCreated();
    }

    public function test_validasi_isian_barang(): void
    {
        $this->sebagai($this->admin());
        $this->tambah([$this->isi(['kode_barang' => '123', 'nup' => 0, 'nama_barang' => '', 'tanggal_perolehan' => now()->addDay()->toDateString(), 'nilai_perolehan' => -1])])
            ->assertUnprocessable()
            ->assertJsonPath('errors', [
                'barangs.0.nama_barang' => ['Nama barang wajib diisi.'],
                'barangs.0.tanggal_perolehan' => ['Tanggal perolehan tidak boleh melewati hari ini.'],
                'barangs.0.nilai_perolehan' => ['Harga perolehan minimal 0.'],
                'barangs.0.kode_barang' => ['Kode barang harus 10 digit angka.'],
                'barangs.0.nup' => ['NUP minimal 1.'],
            ]);
        $this->tambah([])->assertUnprocessable();
        $this->tambah([$this->isi(['pegawai_nip_baru' => '999'])])->assertUnprocessable()->assertJsonPath('message', 'Pegawai pemegang tidak ditemukan.');
        $this->tambah([$this->isi(['ruangan_id' => 999])])->assertUnprocessable()->assertJsonValidationErrorFor('ruangan_id');
    }

    public function test_ubah_barang_mencatat_histori_dan_tidak_mengubah_identitas(): void
    {
        $barang = $this->barang(['kondisi' => BmnReferensi::RUSAK_BERAT, 'usulan_penghapusan_pada' => now(), 'lokasi_ruangan' => 'Teks lama']);
        $this->sebagai($this->admin());
        $isi = $this->isi(['nama_barang' => 'Nama Baru', 'nup' => 99, 'kondisi' => 'Baik', 'terkunci' => true]);

        $this->putJson("/api/bmn/barangs/{$barang->id}", $isi)->assertOk();
        $barang->refresh();
        $this->assertSame('Nama Baru', $barang->nama_barang);
        $this->assertNotSame('99', $barang->nup);
        $this->assertFalse($barang->terkunci);
        $this->assertSame('Teks lama', $barang->lokasi_ruangan);
        $this->assertNull($barang->usulan_penghapusan_pada);
        $this->assertDatabaseHas('bmn_barang_riwayats', ['bmn_barang_id' => $barang->id, 'kondisi_sebelum' => 'Rusak Berat', 'kondisi_sesudah' => 'Baik']);

        $barang->update(['terkunci' => true]);
        $this->putJson("/api/bmn/barangs/{$barang->id}", $isi)->assertUnprocessable()->assertJsonPath('message', 'Barang sudah dihapuskan dan terkunci.');
    }

    public function test_hapus_hanya_untuk_barang_tanpa_proses(): void
    {
        $pegawai = $this->pengguna();
        [$salahInput, $dipakai] = [$this->barang(), $this->barang()];
        $this->ajukan($pegawai, ['jenis_pengajuan' => 'peminjaman', 'daftar_barang_ids' => [$dipakai->id]]);

        $this->sebagai($this->admin());
        $this->deleteJson("/api/bmn/barangs/{$salahInput->id}")->assertOk();
        $this->assertSoftDeleted($salahInput);
        $this->deleteJson("/api/bmn/barangs/{$dipakai->id}")->assertUnprocessable();
        // NUP barang yang dihapus karena salah input dapat dipakai lagi
        $this->tambah([$this->isi(['nup' => (int) $salahInput->nup])])->assertCreated();
    }

    public function test_pencarian_filter_kelompok_dan_ringkasan(): void
    {
        $ruangan = $this->ruangan('Ruang Rapat');
        $a = $this->barang(['nama_barang' => 'Proyektor 100%', 'jenis_bmn' => 'Proyektor', 'ruangan_id' => $ruangan->id, 'lokasi_ruangan' => $ruangan->label]);
        $this->barang(['kategori' => 'non_tik', 'jenis_bmn' => 'Meja', 'nama_pengguna' => 'Sari', 'kondisi' => 'Rusak Ringan']);
        $this->barang(['terkunci' => true]);
        $this->sebagai($this->pengguna());

        $this->getJson('/api/bmn/barangs?search='.urlencode('100%'))->assertJsonPath('data.total', 1)->assertJsonPath('data.data.0.id', $a->id);
        $this->getJson('/api/bmn/barangs?search=%25')->assertJsonPath('data.total', 1);
        $this->getJson('/api/bmn/barangs?kategori=non_tik')->assertJsonPath('data.total', 1)
            ->assertJsonPath('summary', ['aktif' => 2, 'tik' => 1, 'non_tik' => 1, 'arsip' => 1]);
        $this->getJson('/api/bmn/barangs?arsip=true')->assertJsonPath('data.total', 1);
        $this->getJson('/api/bmn/barangs?tipe=Meja&kondisi=Rusak+Ringan')->assertJsonPath('data.total', 1);
        $this->getJson('/api/bmn/barangs/summary')->assertJsonPath('data.total_barang', 2)->assertJsonPath('data.per_kondisi.Rusak Ringan', 1);

        $this->getJson('/api/bmn/barangs/kelompok/ruangan')->assertJsonPath('data.total', 2)
            ->assertJsonPath('data.data.0.ruangan_id', $ruangan->id)->assertJsonPath('data.data.1.nama', 'Lokasi belum diisi');
        $orang = $this->getJson('/api/bmn/barangs/kelompok/orang')->assertJsonPath('data.data.0.nama', 'Sari')->json('data.data');
        foreach ($orang as $grup) {
            $this->getJson('/api/bmn/barangs?kelompok=orang&kunci='.urlencode($grup['kunci']))->assertJsonPath('data.total', $grup['total']);
        }
    }

    public function test_scan_qr_baru_qr_lama_dan_nup(): void
    {
        $barang = $this->barang(['nup' => '0015']);
        $this->sebagai($this->pengguna());
        foreach ([$barang->qr_token, "https://gawi.test/bmn/scan/{$barang->qr_token}", '3100102002.15', '3100102002.0015', '15', 'NUP 15'] as $kode) {
            $this->getJson('/api/bmn/scan?kode='.urlencode($kode))->assertOk()->assertJsonPath('data.0.id', $barang->id);
        }
        $this->getJson('/api/bmn/scan?kode=asal')->assertNotFound()->assertJsonPath('message', 'Kode tidak dikenali atau barang belum terdaftar.');
        $this->getJson('/api/bmn/scan')->assertNotFound();
    }

    public function test_update_kondisi_massal(): void
    {
        [$a, $b] = [$this->barang(), $this->barang(['terkunci' => true])];
        $this->sebagai($this->admin());
        $this->getJson('/api/bmn/barangs/kondisi')->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.kunci', "3100102002.{$a->nup}")->assertJsonPath('data.0.ada_tiket', false);

        $ubah = fn (array $ids) => $this->postJson('/api/bmn/barangs/kondisi', ['perubahan' => array_map(fn ($id) => ['id' => $id, 'kondisi' => 'Rusak Ringan'], $ids)]);
        $ubah([$a->id, $b->id])->assertUnprocessable();
        $this->assertSame('Baik', $a->fresh()->kondisi);
        $ubah([$a->id])->assertOk()->assertJsonPath('message', 'Kondisi 1 barang berhasil diperbarui.');
        $this->assertSame('Rusak Ringan', $a->fresh()->kondisi);
    }

    public function test_export_mengikuti_filter_dan_tidak_menjalankan_rumus(): void
    {
        Excel::fake();
        $this->barang(['nama_barang' => '=1+1', 'nup' => '0007']);
        $this->barang(['kategori' => 'non_tik']);
        $this->sebagai($this->admin())->get('/api/bmn/barangs/export?kategori=tik')->assertOk();

        Excel::assertDownloaded('master-barang-bmn-'.now()->format('Y-m-d').'.xlsx', function (BmnBarangExport $export) {
            $baris = $export->query()->get()->map(fn ($b) => $export->map($b));
            $this->assertCount(1, $baris);
            $this->assertCount(count($export->headings()), $baris[0]);

            return $baris[0][5] === '=1+1' && $baris[0][4] === 7;
        });
    }

    public function test_file_export_asli_menyimpan_rumus_sebagai_teks(): void
    {
        $this->barang(['nama_barang' => '=1+1']);
        $respons = $this->sebagai($this->admin())->get('/api/bmn/barangs/export')->assertOk();
        $sel = \PhpOffice\PhpSpreadsheet\IOFactory::load($respons->baseResponse->getFile()->getPathname())->getActiveSheet();
        $this->assertSame('Nama Barang', $sel->getCell('F1')->getValue());
        $this->assertSame('s', $sel->getCell('F2')->getDataType());
        $this->assertSame('=1+1', $sel->getCell('F2')->getValue());
        $this->assertSame('3100102002', $sel->getCell('D2')->getValue());
    }
}
