<?php

namespace Tests\Feature\Bmn;

use App\Models\User;

class BmnNotifikasiTest extends BmnTestCase
{
    private function judul(User $user): array
    {
        return array_column($this->sebagai($user)->getJson('/api/dashboard/notifications')->assertOk()->json('data.notifications'), 'title');
    }

    public function test_notifikasi_mengikuti_posisi_tiket(): void
    {
        [$pemohon, $ti, $admin] = [$this->pengguna(), $this->adminTi(), $this->admin()];
        $this->assertSame([], $this->judul($admin));

        $id = $this->ajukanPerbaikan($pemohon, $this->barang());
        $this->assertSame([['Pengajuan BMN baru'], [], []], [$this->judul($ti), $this->judul($admin), $this->judul($pemohon)]);
        $this->aksi($ti, $id, 'rekomendasi-ti', ['rekomendasi' => 'Servis'])->assertOk();
        $this->assertSame([[], ['Rekomendasi Tim TI tersedia']], [$this->judul($ti), $this->judul($admin)]);
        $this->aksi($admin, $id, 'selesaikan-langsung', ['hasil' => 'selesai_langsung', 'catatan' => 'ok'])->assertOk();
        $this->assertSame([[], ['Pengajuan selesai']], [$this->judul($admin), $this->judul($pemohon)]);
        $this->assertSame([], $this->judul($this->admin(self::SATKER_LAIN)));
    }

    public function test_perpindahan_dan_tanda_sudah_dibaca(): void
    {
        [$pegawai, $admin] = [$this->pengguna(), $this->admin()];
        $barang = $this->barang();
        $id = $this->sebagai($pegawai)->postJson("/api/bmn/barangs/{$barang->id}/perpindahan", ['ruangan_id' => $this->ruangan()->id])->json('data.id');
        $this->assertSame(['Perpindahan menunggu persetujuan'], $this->judul($admin));
        $this->postJson('/api/dashboard/notifications/read', ['id' => "bmn_perpindahan_{$id}"])->assertOk();
        $this->assertSame([], $this->judul($admin));

        $this->travel(1)->minutes();
        $this->postJson("/api/bmn/perpindahans/{$id}/tolak", ['alasan' => 'Salah'])->assertOk();
        $this->assertSame(['Perpindahan ditolak'], $this->judul($pegawai));
    }

    public function test_akun_tanpa_satker_tetap_dapat_membuka_notifikasi(): void
    {
        $this->assertSame([], $this->judul($this->pengguna(null, null)));
    }
}
