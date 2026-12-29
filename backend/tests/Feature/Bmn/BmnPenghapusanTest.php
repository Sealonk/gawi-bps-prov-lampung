<?php

namespace Tests\Feature\Bmn;

use App\Models\BmnBarang;
use App\Models\BmnSkPenghapusan;
use App\Support\Bmn\BmnReferensi;

class BmnPenghapusanTest extends BmnTestCase
{
    private function rusakBerat(array $isi = []): BmnBarang
    {
        return $this->barang(['kondisi' => BmnReferensi::RUSAK_BERAT, 'nama_pengguna' => 'Sari', ...$isi]);
    }

    public function test_usulan_massal_melewati_barang_yang_tidak_sesuai(): void
    {
        [$a, $b, $baik] = [$this->rusakBerat(), $this->rusakBerat(), $this->barang()];
        $this->sebagai($this->admin());

        $this->postJson('/api/bmn/penghapusan/usulkan', ['ids' => [$a->id, $baik->id]])->assertOk()
            ->assertJsonPath('data', ['diproses' => [$a->id], 'dilewati' => 1])
            ->assertJsonPath('message', '1 barang ditandai Diusulkan. 1 barang lain dilewati karena statusnya tidak sesuai.');
        $this->assertSame('Gudang BMN', $a->fresh()->lokasi_ruangan);

        $this->getJson('/api/bmn/penghapusan/penampungan?per_page=1')->assertJsonPath('data.total', 2)
            ->assertJsonPath('summary', ['semua' => 2, 'belum' => 1, 'diusulkan' => 1])
            ->assertJsonPath("aksi_per_barang.{$a->id}", 'batalkan')->assertJsonPath("aksi_per_barang.{$b->id}", 'tandai');
        $this->getJson('/api/bmn/penghapusan/penampungan?status=diusulkan')->assertJsonPath('data.data.0.id', $a->id)->assertJsonPath('bisa_dipilih', [$a->id]);

        $this->postJson('/api/bmn/penghapusan/usulkan', ['ids' => [$a->id]])->assertUnprocessable()->assertJsonPath('message', 'Tidak ada barang terpilih yang dapat diproses.');
        $this->postJson('/api/bmn/penghapusan/batalkan', ['ids' => [$a->id]])->assertOk();
        $this->assertNull($a->fresh()->usulan_penghapusan_pada);
        $this->postJson('/api/bmn/penghapusan/usulkan')->assertJsonPath('message', 'Pilih minimal satu barang.');
    }

    public function test_sk_dari_draft_sampai_semua_barang_terkunci(): void
    {
        $admin = $this->admin();
        [$a, $b] = [$this->rusakBerat(), $this->rusakBerat()];
        $isi = ['nomor_sk' => 'SK/1', 'tanggal_sk' => '2026-12-01', 'barang_ids' => [$a->id, $b->id]];
        $this->sebagai($admin)->postJson('/api/bmn/penghapusan/sk', $isi)->assertUnprocessable()->assertJsonValidationErrorFor('barang_ids');
        $this->postJson('/api/bmn/penghapusan/usulkan', ['ids' => [$a->id, $b->id]])->assertOk();
        $this->getJson('/api/bmn/penghapusan/sk/kandidat')->assertJsonCount(2, 'data');

        $dokumen = $this->unggah($admin, 'pdf');
        $id = $this->postJson('/api/bmn/penghapusan/sk', [...$isi, 'dokumen_id' => $dokumen])->assertCreated()->assertJsonPath('data.dokumen.id', $dokumen)->json('data.id');
        $this->postJson('/api/bmn/penghapusan/sk', $isi)->assertJsonPath('errors.nomor_sk.0', 'Nomor SK sudah dipakai.');
        $this->getJson('/api/bmn/penghapusan/sk/kandidat')->assertJsonCount(0, 'data');
        $this->getJson("/api/bmn/penghapusan/sk/kandidat?sk_id={$id}")->assertJsonCount(2, 'data');
        // Barang di draft SK tidak dapat dibatalkan usulannya
        $this->postJson('/api/bmn/penghapusan/batalkan', ['ids' => [$a->id]])->assertUnprocessable();
        $this->putJson("/api/bmn/penghapusan/sk/{$id}", [...$isi, 'nomor_sk' => 'SK/2', 'dokumen_id' => $dokumen])->assertOk();

        // Satu barang bermasalah membatalkan semuanya
        $b->fresh()->update(['kondisi' => 'Baik']);
        $this->postJson("/api/bmn/penghapusan/sk/{$id}/selesaikan")->assertUnprocessable();
        $this->assertFalse($a->fresh()->terkunci);
        $b->fresh()->update(['kondisi' => BmnReferensi::RUSAK_BERAT]);

        $this->postJson("/api/bmn/penghapusan/sk/{$id}/selesaikan")->assertOk()->assertJsonPath('data.status', 'selesai');
        foreach ([$a->fresh(), $b->fresh()] as $barang) {
            $this->assertSame([true, 'SK/2', '2026-12-01', null], [$barang->terkunci, $barang->nomor_sk_penghapusan, $barang->tanggal_penghapusan->toDateString(), $barang->nama_pengguna]);
        }
        $this->putJson("/api/bmn/penghapusan/sk/{$id}", $isi)->assertUnprocessable();
        $this->deleteJson("/api/bmn/penghapusan/sk/{$id}")->assertUnprocessable();
        $this->getJson('/api/bmn/penghapusan/penampungan')->assertJsonPath('data.total', 0);
        $this->getJson('/api/bmn/penghapusan/sk?status=selesai&search=laptop')->assertJsonPath('data.total', 1)->assertJsonPath('summary.selesai', 1);
        $this->getJson('/api/bmn/barangs?arsip=1')->assertJsonPath('data.total', 2);
    }

    public function test_hapus_draft_sk_membiarkan_usulan(): void
    {
        $a = $this->rusakBerat(['usulan_penghapusan_pada' => now()]);
        $this->sebagai($this->admin());
        $id = $this->postJson('/api/bmn/penghapusan/sk', ['nomor_sk' => 'SK/9', 'tanggal_sk' => '2026-12-01', 'barang_ids' => [$a->id]])->json('data.id');
        $this->deleteJson("/api/bmn/penghapusan/sk/{$id}")->assertOk();
        $this->assertSame(0, BmnSkPenghapusan::count());
        $this->assertNotNull($a->fresh()->usulan_penghapusan_pada);
        $this->getJson('/api/bmn/penghapusan/sk/kandidat')->assertJsonCount(1, 'data');
    }
}
