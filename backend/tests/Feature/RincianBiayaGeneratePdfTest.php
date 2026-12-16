<?php

namespace Tests\Feature;

use App\Models\BankAccount;
use App\Models\Pegawai;
use App\Models\PerjadinLaporan;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinRincianBiaya;
use App\Models\PerjadinSuratTugas;
use App\Models\SatuanKerja;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class RincianBiayaGeneratePdfTest extends TestCase
{
    use DatabaseTransactions;

    public function test_generate_pdf_single_pelaksana_returns_pdf()
    {
        $satker = SatuanKerja::create([
            'slug' => (string) Str::uuid(),
            'kode' => (string) rand(1000, 9999),
            'nama' => 'Satker PDF',
            'ibukota' => 'Bandar Lampung',
            'status' => true,
        ]);

        $pegawai = Pegawai::create([
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
            'nama' => 'Pegawai A',
            'jenis_kelamin' => 'L',
            'email_bps' => 'a.'.Str::random(6).'@bps.go.id',
            'nip_baru' => (string) rand(100000000000000000, 999999999999999999),
            'jabatan' => 'Staf',
            'status' => true,
        ]);

        BankAccount::create([
            'slug' => (string) Str::uuid(),
            'nip_baru' => $pegawai->nip_baru,
            'no_rekening' => '1234567890',
            'nama_rekening' => 'Pegawai A',
            'nama_bank' => 'Bank A',
            'status' => true,
        ]);

        $surat = PerjadinSuratTugas::create([
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
            'no_surat' => 'ST-'.rand(1, 999).'/2026',
            'tgl_surat' => now(),
            'judul' => 'Judul',
            'tujuan_kegiatan' => 'Kegiatan',
            'output_kegiatan' => 'Output',
            'lokasi_tujuan' => 'Bandar Lampung',
            'tgl_berangkat' => now()->toDateString(),
            'tgl_pulang' => now()->toDateString(),
            'status' => true,
        ]);

        $laporan = PerjadinLaporan::create([
            'surat_tugas_id' => $surat->id,
            'slug' => (string) Str::uuid(),
            'status_laporan' => 'approve',
        ]);

        $pelaksana = PerjadinPelaksana::create([
            'surat_tugas_id' => $surat->id,
            'nip_nik' => $pegawai->nip_baru,
            'tipe_pelaksana' => 'Organik',
            'is_ketua_tim' => true,
            'status_kehadiran' => true,
            'keterangan' => [
                'spd' => [
                    'no' => '090/SPD/2026',
                    'tgl' => now()->toDateString(),
                    'created_at' => now()->format('Y-m-d H:i:s'),
                    'updated_at' => now()->format('Y-m-d H:i:s'),
                ],
            ],
        ]);

        PerjadinRincianBiaya::create([
            'laporan_id' => $laporan->id,
            'pelaksana_id' => $pelaksana->id,
            'jenis_biaya' => 'Uang Harian',
            'jumlah' => 1,
            'satuan' => 100000,
            'biaya' => 100000,
            'created_category' => 'keuangan',
            'status' => true,
            'bukti_file' => null,
        ]);

        $response = $this->get('/api/generations/rincian-biaya/'.$laporan->slug.'/generate-pdf?pelaksana_id='.$pelaksana->id);

        $response->assertStatus(200);
        $this->assertStringContainsString('application/pdf', (string) $response->headers->get('content-type'));
    }

    public function test_generate_pdf_requires_pelaksana_id()
    {
        $satker = SatuanKerja::create([
            'slug' => (string) Str::uuid(),
            'kode' => (string) rand(1000, 9999),
            'nama' => 'Satker ZIP',
            'ibukota' => 'Bandar Lampung',
            'status' => true,
        ]);

        $pegawai1 = Pegawai::create([
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
            'nama' => 'Pegawai 1',
            'jenis_kelamin' => 'L',
            'email_bps' => 'p1.'.Str::random(6).'@bps.go.id',
            'nip_baru' => (string) rand(100000000000000000, 999999999999999999),
            'jabatan' => 'Staf',
            'status' => true,
        ]);

        $pegawai2 = Pegawai::create([
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
            'nama' => 'Pegawai 2',
            'jenis_kelamin' => 'L',
            'email_bps' => 'p2.'.Str::random(6).'@bps.go.id',
            'nip_baru' => (string) rand(100000000000000000, 999999999999999999),
            'jabatan' => 'Staf',
            'status' => true,
        ]);

        $surat = PerjadinSuratTugas::create([
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
            'no_surat' => 'ST-'.rand(1, 999).'/2026',
            'tgl_surat' => now(),
            'judul' => 'Judul',
            'tujuan_kegiatan' => 'Kegiatan',
            'output_kegiatan' => 'Output',
            'lokasi_tujuan' => 'Bandar Lampung',
            'tgl_berangkat' => now()->toDateString(),
            'tgl_pulang' => now()->toDateString(),
            'status' => true,
        ]);

        $laporan = PerjadinLaporan::create([
            'surat_tugas_id' => $surat->id,
            'slug' => (string) Str::uuid(),
            'status_laporan' => 'approve',
        ]);

        $pelaksana1 = PerjadinPelaksana::create([
            'surat_tugas_id' => $surat->id,
            'nip_nik' => $pegawai1->nip_baru,
            'tipe_pelaksana' => 'Organik',
            'is_ketua_tim' => true,
            'status_kehadiran' => true,
        ]);

        $pelaksana2 = PerjadinPelaksana::create([
            'surat_tugas_id' => $surat->id,
            'nip_nik' => $pegawai2->nip_baru,
            'tipe_pelaksana' => 'Organik',
            'is_ketua_tim' => false,
            'status_kehadiran' => true,
        ]);

        PerjadinRincianBiaya::create([
            'laporan_id' => $laporan->id,
            'pelaksana_id' => $pelaksana1->id,
            'jenis_biaya' => 'Uang Harian',
            'jumlah' => 1,
            'satuan' => 100000,
            'biaya' => 100000,
            'created_category' => 'keuangan',
            'status' => true,
            'bukti_file' => null,
        ]);

        PerjadinRincianBiaya::create([
            'laporan_id' => $laporan->id,
            'pelaksana_id' => $pelaksana2->id,
            'jenis_biaya' => 'Taksi Bandara',
            'jumlah' => 1,
            'satuan' => 50000,
            'biaya' => 50000,
            'created_category' => 'keuangan',
            'status' => true,
            'bukti_file' => null,
        ]);

        $response = $this->get('/api/generations/rincian-biaya/'.$laporan->slug.'/generate-pdf');

        $response->assertStatus(422);
        $response->assertJsonPath('message', 'Pelaksana harus dipilih terlebih dahulu');
    }

    public function test_generate_pdf_rejects_pelaksana_that_does_not_depart()
    {
        $satker = SatuanKerja::create([
            'slug' => (string) Str::uuid(),
            'kode' => (string) rand(1000, 9999),
            'nama' => 'Satker Non Berangkat',
            'ibukota' => 'Bandar Lampung',
            'status' => true,
        ]);

        $pegawai = Pegawai::create([
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
            'nama' => 'Pegawai Tidak Berangkat',
            'jenis_kelamin' => 'L',
            'email_bps' => 'non-berangkat.'.Str::random(6).'@bps.go.id',
            'nip_baru' => (string) rand(100000000000000000, 999999999999999999),
            'jabatan' => 'Staf',
            'status' => true,
        ]);

        $surat = PerjadinSuratTugas::create([
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
            'no_surat' => 'ST-'.rand(1, 999).'/2026',
            'tgl_surat' => now(),
            'judul' => 'Judul',
            'tujuan_kegiatan' => 'Kegiatan',
            'output_kegiatan' => 'Output',
            'lokasi_tujuan' => 'Bandar Lampung',
            'tgl_berangkat' => now()->toDateString(),
            'tgl_pulang' => now()->toDateString(),
            'status' => true,
        ]);

        $laporan = PerjadinLaporan::create([
            'surat_tugas_id' => $surat->id,
            'slug' => (string) Str::uuid(),
            'status_laporan' => 'approve',
        ]);

        $pelaksana = PerjadinPelaksana::create([
            'surat_tugas_id' => $surat->id,
            'nip_nik' => $pegawai->nip_baru,
            'tipe_pelaksana' => 'Organik',
            'is_ketua_tim' => true,
            'status_kehadiran' => false,
        ]);

        PerjadinRincianBiaya::create([
            'laporan_id' => $laporan->id,
            'pelaksana_id' => $pelaksana->id,
            'jenis_biaya' => 'Uang Harian',
            'jumlah' => 1,
            'satuan' => 100000,
            'biaya' => 100000,
            'created_category' => 'keuangan',
            'status' => true,
            'bukti_file' => null,
        ]);

        $response = $this->get('/api/generations/rincian-biaya/'.$laporan->slug.'/generate-pdf?pelaksana_id='.$pelaksana->id);

        $response->assertStatus(422);
        $response->assertJsonPath('message', 'SPD tidak dapat digenerate karena pelaksana tidak berangkat perjalanan dinas');
    }

    public function test_generate_pdf_requires_saved_spd_metadata()
    {
        $satker = SatuanKerja::create([
            'slug' => (string) Str::uuid(),
            'kode' => (string) rand(1000, 9999),
            'nama' => 'Satker SPD',
            'ibukota' => 'Bandar Lampung',
            'status' => true,
        ]);

        $pegawai = Pegawai::create([
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
            'nama' => 'Pegawai Tanpa SPD',
            'jenis_kelamin' => 'L',
            'email_bps' => 'tanpa-spd.'.Str::random(6).'@bps.go.id',
            'nip_baru' => (string) rand(100000000000000000, 999999999999999999),
            'jabatan' => 'Staf',
            'status' => true,
        ]);

        $surat = PerjadinSuratTugas::create([
            'satuan_kerja_kode' => $satker->kode,
            'slug' => (string) Str::uuid(),
            'no_surat' => 'ST-'.rand(1, 999).'/2026',
            'tgl_surat' => now(),
            'judul' => 'Judul',
            'tujuan_kegiatan' => 'Kegiatan',
            'output_kegiatan' => 'Output',
            'lokasi_tujuan' => 'Bandar Lampung',
            'tgl_berangkat' => now()->toDateString(),
            'tgl_pulang' => now()->toDateString(),
            'status' => true,
        ]);

        $laporan = PerjadinLaporan::create([
            'surat_tugas_id' => $surat->id,
            'slug' => (string) Str::uuid(),
            'status_laporan' => 'approve',
        ]);

        $pelaksana = PerjadinPelaksana::create([
            'surat_tugas_id' => $surat->id,
            'nip_nik' => $pegawai->nip_baru,
            'tipe_pelaksana' => 'Organik',
            'is_ketua_tim' => true,
            'status_kehadiran' => true,
        ]);

        PerjadinRincianBiaya::create([
            'laporan_id' => $laporan->id,
            'pelaksana_id' => $pelaksana->id,
            'jenis_biaya' => 'Uang Harian',
            'jumlah' => 1,
            'satuan' => 100000,
            'biaya' => 100000,
            'created_category' => 'keuangan',
            'status' => true,
            'bukti_file' => null,
        ]);

        $response = $this->get('/api/generations/rincian-biaya/'.$laporan->slug.'/generate-pdf?pelaksana_id='.$pelaksana->id);

        $response->assertStatus(422);
        $response->assertJsonPath('message', 'Nomor SPD dan tanggal SPD harus disimpan terlebih dahulu untuk pelaksana yang dipilih');
    }
}
