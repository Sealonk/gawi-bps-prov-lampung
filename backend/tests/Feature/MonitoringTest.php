<?php

namespace Tests\Feature;

use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinRincianBiaya;
use App\Models\PerjadinSuratTugas;
use App\Models\SatuanKerja;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class MonitoringTest extends TestCase
{
    use DatabaseTransactions;

    protected $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
    }

    public function test_dump_monitoring_json_structure()
    {
        // 1. Create Satuan Kerja
        $satkerA = SatuanKerja::create([
            'slug' => Str::uuid(),
            'kode' => '9991', // Use different code to avoid conflict with seeder
            'nama' => 'BPS Kabupaten Test A',
            'status' => true,
        ]);

        $satkerB = SatuanKerja::create([
            'slug' => Str::uuid(),
            'kode' => '9992', // Use different code to avoid conflict with seeder
            'nama' => 'BPS Kabupaten Test B',
            'status' => true,
        ]);

        // 2. Create Pegawai
        $pegawai1 = Pegawai::create([
            'satuan_kerja_kode' => $satkerA->kode,
            'slug' => Str::uuid(),
            'nip_baru' => '999001012020121001', // Use different NIP
            'nama' => 'Andi Pegawai Test',
            'email_bps' => 'anditest@bps.go.id',
            'jenis_kelamin' => 'L',
            'status' => true,
        ]);

        $pegawai2 = Pegawai::create([
            'satuan_kerja_kode' => $satkerB->kode,
            'slug' => Str::uuid(),
            'nip_baru' => '999002022020121002', // Use different NIP
            'nama' => 'Budi Pegawai Test',
            'email_bps' => 'buditest@bps.go.id',
            'jenis_kelamin' => 'L',
            'status' => true,
        ]);

        // 3. Create Transactions (Surat Tugas + Pelaksana + Laporan + Biaya)

        // Transaction 1: Jan 2024, Satker A, Pegawai 1
        $st1 = PerjadinSuratTugas::create([
            'satuan_kerja_kode' => $satkerA->kode,
            'slug' => Str::uuid(),
            'no_surat' => 'ST-001/2024',
            'tgl_surat' => '2024-01-05',
            'judul' => 'Kegiatan Lapangan Januari',
            'tujuan_kegiatan' => 'Monitoring Sakernas',
            'output_kegiatan' => 'Laporan Sakernas',
            'lokasi_tujuan' => 'Kecamatan X',
            'tgl_berangkat' => '2024-01-10',
            'tgl_pulang' => '2024-01-12',
            'status' => true,
        ]);

        $pelaksana1 = PerjadinPelaksana::create([
            'surat_tugas_id' => $st1->id,
            'nip_nik' => $pegawai1->nip_baru,
            'tipe_pelaksana' => 'Organik',
            'is_ketua_tim' => true,
        ]);

        $laporan1 = PerjadinLaporan::create([
            'surat_tugas_id' => $st1->id,
            'slug' => Str::uuid(),
            'status_laporan' => 'approve',
        ]);

        PerjadinRincianBiaya::create([
            'pelaksana_id' => $pelaksana1->id,
            'laporan_id' => $laporan1->id,
            'jenis_biaya' => 'uang_harian',
            'biaya' => 1000000,
        ]);
        PerjadinRincianBiaya::create([
            'pelaksana_id' => $pelaksana1->id,
            'laporan_id' => $laporan1->id,
            'jenis_biaya' => 'transport',
            'biaya' => 500000,
        ]);

        // Transaction 2: Feb 2024, Satker B, Pegawai 2
        $st2 = PerjadinSuratTugas::create([
            'satuan_kerja_kode' => $satkerB->kode,
            'slug' => Str::uuid(),
            'no_surat' => 'ST-002/2024',
            'tgl_surat' => '2024-02-10',
            'judul' => 'Rapat Koordinasi Februari',
            'tujuan_kegiatan' => 'Rakor Teknis',
            'output_kegiatan' => 'Notulen Rakor',
            'lokasi_tujuan' => 'Hotel Y',
            'tgl_berangkat' => '2024-02-15',
            'tgl_pulang' => '2024-02-16',
            'status' => true,
        ]);

        $pelaksana2 = PerjadinPelaksana::create([
            'surat_tugas_id' => $st2->id,
            'nip_nik' => $pegawai2->nip_baru,
            'tipe_pelaksana' => 'Organik',
            'is_ketua_tim' => false,
        ]);

        $laporan2 = PerjadinLaporan::create([
            'surat_tugas_id' => $st2->id,
            'slug' => Str::uuid(),
            'status_laporan' => 'approve',
        ]);

        PerjadinRincianBiaya::create([
            'pelaksana_id' => $pelaksana2->id,
            'laporan_id' => $laporan2->id,
            'jenis_biaya' => 'uang_harian',
            'biaya' => 1500000,
        ]);
        PerjadinRincianBiaya::create([
            'pelaksana_id' => $pelaksana2->id,
            'laporan_id' => $laporan2->id,
            'jenis_biaya' => 'transport',
            'biaya' => 1000000,
        ]);

        // Transaction 3: Jan 2024, Satker A, Pegawai 2 (Cross satker assignment example)
        $st3 = PerjadinSuratTugas::create([
            'satuan_kerja_kode' => $satkerA->kode,
            'slug' => Str::uuid(),
            'no_surat' => 'ST-003/2024',
            'tgl_surat' => '2024-01-20',
            'judul' => 'Bantuan Teknis',
            'tujuan_kegiatan' => 'Bantek IT',
            'output_kegiatan' => 'Laporan Bantek',
            'lokasi_tujuan' => 'Kantor BPS A',
            'tgl_berangkat' => '2024-01-25',
            'tgl_pulang' => '2024-01-26',
            'status' => true,
        ]);

        $pelaksana3 = PerjadinPelaksana::create([
            'surat_tugas_id' => $st3->id,
            'nip_nik' => $pegawai2->nip_baru,
            'tipe_pelaksana' => 'Organik',
            'is_ketua_tim' => false,
        ]);

        $laporan3 = PerjadinLaporan::create([
            'surat_tugas_id' => $st3->id,
            'slug' => Str::uuid(),
            'status_laporan' => 'approve',
        ]);

        PerjadinRincianBiaya::create([
            'pelaksana_id' => $pelaksana3->id,
            'laporan_id' => $laporan3->id,
            'jenis_biaya' => 'uang_harian',
            'biaya' => 500000,
        ]);
        PerjadinRincianBiaya::create([
            'pelaksana_id' => $pelaksana3->id,
            'laporan_id' => $laporan3->id,
            'jenis_biaya' => 'transport',
            'biaya' => 500000,
        ]);

        echo "\n\n=== JSON OUTPUT: Matrix Type Pegawai (Year 2024) ===\n";
        $responsePegawai = $this->actingAs($this->user)
            ->getJson('/api/perjalanan-dinas/monitoring/matriks?type=pegawai&year=2024');

        $responsePegawai->assertStatus(200);
        // Pretty print JSON
        echo json_encode($responsePegawai->json(), JSON_PRETTY_PRINT);

        echo "\n\n=== JSON OUTPUT: Matrix Type Satker (Year 2024) ===\n";
        $responseSatker = $this->actingAs($this->user)
            ->getJson('/api/perjalanan-dinas/monitoring/matriks?type=satker&year=2024');

        $responseSatker->assertStatus(200);
        echo json_encode($responseSatker->json(), JSON_PRETTY_PRINT);

        echo "\n\n=== JSON OUTPUT: Calendar ===\n";
        $responseCalendar = $this->actingAs($this->user)
            ->getJson('/api/perjalanan-dinas/monitoring/kalender?start=2024-01-01&end=2024-03-01');

        $responseCalendar->assertStatus(200);
        echo json_encode($responseCalendar->json(), JSON_PRETTY_PRINT);
        echo "\n\n";
    }
}
