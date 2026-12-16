<?php

namespace Database\Seeders;

use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinRincianBiaya;
use App\Models\PerjadinSuratTugas;
use App\Models\SatuanKerja;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class MonitoringDummySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Create Satuan Kerja
        // Check if exists first to avoid duplicates if run multiple times
        $satkerA = SatuanKerja::firstOrCreate(
            ['kode' => '1111'],
            [
                'slug' => Str::uuid(),
                'nama' => 'BPS Kabupaten A',
                'status' => true,
            ]
        );

        $satkerB = SatuanKerja::firstOrCreate(
            ['kode' => '2222'],
            [
                'slug' => Str::uuid(),
                'nama' => 'BPS Kabupaten B',
                'status' => true,
            ]
        );

        // 2. Create Pegawai
        $pegawai1 = Pegawai::firstOrCreate(
            ['nip_baru' => '199001012020121001'],
            [
                'satuan_kerja_id' => $satkerA->id,
                'slug' => Str::uuid(),
                'nama' => 'Andi Pegawai',
                'email_bps' => 'andi@bps.go.id',
                'jenis_kelamin' => 'L',
                'status' => true,
            ]
        );

        $pegawai2 = Pegawai::firstOrCreate(
            ['nip_baru' => '199002022020121002'],
            [
                'satuan_kerja_id' => $satkerB->id,
                'slug' => Str::uuid(),
                'nama' => 'Budi Pegawai',
                'email_bps' => 'budi@bps.go.id',
                'jenis_kelamin' => 'L',
                'status' => true,
            ]
        );

        // 3. Create Transactions (Surat Tugas + Pelaksana + Laporan + Biaya)

        // Transaction 1: Jan 2024, Satker A, Pegawai 1
        $st1 = PerjadinSuratTugas::create([
            'satuan_kerja_id' => $satkerA->id,
            'slug' => Str::uuid(),
            'no_surat' => 'ST-001/2024-'.Str::random(5),
            'judul' => 'Kegiatan Lapangan Januari',
            'tujuan_kegiatan' => 'Monitoring Sakernas',
            'lokasi_tujuan' => 'Kecamatan X',
            'tgl_berangkat' => '2024-01-10',
            'tgl_pulang' => '2024-01-12',
            'status' => true,
        ]);

        $pelaksana1 = PerjadinPelaksana::create([
            'surat_tugas_id' => $st1->id,
            'pegawai_id' => $pegawai1->id,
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
            'satuan_kerja_id' => $satkerA->id,
            'slug' => Str::uuid(),
            'no_surat' => 'ST-002/2024-'.Str::random(5),
            'judul' => 'Rapat Koordinasi',
            'tujuan_kegiatan' => 'Rapat Evaluasi',
            'lokasi_tujuan' => 'Hotel Y',
            'tgl_berangkat' => '2024-01-15',
            'tgl_pulang' => '2024-01-16',
            'status' => true,
        ]);

        $pelaksana2 = PerjadinPelaksana::create([
            'surat_tugas_id' => $st2->id,
            'pegawai_id' => $pegawai2->id,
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
            'satuan_kerja_id' => $satkerA->id,
            'slug' => Str::uuid(),
            'no_surat' => 'ST-003/2024-'.Str::random(5),
            'tgl_surat' => '2024-01-20',
            'judul' => 'Bantuan Teknis',
            'tujuan_kegiatan' => 'Bantek IT',
            'lokasi_tujuan' => 'Kantor BPS A',
            'tgl_berangkat' => '2024-01-25',
            'tgl_pulang' => '2024-01-26',
            'status' => true,
        ]);

        $pelaksana3 = PerjadinPelaksana::create([
            'surat_tugas_id' => $st3->id,
            'pegawai_id' => $pegawai2->id, // Pegawai B assigned by Satker A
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

        $this->command->info('Monitoring Dummy Data seeded successfully!');
    }
}
